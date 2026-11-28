"""
Name normalization utilities for Indian identity documents.

Handles common patterns in Aadhaar cards and bank passbooks:
- Title prefixes (Mr, Mrs, Shri, Smt, Kumari, Dr, Late, Sri, Thiru)
- Name abbreviations (Mohd, Kr, Chn, etc.)
- Relationship suffixes (S/O, D/O, W/O, WID)
- Initials with/without dots
- Punctuation and extra whitespace
"""

import re
from typing import List

# Titles to strip (order matters: longer first to avoid partial matches)
TITLES = [
    "kumari", "thiru", "shri", "shrimati", "srimati",
    "late", "mrs", "smt", "sri", "mr", "dr",
]

# Known name variants mapping to canonical forms
VARIANT_MAP = {
    # Mohammad variants
    "mohd": "mohammad",
    "md": "mohammad",
    "muhammad": "mohammad",
    "mohammed": "mohammad",
    "mohamad": "mohammad",
    "muhd": "mohammad",
    # Kumar abbreviation
    "kr": "kumar",
    # Chandra abbreviation
    "chn": "chandra",
    "ch": "chandra",
    # Ram variants
    "rm": "ram",
    # Devi variants
    "dv": "devi",
    # Prasad variants
    "pd": "prasad",
    # Nath variants
    "nt": "nath",
    # Lal variants
    "ll": "lal",
    # Singh variants
    "sgh": "singh",
    # Ben/Bai (Gujarati/Rajasthani female suffixes)
    "bn": "ben",
    # Common South Indian abbreviations
    "sub": "subramaniam",
    "subr": "subramaniam",
}

# Relationship indicators to normalize
RELATIONSHIP_PATTERNS = [
    (r"\bw\s*/\s*o\b", "wife_of"),
    (r"\bwid\b", "wife_of"),
    (r"\bs\s*/\s*o\b", "son_of"),
    (r"\bd\s*/\s*o\b", "daughter_of"),
    (r"\bc\s*/\s*o\b", "care_of"),
    (r"\bf\s*/\s*o\b", "father_of"),
]


def normalize_name(name: str) -> str:
    """
    Normalize a name from an Indian identity document.

    Steps:
        1. Lowercase
        2. Strip titles (Mr, Mrs, Shri, Smt, etc.)
        3. Remove punctuation (except / for relationship indicators)
        4. Collapse whitespace

    Args:
        name: Raw name string from document.

    Returns:
        Normalized name string.
    """
    if not name or not name.strip():
        return ""

    # Lowercase
    result = name.lower().strip()

    # Replace dots, commas, and hyphens with spaces so initials like "S.K."
    # or hyphenated names don't fuse into a single token
    result = re.sub(r"[.,\-]+", " ", result)

    # Remove remaining punctuation except forward slash (for S/O, D/O, W/O)
    result = re.sub(r"[^\w\s/]", "", result)

    # Strip titles (as whole words)
    for title in TITLES:
        result = re.sub(r"\b" + re.escape(title) + r"\b", "", result)

    # Collapse whitespace
    result = re.sub(r"\s+", " ", result).strip()

    return result


def apply_variants(name: str) -> str:
    """
    Replace known abbreviations and spelling variants with canonical forms.

    Handles:
        - mohd/md/muhammad/mohammed → mohammad
        - kr → kumar
        - chn/ch → chandra
        - Relationship indicators (s/o, d/o, w/o, wid)

    Args:
        name: A normalized (lowercase, stripped) name string.

    Returns:
        Name with variants replaced by canonical forms.
    """
    if not name:
        return ""

    result = name

    # Apply relationship pattern normalization
    for pattern, replacement in RELATIONSHIP_PATTERNS:
        result = re.sub(pattern, replacement, result, flags=re.IGNORECASE)

    # Remove any stray slashes not part of a recognized relationship pattern
    result = result.replace("/", " ")

    # Apply word-level variant mapping
    words = result.split()
    mapped_words = []
    for word in words:
        canonical = VARIANT_MAP.get(word, word)
        mapped_words.append(canonical)
    result = " ".join(mapped_words)

    return result


def extract_initials(name: str) -> List[str]:
    """
    Extract single-letter initials from a name.

    Args:
        name: Normalized name string.

    Returns:
        List of single-character initials found in the name.
    """
    words = name.split()
    return [w for w in words if len(w) == 1 and w.isalpha()]


def extract_full_words(name: str) -> List[str]:
    """
    Extract full (non-initial) words from a name, excluding
    relationship indicators.

    Args:
        name: Normalized name string.

    Returns:
        List of full words (length > 1) in the name.
    """
    relationship_tokens = {"son_of", "daughter_of", "wife_of", "care_of", "father_of"}
    words = name.split()
    return [w for w in words if len(w) > 1 and w not in relationship_tokens]


def strip_relationship(name: str) -> str:
    """
    Remove relationship indicators and the patronymic/spouse name that follows.

    E.g., "rahul son_of mohan" -> "rahul"

    Args:
        name: Name with normalized relationship indicators.

    Returns:
        Name with relationship portion removed.
    """
    relationship_tokens = {"son_of", "daughter_of", "wife_of", "care_of", "father_of"}
    words = name.split()
    result = []
    for word in words:
        if word in relationship_tokens:
            break  # Stop at the relationship indicator; drop it and everything after
        result.append(word)
    return " ".join(result)


def full_normalize(name: str) -> str:
    """
    Apply the complete normalization pipeline:
        1. normalize_name (lowercase, strip titles, remove punctuation, collapse whitespace)
        2. apply_variants (map abbreviations to canonical forms)

    Args:
        name: Raw name string.

    Returns:
        Fully normalized name string.
    """
    return apply_variants(normalize_name(name))
