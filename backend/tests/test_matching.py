"""
Comprehensive unit tests for Indian name normalization and matching engine.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from matching.engine import jaro_winkler, match_names, token_sort_ratio
from matching.normalizer import apply_variants, full_normalize, normalize_name


class TestNormalizer:
    """Unit tests for name normalization and variant mapping."""

    def test_normalize_strips_titles_and_punctuation(self):
        assert normalize_name("MR. RAHUL KUMAR.") == "rahul kumar"
        assert normalize_name("Smt. Priya Sharma") == "priya sharma"
        assert normalize_name("Thiru. S. K. Rajan") == "s k rajan"
        assert normalize_name("Kumari Ananya Verma") == "ananya verma"

    def test_apply_variants_maps_abbreviations(self):
        assert apply_variants("mohd khan") == "mohammad khan"
        assert apply_variants("md ali") == "mohammad ali"
        assert apply_variants("rahul kr") == "rahul kumar"
        assert apply_variants("ram chn") == "ram chandra"
        assert apply_variants("rahul s/o mohan") == "rahul son_of mohan"
        assert apply_variants("priya w/o rahul") == "priya wife_of rahul"
        assert apply_variants("priya wid rahul") == "priya wife_of rahul"
        assert apply_variants("anita d/o ramesh") == "anita daughter_of ramesh"

    def test_full_normalize_handles_initials_with_dots(self):
        assert full_normalize("S.K. SHARMA") == "s k sharma"


class TestSimilarityMetrics:
    """Unit tests for custom Jaro-Winkler and token sort ratio functions."""

    def test_jaro_winkler_bounds(self):
        assert jaro_winkler("rahul", "rahul") == 1.0
        assert jaro_winkler("", "rahul") == 0.0
        assert jaro_winkler("rahul", "") == 0.0
        assert 0.85 < jaro_winkler("rahul kumr", "rahul kumar") <= 1.0
        assert jaro_winkler("rahul kumar", "suresh singh") < 0.85

    def test_token_sort_ratio_reordered_tokens(self):
        assert token_sort_ratio("KUMAR RAHUL", "RAHUL KUMAR") == 1.0
        assert token_sort_ratio("", "") == 1.0
        assert token_sort_ratio("abc", "") == 0.0
        assert token_sort_ratio("rahul kumar", "suresh singh") < 0.85


class TestMatchNames:
    """20+ unit tests covering Indian name matching edge cases."""

    def test_01_exact_match(self):
        res = match_names("RAHUL KUMAR", "RAHUL KUMAR")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_02_case_difference(self):
        res = match_names("rahul kumar", "RAHUL KUMAR")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_03_title_removal_mr(self):
        res = match_names("MR RAHUL KUMAR", "RAHUL KUMAR")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_04_title_removal_shri(self):
        res = match_names("SHRI RAHUL KUMAR", "RAHUL KUMAR")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_05_word_order(self):
        res = match_names("KUMAR RAHUL", "RAHUL KUMAR")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_06_initials(self):
        res = match_names("R KUMAR", "RAHUL KUMAR")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_07_initials_with_dots(self):
        res = match_names("R. KUMAR", "RAHUL KUMAR")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_08_mohammad_variants(self):
        res = match_names("MOHD KHAN", "MOHAMMAD KHAN")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_09_kumar_abbreviation(self):
        res = match_names("RAHUL KR", "RAHUL KUMAR")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_10_missing_middle_name(self):
        res = match_names("RAHUL KUMAR", "RAHUL MOHAN KUMAR")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_11_completely_different(self):
        res = match_names("RAHUL KUMAR", "SURESH SINGH")
        assert res["status"] == "red"
        assert res["score"] < 0.85

    def test_12_extra_spaces(self):
        res = match_names("RAHUL  KUMAR", "RAHUL KUMAR")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_13_fathers_name_suffix(self):
        res = match_names("RAHUL S/O MOHAN", "RAHUL")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_14_wife_of_suffix(self):
        res = match_names("PRIYA W/O RAHUL", "PRIYA")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_15_empty_string_handling(self):
        res1 = match_names("", "RAHUL KUMAR")
        res2 = match_names("RAHUL KUMAR", "")
        res3 = match_names("", "")
        assert res1["status"] == "red" and res1["score"] == 0.0
        assert res2["status"] == "red" and res2["score"] == 0.0
        assert res3["status"] == "red" and res3["score"] == 0.0

    def test_16_special_characters(self):
        res = match_names("RAHUL KUMAR.", "RAHUL KUMAR")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_17_mrs_title(self):
        res = match_names("MRS PRIYA SHARMA", "PRIYA SHARMA")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_18_smt_title(self):
        res = match_names("SMT PRIYA SHARMA", "PRIYA SHARMA")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_19_very_short_initials(self):
        res = match_names("R K", "RAHUL KUMAR")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_20_near_match_typo(self):
        res = match_names("RAHUL KUMR", "RAHUL KUMAR")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_21_suffix_initial_vs_prefix_full_name(self):
        res = match_names("KUMAR S.", "SURESH KUMAR")
        assert res["status"] == "amber"
        assert 0.85 <= res["score"] < 0.95

    def test_22_conflicting_initials_same_surname_is_red(self):
        res = match_names("A SHARMA", "B SHARMA")
        assert res["status"] == "red"
        assert res["score"] < 0.85

    def test_23_dr_and_late_titles_removed(self):
        res = match_names("DR. SURESH CHN", "SURESH CHANDRA")
        assert res["status"] == "green"
        assert res["score"] >= 0.95

    def test_24_token_diff_metadata(self):
        res_init = match_names("RAHUL KUMAR", "R. KUMAR")
        t_init = res_init["tokens"]
        assert t_init["aadhaar"] == ["rahul", "kumar"]
        assert t_init["bank"] == ["r", "kumar"]
        assert t_init["aadhaar_norm"] == "rahul kumar"
        assert t_init["bank_norm"] == "r kumar"
        assert "kumar" in t_init["matched"]
        assert "rahul" in t_init["partial"] and "r" in t_init["partial"]
        assert t_init["aadhaar_only"] == [] and t_init["bank_only"] == []

        res_var = match_names("RAHUL KR", "RAHUL KUMAR")
        assert "rahul" in res_var["tokens"]["matched"]
        assert "kr" in res_var["tokens"]["partial"] and "kumar" in res_var["tokens"]["partial"]

        res_mid = match_names("RAHUL KUMAR", "RAHUL MOHAN KUMAR")
        assert res_mid["tokens"]["matched"] == ["rahul", "kumar"]
        assert res_mid["tokens"]["bank_only"] == ["mohan"]
        assert res_mid["tokens"]["aadhaar_only"] == []

        res_empty = match_names("", "RAHUL KUMAR")
        assert res_empty["tokens"]["aadhaar"] == []
        assert res_empty["tokens"]["bank_only"] == ["rahul", "kumar"]
