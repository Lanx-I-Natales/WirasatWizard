"""API contract: the exact shape of every request and response.

The frontend relies on these models, so change them carefully. FastAPI uses them to
validate requests and to document the API at /docs.
"""
from __future__ import annotations

from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field

# ---------------------------------------------------------------- requests


class PredeceasedIn(BaseModel):
    """A son or daughter who died before the deceased, leaving children (Pakistan mode)."""
    gender: Literal["son", "daughter"]
    sons: int = Field(0, ge=0, le=50)
    daughters: int = Field(0, ge=0, le=50)
    name: str = Field("", max_length=60)


class CaseIn(BaseModel):
    """One inheritance question. Amounts are in rupees."""
    heirs: dict[str, int] = Field(default_factory=dict,
                                  description="Heir key -> count, e.g. {'son': 2}")
    estate: Decimal = Decimal(0)
    funeral: Decimal = Decimal(0)
    debts: Decimal = Decimal(0)
    will: Decimal = Decimal(0)
    will_to_heir: Decimal = Decimal(0)
    mode: str = "pakistan"
    predeceased: list[PredeceasedIn] = Field(default_factory=list, max_length=20)
    spouse_takes_remainder: bool = False


# ---------------------------------------------------------------- responses


class FractionOut(BaseModel):
    """An exact share. Use 'fraction' for display; 'percent' only for drawing charts."""
    fraction: str          # "7/24", "1" or "0"
    numerator: int
    denominator: int
    percent: float         # rounded to 4 decimal places


class ReasonOut(BaseModel):
    rule_id: str
    text: str
    source: str
    needs_verification: bool   # True when the engine's own source says "verify"


StatusKind = Literal["fixed", "residuary", "fixed_residuary", "nothing_left", "blocked", "no_share"]


class HeirOut(BaseModel):
    key: str
    label: str
    count: int
    status: str            # the engine's wording, e.g. "residuary (MFLO s.4)"
    status_kind: StatusKind
    via_mflo: bool         # a grandchild inheriting a predeceased parent's share
    share: FractionOut     # the whole group's share
    per_head: FractionOut
    amount: str            # rupees, 2 decimals, as text to avoid rounding drift
    per_head_amount: str
    reasons: list[ReasonOut]


Stage = Literal["money", "mflo", "block", "fixed", "residuary", "awl", "radd", "radd_spouse", "other"]

class TraceStep(BaseModel):
    stage: Stage
    text: str


Flag = Literal["mflo", "awl", "radd", "radd_spouse", "umariyyatayn", "will_capped",
               "bequest_to_heir_ignored", "insolvent", "unallocated"]


class DistributionOut(BaseModel):
    mode: str
    mode_label: str
    estate: str
    funeral: str
    debts: str
    net_estate: str
    will_applied: str
    distributable: str
    unallocated: str
    unallocated_share: FractionOut
    heirs: list[HeirOut]   # inheriting heirs first, then excluded ones
    flags: list[Flag]      # special cases that applied, for badges
    notes: list[str]       # the engine's explanations of those special cases
    trace: list[TraceStep]
    report: str            # plain-text report, ready to download


class HeirTypeOut(BaseModel):
    key: str
    label: str
    max: int
    group: str
    hint: str
    hidden_in_modes: list[str]


class GroupOut(BaseModel):
    key: str
    label: str


class ModeOut(BaseModel):
    key: str
    label: str
    description: str


class MetaOut(BaseModel):
    heir_types: list[HeirTypeOut]
    groups: list[GroupOut]
    modes: list[ModeOut]
    default_mode: str
    disclaimer: str


class ErrorOut(BaseModel):
    type: Literal["input", "engine"]
    message: str


class ErrorResponse(BaseModel):
    error: ErrorOut