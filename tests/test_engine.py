from fractions import Fraction
from pathlib import Path

import pandas as pd
import pytest

from engine.explain import format_report
from engine.heirs import Case, InputError, PredeceasedChild
from engine.inference import EngineError, check_total, distribute

CSV = Path(__file__).resolve().parent.parent / "data" / "test_cases.csv"
CASES = pd.read_csv(CSV)


def parse(s: str, cast):
    return {k: cast(v) for k, v in (p.split(":") for p in s.split(";"))}


@pytest.mark.parametrize("row", CASES.to_dict("records"), ids=CASES["id"])
def test_textbook_cases(row):
    d = distribute(Case(heirs=parse(row["heirs"], int), estate=1_000_000))
    got = {r.key: r.share for r in d.results if r.share > 0}
    assert got == parse(row["expected"], Fraction), row["description"]


def test_shares_sum_to_one():
    for row in CASES.to_dict("records"):
        d = distribute(Case(heirs=parse(row["heirs"], int), estate=100))
        total = sum(r.share for r in d.results)
        assert total == 1 or d.unallocated > 0


def test_will_capped_at_one_third():
    d = distribute(Case(heirs={"son": 1}, estate=900, will=500))
    assert d.will_applied == 300 and d.distributable == 600


def test_debts_deducted_first():
    d = distribute(Case(heirs={"son": 1}, estate=1000, debts=200, funeral=100))
    assert d.net_estate == 700


def test_invalid_inputs():
    with pytest.raises(InputError):
        distribute(Case(heirs={"husband": 1, "wife": 1}))
    with pytest.raises(InputError):
        distribute(Case(heirs={}))
    with pytest.raises(InputError):
        distribute(Case(heirs={"father": 2}))


# ---------------------------------------------------------------- extra input checks
@pytest.mark.parametrize("case", [
    Case(heirs={"son": -1}),
    Case(heirs={"son": 1.5}),  # pyright: ignore[reportArgumentType]  (wrong type on purpose)
    Case(heirs={"son": True}),
    Case(heirs={"wife": 5}),
    Case(heirs={"cousin": 1}),
    Case(heirs={"son": 1}, estate=-10),
    Case(heirs={"son": 1}, estate="abc"),  # pyright: ignore[reportArgumentType]  (wrong type on purpose)
    Case(heirs={"son": 1}, will_to_heir=-1),
    Case(heirs={"son": 1}, mode="shafii"),
], ids=["negative", "fraction", "bool", "five_wives", "unknown_heir", "negative_estate",
        "bad_amount", "negative_heir_will", "unknown_mode"])
def test_more_invalid_inputs(case):
    with pytest.raises(InputError):
        distribute(case)


# ---------------------------------------------------------------- money side
def test_debts_larger_than_estate():
    d = distribute(Case(heirs={"son": 1}, estate=1000, funeral=300, debts=900, will=100))
    assert d.net_estate == 0 and d.will_applied == 0 and d.distributable == 0
    assert any("larger than the estate" in n for n in d.notes)


def test_bequest_to_heir_is_not_applied():
    d = distribute(Case(heirs={"son": 1, "daughter": 1}, estate=900, will_to_heir=300))
    assert d.will_applied == 0 and d.distributable == 900
    assert any("Bequest to an heir" in n for n in d.notes)


# ---------------------------------------------------------------- spouse-only option
@pytest.mark.parametrize("spouse", ["wife", "husband"])
def test_spouse_takes_remainder_when_chosen(spouse):
    d = distribute(Case(heirs={spouse: 1}, estate=100, spouse_takes_remainder=True))
    assert [(r.key, r.share) for r in d.results] == [(spouse, 1)]
    assert d.unallocated == 0


def test_spouse_remainder_unallocated_by_default():
    d = distribute(Case(heirs={"husband": 1}, estate=100))
    assert d.results[0].share == Fraction(1, 2) and d.unallocated == 50


def test_spouse_option_ignored_when_other_heirs_exist():
    d = distribute(Case(heirs={"wife": 1, "mother": 1}, estate=100, spouse_takes_remainder=True))
    got = {r.key: r.share for r in d.results}
    assert got == {"wife": Fraction(1, 4), "mother": Fraction(3, 4)}   # normal Radd


# ---------------------------------------------------------------- Pakistan law (MFLO s.4)
def shares(d):
    return {r.key: r.share for r in d.results if r.share > 0}


def test_mflo_predeceased_son_alongside_living_son():
    d = distribute(Case(heirs={"wife": 1, "son": 1}, mode="pakistan",
                        predeceased=[PredeceasedChild("son", sons=1, daughters=1)]))
    assert shares(d) == {
        "wife": Fraction(1, 8),
        "son": Fraction(7, 16),
        "predeceased_son_1_son": Fraction(7, 24),
        "predeceased_son_1_daughter": Fraction(7, 48),
    }


def test_mflo_orphaned_granddaughter_takes_her_fathers_place():
    # Pure fiqh: daughter 1/2, son's daughter 1/6, brother 1/3.
    # MFLO: the son counts as alive, so the brother is blocked.
    d = distribute(Case(heirs={"daughter": 1, "full_brother": 1}, mode="pakistan",
                        predeceased=[PredeceasedChild("son", daughters=1)]))
    assert shares(d) == {"daughter": Fraction(1, 3), "predeceased_son_1_daughter": Fraction(2, 3)}
    brother = next(r for r in d.results if r.key == "full_brother")
    assert brother.status == "blocked"


def test_mflo_predeceased_daughter_children_share_2_to_1():
    d = distribute(Case(heirs={"full_brother": 1}, mode="pakistan",
                        predeceased=[PredeceasedChild("daughter", sons=1, daughters=1, name="Ayesha")]))
    assert shares(d) == {
        "full_brother": Fraction(1, 2),
        "predeceased_daughter_1_son": Fraction(1, 3),
        "predeceased_daughter_1_daughter": Fraction(1, 6),
    }
    labels = [r.label for r in d.results]
    assert "Son(s) of Ayesha" in labels


def test_mflo_two_predeceased_sons_split_per_stirpes():
    # Each predeceased son is one seat; his children split only his seat.
    d = distribute(Case(heirs={"father": 1}, mode="pakistan", predeceased=[
        PredeceasedChild("son", sons=3), PredeceasedChild("son", daughters=1)]))
    assert shares(d) == {
        "father": Fraction(1, 6),
        "predeceased_son_1_son": Fraction(5, 12),
        "predeceased_son_2_daughter": Fraction(5, 12),
    }


def test_pakistan_mode_without_predeceased_matches_hanafi():
    for row in CASES.to_dict("records"):
        heirs = parse(row["heirs"], int)
        if "son_son" in heirs or "son_daughter" in heirs:
            continue
        a = distribute(Case(heirs=heirs, estate=100))
        b = distribute(Case(heirs=heirs, estate=100, mode="pakistan"))
        assert shares(a) == shares(b), row["id"]


def test_mflo_report_names_rules_applied():
    d = distribute(Case(heirs={"son": 1}, mode="pakistan",
                        predeceased=[PredeceasedChild("son", sons=1)]))
    report = format_report(d)
    assert "Pakistan law" in report and "MFLO" in report


@pytest.mark.parametrize("case", [
    Case(heirs={"son": 1}, predeceased=[PredeceasedChild("son", sons=1)]),          # hanafi mode
    Case(heirs={"son_son": 1}, mode="pakistan"),                                       # use predeceased
    Case(heirs={"son": 1}, mode="pakistan", predeceased=[PredeceasedChild("son")]),  # no children
    Case(heirs={}, mode="pakistan", predeceased=[PredeceasedChild("nephew", sons=1)]),
    Case(heirs={"son": 50}, mode="pakistan", predeceased=[PredeceasedChild("son", sons=1)]),
], ids=["hanafi_mode", "grandchild_in_pakistan_mode", "no_children", "bad_gender", "too_many_sons"])
def test_mflo_invalid_inputs(case):
    with pytest.raises(InputError):
        distribute(case)


# ---------------------------------------------------------------- internal consistency
def test_check_total_raises_engine_error():
    with pytest.raises(EngineError):
        check_total([Fraction(1, 2), Fraction(1, 3)], Fraction(0))
    check_total([Fraction(1, 2)], Fraction(1, 2))   # unallocated part counts


def test_engine_and_heir_limits_cover_every_heir():
    from engine.heirs import HEIRS
    from engine.knowledge_base import ASABA_RULES, FIXED_RULES
    ruled = {r.heir for r in ASABA_RULES} | {r.heir for r in FIXED_RULES}
    assert set(HEIRS) <= ruled, set(HEIRS) - ruled
