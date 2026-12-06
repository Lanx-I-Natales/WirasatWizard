"""Turns engine objects into API responses.

Rule of this module: it only reshapes what the engine already decided. It never
calculates a share. Exact fractions are passed through as text so the frontend
cannot round them wrongly.
"""
from __future__ import annotations

import re
from decimal import ROUND_HALF_UP, Decimal, localcontext
from fractions import Fraction

from engine.explain import format_report
from engine.heirs import HEIRS, MODES, Case
from engine.inference import Distribution, HeirResult

from .schemas import (DistributionOut, Flag, FractionOut, GroupOut, HeirOut, HeirTypeOut,
                      MetaOut, ModeOut, ReasonOut, Stage, StatusKind, TraceStep)

DISCLAIMER = ("WirasatWizard is an educational tool. Its results follow a draft rule set and "
              "must be confirmed by a qualified scholar (Mufti) or a court before any estate "
              "is actually divided.")

# ---------------------------------------------------------------- catalog for the input screen
GROUPS: list[tuple[str, str]] = [
    ("spouse", "Spouse"),
    ("children", "Children and grandchildren"),
    ("parents", "Parents and grandparents"),
    ("siblings", "Brothers and sisters"),
    ("extended", "Nephews, uncles and cousins"),
]

# key -> (group, short hint shown under the input)
HEIR_CATALOG: dict[str, tuple[str, str]] = {
    "husband": ("spouse", "The deceased's husband."),
    "wife": ("spouse", "Up to four wives; together they share one wife's portion."),
    "son": ("children", "Sons alive when the deceased died."),
    "daughter": ("children", "Daughters alive when the deceased died."),
    "son_son": ("children", "Sons of a son. Entered directly only in pure Hanafi mode."),
    "son_daughter": ("children", "Daughters of a son. Entered directly only in pure Hanafi mode."),
    "father": ("parents", "The deceased's father."),
    "mother": ("parents", "The deceased's mother."),
    "grandfather": ("parents", "Father's father."),
    "grandmother_paternal": ("parents", "Father's mother."),
    "grandmother_maternal": ("parents", "Mother's mother."),
    "full_brother": ("siblings", "Same father and same mother."),
    "full_sister": ("siblings", "Same father and same mother."),
    "consanguine_brother": ("siblings", "Same father, different mother."),
    "consanguine_sister": ("siblings", "Same father, different mother."),
    "uterine_brother": ("siblings", "Same mother, different father."),
    "uterine_sister": ("siblings", "Same mother, different father."),
    "full_nephew": ("extended", "Son of a full brother."),
    "consanguine_nephew": ("extended", "Son of a consanguine brother."),
    "full_uncle": ("extended", "Father's full brother."),
    "consanguine_uncle": ("extended", "Father's brother through the grandfather only."),
    "full_cousin": ("extended", "Son of a full paternal uncle."),
    "consanguine_cousin": ("extended", "Son of a consanguine paternal uncle."),
}

MODE_DESCRIPTIONS = {
    "pakistan": "Hanafi fiqh plus the Muslim Family Laws Ordinance 1961, s.4: children of a son "
                "or daughter who died first take that parent's share.",
    "hanafi": "Classical Hanafi rules only. Grandchildren inherit in their own right.",
}

if set(HEIR_CATALOG) != set(HEIRS):   # fail at startup, not halfway through a request
    raise RuntimeError(f"Heir catalog out of sync with engine: {set(HEIRS) ^ set(HEIR_CATALOG)}")


def build_meta() -> MetaOut:
    return MetaOut(
        heir_types=[HeirTypeOut(key=k, label=label, max=mx, group=HEIR_CATALOG[k][0],
                                hint=HEIR_CATALOG[k][1],
                                hidden_in_modes=["pakistan"] if k in ("son_son", "son_daughter") else [])
                    for k, (label, mx) in HEIRS.items()],
        groups=[GroupOut(key=k, label=v) for k, v in GROUPS],
        modes=[ModeOut(key=k, label=v, description=MODE_DESCRIPTIONS[k]) for k, v in MODES.items()],
        default_mode=next(iter(MODES)),
        disclaimer=DISCLAIMER,
    )


# ---------------------------------------------------------------- small converters
def fraction_out(f: Fraction) -> FractionOut:
    text = str(f.numerator) if f.denominator == 1 else f"{f.numerator}/{f.denominator}"
    return FractionOut(fraction=text, numerator=f.numerator, denominator=f.denominator,
                       percent=round(float(f) * 100, 4))


def money(f: Fraction) -> str:
    """Exact rupee amount rounded half-up to paisa, as text."""
    with localcontext() as ctx:
        ctx.prec = 60
        value = Decimal(f.numerator) / Decimal(f.denominator)
        return str(value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def status_kind(status: str) -> StatusKind:
    base = status.removesuffix(" (MFLO s.4)")
    if base == "blocked":
        return "blocked"
    if base == "fixed + residuary":
        return "fixed_residuary"
    if base == "fixed":
        return "fixed"
    if base == "residuary (nothing left)":
        return "nothing_left"
    if base == "residuary":
        return "residuary"
    return "no_share"


def heir_out(r: HeirResult) -> HeirOut:
    return HeirOut(
        key=r.key, label=r.label, count=r.count, status=r.status,
        status_kind=status_kind(r.status), via_mflo=r.status.endswith("(MFLO s.4)"),
        share=fraction_out(r.share), per_head=fraction_out(r.per_head),
        amount=money(r.amount), per_head_amount=money(r.amount / r.count),
        reasons=[ReasonOut(rule_id=x.rule_id, text=x.text, source=x.source,
                           needs_verification="verify" in x.source.lower())
                 for x in r.reasons])


_TRACE_STAGE: dict[str, Stage] = {"MFLO": "mflo", "BLOCK": "block", "FIXED": "fixed", "ASABA": "residuary",
                "AWL": "awl", "RADD": "radd", "RADD_SPOUSE": "radd_spouse"}
_TAG = re.compile(r"^\[([A-Z_]+)\]\s*(.*)$")


def trace_steps(trace: list[str]) -> list[TraceStep]:
    steps = []
    for line in trace:
        m = _TAG.match(line)
        if m:
            steps.append(TraceStep(stage=_TRACE_STAGE.get(m[1], "other"), text=m[2]))
        else:
            steps.append(TraceStep(stage="money", text=line))
    return steps


def flags(case: Case, d: Distribution) -> list[Flag]:
    tags = {m[1] for line in d.trace if (m := _TAG.match(line))}
    out: list[Flag] = []
    if "MFLO" in tags:
        out.append("mflo")
    if "AWL" in tags:
        out.append("awl")
    if "RADD" in tags:
        out.append("radd")
    if "RADD_SPOUSE" in tags:
        out.append("radd_spouse")
    if any("MOTHER_1_3_OF_REMAINDER" in line for line in d.trace):
        out.append("umariyyatayn")
    if Fraction(str(case.will)) > d.will_applied:
        out.append("will_capped")
    if Fraction(str(case.will_to_heir)) > 0:
        out.append("bequest_to_heir_ignored")
    if d.funeral + d.debts > d.estate:
        out.append("insolvent")
    if d.unallocated > 0:
        out.append("unallocated")
    return out


def distribution_out(case: Case, d: Distribution) -> DistributionOut:
    inheriting = [r for r in d.results if r.share > 0]
    excluded = [r for r in d.results if r.share == 0]
    unallocated_share = 1 - sum((r.share for r in d.results), Fraction(0))
    return DistributionOut(
        mode=d.mode, mode_label=MODES[d.mode],
        estate=money(d.estate), funeral=money(d.funeral), debts=money(d.debts),
        net_estate=money(d.net_estate), will_applied=money(d.will_applied),
        distributable=money(d.distributable), unallocated=money(d.unallocated),
        unallocated_share=fraction_out(unallocated_share),
        heirs=[heir_out(r) for r in inheriting + excluded],
        flags=flags(case, d), notes=d.notes, trace=trace_steps(d.trace),
        report=format_report(d))
