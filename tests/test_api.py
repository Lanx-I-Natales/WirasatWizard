"""Tests for the HTTP API. They call the real engine; nothing is mocked."""
from fractions import Fraction

import pytest
from fastapi.testclient import TestClient

from api.main import app
from engine.heirs import HEIRS

client = TestClient(app)


def post(**body):
    return client.post("/api/distribute", json=body)


def shares(data):
    return {h["key"]: h["share"]["fraction"] for h in data["heirs"] if h["share"]["numerator"]}


# ---------------------------------------------------------------- health and meta
def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


def test_meta_lists_every_engine_heir_in_a_known_group():
    m = client.get("/api/meta").json()
    assert [h["key"] for h in m["heir_types"]] == list(HEIRS)
    groups = {g["key"] for g in m["groups"]}
    assert all(h["group"] in groups for h in m["heir_types"])
    assert m["default_mode"] == "pakistan"
    assert {x["key"] for x in m["modes"]} == {"pakistan", "hanafi"}
    hidden = {h["key"] for h in m["heir_types"] if "pakistan" in h["hidden_in_modes"]}
    assert hidden == {"son_son", "son_daughter"}


# ---------------------------------------------------------------- results match the engine
def test_basic_case_exact_fractions_and_amounts():
    r = post(heirs={"wife": 1, "son": 1, "father": 1, "mother": 1}, estate=2_400_000, mode="hanafi")
    assert r.status_code == 200
    d = r.json()
    assert shares(d) == {"wife": "1/8", "son": "13/24", "father": "1/6", "mother": "1/6"}
    son = next(h for h in d["heirs"] if h["key"] == "son")
    assert son["amount"] == "1300000.00" and son["status_kind"] == "residuary"
    assert d["distributable"] == "2400000.00" and d["unallocated"] == "0.00"
    assert d["mode_label"].startswith("Pure Hanafi")


def test_inheriting_heirs_listed_before_excluded():
    d = post(heirs={"son": 1, "full_brother": 1, "full_uncle": 1}, estate=100, mode="hanafi").json()
    kinds = [h["status_kind"] for h in d["heirs"]]
    assert kinds == ["residuary", "blocked", "blocked"]
    brother = d["heirs"][1]
    assert brother["share"]["fraction"] == "0" and "son" in brother["reasons"][0]["text"]


def test_awl_flag_and_trace_stages():
    d = post(heirs={"husband": 1, "full_sister": 2}, estate=700, mode="hanafi").json()
    assert shares(d) == {"husband": "3/7", "full_sister": "4/7"}
    assert "awl" in d["flags"]
    stages = [s["stage"] for s in d["trace"]]
    assert stages[0] == "money" and "fixed" in stages and stages[-1] == "awl"


def test_umariyyatayn_and_radd_flags():
    d = post(heirs={"husband": 1, "father": 1, "mother": 1}, estate=600, mode="hanafi").json()
    assert "umariyyatayn" in d["flags"]
    d = post(heirs={"daughter": 1, "mother": 1}, estate=400, mode="hanafi").json()
    assert "radd" in d["flags"] and shares(d) == {"daughter": "3/4", "mother": "1/4"}


def test_mflo_grandchildren_rows():
    d = post(heirs={"daughter": 1, "full_brother": 1}, estate=900, mode="pakistan",
             predeceased=[{"gender": "son", "daughters": 1, "name": "  Ahmed  "}]).json()
    assert "mflo" in d["flags"]
    row = next(h for h in d["heirs"] if h["via_mflo"])
    assert row["label"] == "Daughter(s) of Ahmed" and row["share"]["fraction"] == "2/3"
    assert row["amount"] == "600.00"
    assert any(x["rule_id"] == "MFLO_S4" for x in row["reasons"])


def test_spouse_only_unallocated_then_given_to_spouse():
    d = post(heirs={"wife": 1}, estate=1000, mode="hanafi").json()
    assert "unallocated" in d["flags"] and d["unallocated"] == "750.00"
    assert d["unallocated_share"]["fraction"] == "3/4"
    d = post(heirs={"wife": 1}, estate=1000, mode="hanafi", spouse_takes_remainder=True).json()
    assert "radd_spouse" in d["flags"] and shares(d) == {"wife": "1"}
    assert d["unallocated_share"]["fraction"] == "0"


def test_money_flags_and_values():
    d = post(heirs={"son": 1}, estate=900, will=500, will_to_heir=50, mode="hanafi").json()
    assert {"will_capped", "bequest_to_heir_ignored"} <= set(d["flags"])
    assert d["will_applied"] == "300.00" and d["distributable"] == "600.00"
    d = post(heirs={"son": 1}, estate=100, debts=150, mode="hanafi").json()
    assert "insolvent" in d["flags"] and d["distributable"] == "0.00"


def test_decimal_amounts_and_rounding():
    d = post(heirs={"son": 1, "daughter": 2}, estate="100.01", mode="hanafi").json()
    amounts = {h["key"]: h["amount"] for h in d["heirs"]}
    assert amounts == {"son": "50.01", "daughter": "50.01"}   # 50.005 each, rounded half-up
    daughter = next(h for h in d["heirs"] if h["key"] == "daughter")
    assert daughter["per_head_amount"] == "25.00" and daughter["per_head"]["fraction"] == "1/4"


def test_needs_verification_comes_from_engine_sources():
    d = post(heirs={"grandfather": 1, "full_brother": 1}, estate=100, mode="hanafi").json()
    reasons = [x for h in d["heirs"] for x in h["reasons"]]
    assert any(x["needs_verification"] for x in reasons)
    assert all(x["needs_verification"] == ("verify" in x["source"].lower()) for x in reasons)


def test_report_text_included():
    d = post(heirs={"son": 1}, estate=100, mode="pakistan").json()
    assert d["report"].startswith("Rules applied: Pakistan law")


def test_api_shares_equal_engine_for_all_csv_cases():
    import pandas as pd
    from pathlib import Path
    from engine.heirs import Case
    from engine.inference import distribute
    cases = pd.read_csv(Path(__file__).resolve().parent.parent / "data" / "test_cases.csv")
    for row in cases.to_dict("records"):
        heirs = {k: int(v) for k, v in (p.split(":") for p in row["heirs"].split(";"))}
        api = post(heirs=heirs, estate=1000, mode="hanafi").json()
        engine = distribute(Case(heirs=heirs, estate=1000))
        assert {h["key"]: Fraction(h["share"]["fraction"]) for h in api["heirs"]} == \
               {r.key: r.share for r in engine.results}, row["id"]


# ---------------------------------------------------------------- errors
@pytest.mark.parametrize("body, text", [
    ({"heirs": {"husband": 1, "wife": 1}}, "both a husband and wife"),
    ({"heirs": {}}, "No surviving heirs"),
    ({"heirs": {"dragon": 1}}, "Unknown heir type"),
    ({"heirs": {"son": 1}, "estate": -5}, "cannot be negative"),
    ({"heirs": {"son": 1}, "mode": "shafii"}, "Unknown mode"),
    ({"heirs": {"son_son": 1}, "mode": "pakistan"}, "predeceased children"),
])
def test_engine_input_errors_become_422(body, text):
    r = client.post("/api/distribute", json=body)
    assert r.status_code == 422
    err = r.json()["error"]
    assert err["type"] == "input" and text in err["message"]


@pytest.mark.parametrize("body", [
    {"heirs": {"son": "many"}},
    {"heirs": {"son": 1}, "estate": "lots"},
    {"heirs": {"son": 1}, "predeceased": [{"gender": "uncle", "sons": 1}]},
    {"heirs": {"son": 1}, "predeceased": [{"gender": "son", "sons": 99}]},
])
def test_malformed_requests_become_readable_422(body):
    r = client.post("/api/distribute", json=body)
    assert r.status_code == 422
    err = r.json()["error"]
    assert err["type"] == "input" and isinstance(err["message"], str) and err["message"]


def test_engine_error_becomes_500_without_a_result(monkeypatch):
    import api.main
    from engine.inference import EngineError

    def broken(_case):
        raise EngineError("Internal error: shares add up to 5/6, not 1.")
    monkeypatch.setattr(api.main, "distribute", broken)
    r = post(heirs={"son": 1}, estate=100)
    assert r.status_code == 500
    body = r.json()
    assert body["error"]["type"] == "engine" and "withheld" in body["error"]["message"]
    assert "heirs" not in body