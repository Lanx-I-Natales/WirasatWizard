from fractions import Fraction
from pathlib import Path

import pandas as pd
import pytest

from engine.heirs import Case, InputError
from engine.inference import distribute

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
