"""
Core name matching engine for DBT Ready.

Compares an Aadhaar card name against a bank passbook name using Indian
name normalization, relationship suffix stripping, initial expansion,
word-order detection, and string similarity (Jaro-Winkler and token sort ratio).

Verdict thresholds:
    - GREEN: Identical after normalization (score >= 0.95)
    - AMBER: Same words different order, initials vs full name, missing middle
             name, relationship suffix match, or near match / spelling variant
             (0.85 <= score < 0.95)
    - RED:   Different words / similarity < 0.85
"""

from typing import Any, Dict, List, Tuple

from matching.normalizer import (
    apply_variants,
    full_normalize,
    normalize_name,
    strip_relationship,
)


def jaro_winkler(s1: str, s2: str, prefix_weight: float = 0.1) -> float:
    """
    Compute the Jaro-Winkler similarity between two strings from scratch.

    Args:
        s1: First string.
        s2: Second string.
        prefix_weight: Scaling factor for common prefix boost (default 0.1).

    Returns:
        Similarity score in [0.0, 1.0].
    """
    if s1 == s2:
        return 1.0
    if not s1 or not s2:
        return 0.0

    len1, len2 = len(s1), len(s2)
    match_distance = max(len1, len2) // 2 - 1
    if match_distance < 0:
        match_distance = 0

    s1_matches = [False] * len1
    s2_matches = [False] * len2
    matches = 0

    for i in range(len1):
        start = max(0, i - match_distance)
        end = min(i + match_distance + 1, len2)
        for j in range(start, end):
            if s2_matches[j]:
                continue
            if s1[i] == s2[j]:
                s1_matches[i] = True
                s2_matches[j] = True
                matches += 1
                break

    if matches == 0:
        return 0.0

    # Count transpositions
    transpositions = 0
    k = 0
    for i in range(len1):
        if not s1_matches[i]:
            continue
        while not s2_matches[k]:
            k += 1
        if s1[i] != s2[k]:
            transpositions += 1
        k += 1

    jaro = (
        matches / len1
        + matches / len2
        + (matches - transpositions / 2.0) / matches
    ) / 3.0

    # Winkler prefix bonus (up to 4 common leading chars) when Jaro > 0.7
    if jaro > 0.7:
        prefix = 0
        for c1, c2 in zip(s1, s2):
            if c1 == c2:
                prefix += 1
            else:
                break
            if prefix == 4:
                break
        return jaro + prefix * prefix_weight * (1.0 - jaro)

    return jaro


def _levenshtein_distance(s1: str, s2: str) -> int:
    """Compute Levenshtein edit distance between two strings."""
    if len(s1) < len(s2):
        return _levenshtein_distance(s2, s1)
    if not s2:
        return len(s1)

    previous_row = list(range(len(s2) + 1))
    for i, c1 in enumerate(s1):
        current_row = [i + 1]
        for j, c2 in enumerate(s2):
            insertions = previous_row[j + 1] + 1
            deletions = current_row[j] + 1
            substitutions = previous_row[j] + (c1 != c2)
            current_row.append(min(insertions, deletions, substitutions))
        previous_row = current_row

    return previous_row[-1]


def token_sort_ratio(s1: str, s2: str) -> float:
    """
    Compute token sort similarity ratio between two strings.

    Sorts whitespace-delimited tokens alphabetically and calculates
    the normalized Levenshtein similarity ratio: (len1 + len2 - dist) / (len1 + len2).

    Args:
        s1: First string.
        s2: Second string.

    Returns:
        Similarity score in [0.0, 1.0].
    """
    if not s1 and not s2:
        return 1.0
    if not s1 or not s2:
        return 0.0

    sorted1 = " ".join(sorted(s1.lower().split()))
    sorted2 = " ".join(sorted(s2.lower().split()))

    if sorted1 == sorted2:
        return 1.0
    if not sorted1 or not sorted2:
        return 0.0

    total_len = len(sorted1) + len(sorted2)
    dist = _levenshtein_distance(sorted1, sorted2)
    return (total_len - dist) / total_len


def _token_matches_initial(a: str, b: str) -> bool:
    """Return True if a and b are equal or one is a 1-letter initial of the other."""
    if a == b:
        return True
    if len(a) == 1 and b.startswith(a):
        return True
    if len(b) == 1 and a.startswith(b):
        return True
    return False


def _match_initials_ordered(t1: List[str], t2: List[str]) -> bool:
    """Check if two equal-length token lists match token-for-token with initials."""
    if len(t1) != len(t2) or len(t1) < 2:
        return False
    # Require at least one multi-character word overall so "R K" vs "R K" isn't trivial,
    # and require every position to match exactly or via initial expansion.
    has_full_word = any(len(w) > 1 for w in t1 + t2)
    if not has_full_word:
        return False
    return all(_token_matches_initial(a, b) for a, b in zip(t1, t2))


def _match_initials_reordered(t1: List[str], t2: List[str]) -> bool:
    """
    Check suffix vs prefix initials (e.g., "KUMAR S" vs "SURESH KUMAR").

    Requires at least one exact full-word match and 1-to-1 pairing of all tokens.
    """
    if len(t1) != len(t2) or len(t1) < 2:
        return False

    has_exact_full = bool(set(w for w in t1 if len(w) > 1) & set(w for w in t2 if len(w) > 1))
    if not has_exact_full:
        return False

    used = [False] * len(t2)

    def _backtrack(idx: int) -> bool:
        if idx == len(t1):
            return True
        # Prefer exact matches first, then initial matches
        for j in range(len(t2)):
            if not used[j] and t1[idx] == t2[j]:
                used[j] = True
                if _backtrack(idx + 1):
                    return True
                used[j] = False
        for j in range(len(t2)):
            if not used[j] and t1[idx] != t2[j] and _token_matches_initial(t1[idx], t2[j]):
                used[j] = True
                if _backtrack(idx + 1):
                    return True
                used[j] = False
        return False

    return _backtrack(0)


def _match_initials_with_extra_middle(t1: List[str], t2: List[str]) -> bool:
    """
    Check if one name has an extra single-letter middle initial
    (e.g., "R K SHARMA" vs "RAHUL SHARMA").
    """
    if abs(len(t1) - len(t2)) != 1:
        return False
    shorter, longer = (t1, t2) if len(t1) < len(t2) else (t2, t1)
    if len(shorter) < 2:
        return False
    # Check if dropping one single-letter token from longer produces an ordered initial match
    for drop_idx in range(1, len(longer) - 1):
        if len(longer[drop_idx]) == 1:
            candidate = longer[:drop_idx] + longer[drop_idx + 1:]
            if _match_initials_ordered(shorter, candidate):
                return True
    return False


def _is_ordered_subsequence(shorter: List[str], longer: List[str]) -> bool:
    """Return True if all tokens of shorter appear in longer in the same order."""
    it = iter(longer)
    return all(token in it for token in shorter)


def _has_conflicting_initials(t1: List[str], t2: List[str]) -> bool:
    """
    Detect clearly conflicting initials (e.g., "A SHARMA" vs "B SHARMA"
    or "A KUMAR" vs "RAHUL KUMAR") so shared surnames don't inflate similarity.
    """
    if len(t1) == len(t2) and len(t1) >= 2:
        for a, b in zip(t1, t2):
            if (len(a) == 1 or len(b) == 1) and not _token_matches_initial(a, b):
                # Allow if it could be reordered match (checked earlier)
                return True
    return False


def _classify_base_tokens(
    base1: str,
    base2: str,
    had_relationship_diff: bool,
) -> Tuple[str, float, str, str]:
    """Classify two normalized base names (after optional relationship stripping)."""
    if base1 == base2:
        if had_relationship_diff:
            return (
                "amber",
                0.90,
                "RELATIONSHIP_SUFFIX",
                f"Core name '{base1}' matches, but one document includes a relationship suffix (S/O, D/O, or W/O).",
            )
        return (
            "green",
            1.0,
            "EXACT_MATCH",
            f"Names match identically after normalization: '{base1}'.",
        )

    t1 = base1.split()
    t2 = base2.split()

    # 1. Same words in different order
    if sorted(t1) == sorted(t2):
        return (
            "amber",
            0.92,
            "WORD_ORDER_MISMATCH",
            f"Same words appear in a different order: '{base1}' vs '{base2}'.",
        )

    # 2. Missing middle name / subset of >= 2 tokens
    shorter, longer = (t1, t2) if len(t1) <= len(t2) else (t2, t1)
    if len(shorter) >= 2 and len(shorter) < len(longer):
        if _is_ordered_subsequence(shorter, longer):
            return (
                "amber",
                0.89,
                "MISSING_MIDDLE_NAME",
                f"Name matches with missing middle/extra name part: '{base1}' vs '{base2}'.",
            )
        if set(shorter).issubset(set(longer)):
            return (
                "amber",
                0.87,
                "MISSING_MIDDLE_NAME",
                f"Name matches with reordered/extra name part: '{base1}' vs '{base2}'.",
            )

    # 3. Initials vs full name (prefix, suffix, or both initials)
    if _match_initials_ordered(t1, t2):
        score = 0.86 if all(len(w) == 1 for w in t1) or all(len(w) == 1 for w in t2) else 0.90
        return (
            "amber",
            score,
            "INITIAL_MATCH",
            f"Initials correspond to full name: '{base1}' vs '{base2}'.",
        )
    if _match_initials_reordered(t1, t2):
        return (
            "amber",
            0.87,
            "INITIAL_MATCH",
            f"Suffix/reordered initial corresponds to full name: '{base1}' vs '{base2}'.",
        )
    if _match_initials_with_extra_middle(t1, t2):
        return (
            "amber",
            0.87,
            "INITIAL_MATCH",
            f"Initials match with extra middle initial: '{base1}' vs '{base2}'.",
        )

    # 4. Fuzzy similarity (max of Jaro-Winkler and token sort ratio)
    jw = jaro_winkler(base1, base2)
    tsr = token_sort_ratio(base1, base2)
    sim = max(jw, tsr)

    if _has_conflicting_initials(t1, t2):
        capped = round(min(sim, 0.80), 4)
        return (
            "red",
            capped,
            "NAME_MISMATCH",
            f"Conflicting initials between '{base1}' and '{base2}' (similarity {capped:.2f}).",
        )

    if sim >= 0.85:
        # Since norm1 != norm2, treat near-matches (e.g. minor typos/variants) as AMBER
        amber_score = round(min(sim, 0.94), 4)
        return (
            "amber",
            amber_score,
            "NEAR_MATCH",
            f"Names are a near match with minor spelling difference (similarity {amber_score:.2f}): '{base1}' vs '{base2}'.",
        )

    red_score = round(sim, 4)
    return (
        "red",
        red_score,
        "NAME_MISMATCH",
        f"Names do not match (similarity {red_score:.2f} < 0.85): '{base1}' vs '{base2}'.",
    )


def _compute_token_diff(aadhaar_name: str, bank_name: str) -> Dict[str, Any]:
    """
    Compute structured token-level diff between Aadhaar and bank passbook names.

    Returns:
        Dict with keys: aadhaar, bank, aadhaar_norm, bank_norm,
        matched, partial, aadhaar_only, bank_only, pairs.
    """
    pre_a = normalize_name(aadhaar_name or "")
    pre_b = normalize_name(bank_name or "")
    tokens_a = pre_a.split() if pre_a else []
    tokens_b = pre_b.split() if pre_b else []
    norm_a = full_normalize(aadhaar_name or "")
    norm_b = full_normalize(bank_name or "")

    used_a = [False] * len(tokens_a)
    used_b = [False] * len(tokens_b)
    matched: List[str] = []
    partial: List[str] = []
    pairs: List[Dict[str, str]] = []

    def _add_unique(lst: List[str], item: str) -> None:
        if item not in lst:
            lst.append(item)

    # 1. Exact pre-variant token matches
    for i, a in enumerate(tokens_a):
        for j, b in enumerate(tokens_b):
            if not used_b[j] and a == b:
                used_a[i] = True
                used_b[j] = True
                _add_unique(matched, a)
                break

    # 2. Known canonical variant matches (e.g. kr <-> kumar, mohd <-> mohammad)
    for i, a in enumerate(tokens_a):
        if used_a[i]:
            continue
        va = apply_variants(a)
        for j, b in enumerate(tokens_b):
            if not used_b[j] and va == apply_variants(b):
                used_a[i] = True
                used_b[j] = True
                _add_unique(partial, a)
                _add_unique(partial, b)
                pairs.append({"aadhaar": a, "bank": b, "kind": "variant"})
                break

    # 3. Initial expansion matches (e.g. r <-> rahul)
    for i, a in enumerate(tokens_a):
        if used_a[i]:
            continue
        for j, b in enumerate(tokens_b):
            if not used_b[j] and _token_matches_initial(a, b):
                used_a[i] = True
                used_b[j] = True
                _add_unique(partial, a)
                _add_unique(partial, b)
                pairs.append({"aadhaar": a, "bank": b, "kind": "initial"})
                break

    # 4. Near-spelling typo matches (e.g. kumr <-> kumar)
    for i, a in enumerate(tokens_a):
        if used_a[i] or len(a) <= 1:
            continue
        for j, b in enumerate(tokens_b):
            if not used_b[j] and len(b) > 1 and jaro_winkler(a, b) >= 0.80:
                used_a[i] = True
                used_b[j] = True
                _add_unique(partial, a)
                _add_unique(partial, b)
                pairs.append({"aadhaar": a, "bank": b, "kind": "typo"})
                break

    aadhaar_only = [a for i, a in enumerate(tokens_a) if not used_a[i]]
    bank_only = [b for j, b in enumerate(tokens_b) if not used_b[j]]

    return {
        "aadhaar": tokens_a,
        "bank": tokens_b,
        "aadhaar_norm": norm_a,
        "bank_norm": norm_b,
        "matched": matched,
        "partial": partial,
        "aadhaar_only": aadhaar_only,
        "bank_only": bank_only,
        "pairs": pairs,
    }


def match_names(aadhaar_name: str, bank_name: str) -> Dict[str, object]:
    """
    Compare an Aadhaar card name and a bank passbook name for DBT readiness.

    Args:
        aadhaar_name: Name as printed on the Aadhaar card.
        bank_name: Account holder name as printed on the bank passbook.

    Returns:
        Dict containing:
            - status: 'green' | 'amber' | 'red'
            - score: float in [0.0, 1.0]
            - reason_code: machine-readable reason code
            - details: human-readable explanation of the comparison
            - tokens: structured token diff metadata
    """
    tokens_diff = _compute_token_diff(aadhaar_name or "", bank_name or "")

    if not aadhaar_name or not aadhaar_name.strip() or not bank_name or not bank_name.strip():
        return {
            "status": "red",
            "score": 0.0,
            "reason_code": "NAME_MISMATCH",
            "details": "One or both names are empty.",
            "tokens": tokens_diff,
        }

    norm1 = full_normalize(aadhaar_name)
    norm2 = full_normalize(bank_name)

    if not norm1 or not norm2:
        return {
            "status": "red",
            "score": 0.0,
            "reason_code": "NAME_MISMATCH",
            "details": "One or both names contain no valid tokens after removing titles/punctuation.",
            "tokens": tokens_diff,
        }

    if norm1 == norm2:
        return {
            "status": "green",
            "score": 1.0,
            "reason_code": "EXACT_MATCH",
            "details": f"Names match identically after normalization: '{norm1}'.",
            "tokens": tokens_diff,
        }

    base1 = strip_relationship(norm1)
    base2 = strip_relationship(norm2)
    had_rel_diff = (base1 != norm1) or (base2 != norm2)

    if not base1 or not base2:
        base1, base2 = norm1, norm2
        had_rel_diff = False

    status, score, reason_code, details = _classify_base_tokens(
        base1, base2, had_rel_diff
    )

    return {
        "status": status,
        "score": float(score),
        "reason_code": reason_code,
        "details": details,
        "tokens": tokens_diff,
    }
