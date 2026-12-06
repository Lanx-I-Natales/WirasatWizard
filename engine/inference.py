"""Inference engine: forward chaining over the knowledge base.

Pipeline:  estate -> blocking (to a fixed point) -> fixed shares -> residuary -> Awl / Radd
           -> MFLO s.4 split (Pakistan mode) -> amounts
"""
from __future__ import annotations

from dataclasses import dataclass, field, replace
from fractions import Fraction

from .heirs import HEIRS, MODES, Case, Facts, Reason, to_money
from .knowledge_base import ASABA_RULES, BLOCK_RULES, FIXED_RULES

ZERO = Fraction(0)
ONE = Fraction(1)
MFLO_SRC = "Muslim Family Laws Ordinance 1961, s.4 (Pakistan)"


class EngineError(RuntimeError):
    """The rules produced shares that do not add up. This is a bug, never a user error."""


@dataclass
class HeirResult:
    key: str
    label: str
    count: int
    status: str                 # blocked / fixed / residuary / fixed + residuary / no share
    share: Fraction             # whole group's fraction of the distributable estate
    per_head: Fraction
    amount: Fraction            # group amount (Rs.)
    reasons: list[Reason] = field(default_factory=list)


@dataclass
class Distribution:
    estate: Fraction
    funeral: Fraction
    debts: Fraction
    net_estate: Fraction
    will_applied: Fraction
    distributable: Fraction
    results: list[HeirResult]
    notes: list[str]            # special-case flags (Awl, Radd, Umariyyatayn, ...)
    trace: list[str]            # forward-chaining log (which rules fired, in order)
    unallocated: Fraction = ZERO
    mode: str = "hanafi"


def check_total(shares, unallocated: Fraction) -> None:
    """Every case must hand out exactly the whole estate (shares + any unallocated part)."""
    total = sum(shares, ZERO) + unallocated
    if total != ONE:
        raise EngineError(f"Internal error: shares add up to {total}, not 1. "
                          "Please report this case.")


def distribute(case: Case) -> Distribution:
    case.validate()
    counts = {k: v for k, v in case.heirs.items() if v > 0}
    trace: list[str] = []
    notes: list[str] = []

    # MFLO s.4: a predeceased son/daughter with living children counts as alive.
    for p in case.predeceased:
        counts[p.gender] = counts.get(p.gender, 0) + 1
    if case.predeceased:
        notes.append("MFLO 1961 s.4 applied: each predeceased son or daughter was treated as "
                     "alive, and their children share what that parent would have received.")
        trace.append(f"[MFLO] {len(case.predeceased)} predeceased child(ren) counted as alive")
    facts = Facts(counts=counts)

    # ---- 1. Money side ------------------------------------------------
    estate, funeral, debts, will, will_to_heir = (to_money(x) for x in (
        case.estate, case.funeral, case.debts, case.will, case.will_to_heir))
    net = estate - funeral - debts
    if net < 0:
        notes.append("Funeral costs and debts are larger than the estate, so nothing is left "
                     "for the will or the heirs.")
        net = ZERO
    will_applied = min(will, net / 3)
    if will > will_applied:
        notes.append("Will exceeds 1/3 of the net estate, so it was capped at 1/3 "
                     "(more is valid only with the consent of all heirs).")
    if will_to_heir > 0:
        notes.append(f"Bequest to an heir (Rs. {float(will_to_heir):,.0f}) was NOT applied: under "
                     "Hanafi law it is valid only if all the other heirs consent after the death. "
                     "If they consent, settle it separately from this calculation.")
    distributable = net - will_applied
    trace.append(f"Estate {estate} - funeral {funeral} - debts {debts} = net {net}; "
                 f"will applied {will_applied}; distributable {distributable}")

    # ---- 2. Blocking (hajb), repeated until nothing changes ----------
    changed = True
    while changed:
        changed = False
        for r in BLOCK_RULES:
            if facts.n(r.heir) > 0 and r.heir not in facts.blocked and r.condition(facts):
                facts.blocked[r.heir] = Reason(r.id, r.reason, r.source)
                trace.append(f"[BLOCK] {r.id}: {r.heir} excluded")
                changed = True

    # ---- 3. Fixed shares (furud) -------------------------------------
    for r in FIXED_RULES:
        if r.heir in facts.fixed or facts.a(r.heir) == 0:
            continue
        if r.condition(facts):
            facts.fixed[r.heir] = r.share(facts) if callable(r.share) else r.share
            facts.reasons[r.heir].append(Reason(r.id, r.reason, r.source))
            trace.append(f"[FIXED] {r.id}: {r.heir} = {facts.fixed[r.heir]}")
            if r.id == "MOTHER_1_3_OF_REMAINDER":
                notes.append("Umariyyatayn case: mother receives 1/3 of the remainder after the spouse.")

    # ---- 4. Residuary (asaba): nearest tier takes what is left -------
    fixed_total = sum(facts.fixed.values(), ZERO)
    residue = ONE - fixed_total
    for tier in sorted({r.tier for r in ASABA_RULES}):
        members = [r for r in ASABA_RULES
                   if r.tier == tier and facts.a(r.heir) > 0 and r.condition(facts)]
        if not members:
            continue
        units = sum(r.weight * facts.a(r.heir) for r in members)
        for r in members:
            facts.asaba_members.add(r.heir)
            if residue > 0:
                facts.reasons[r.heir].append(Reason(r.id, r.reason, r.source))
                facts.residue[r.heir] = residue * r.weight * facts.a(r.heir) / units
                trace.append(f"[ASABA] {r.id}: {r.heir} = {facts.residue[r.heir]}")
        if residue <= 0:
            notes.append("Fixed shares exhausted the estate, so the residuary heirs receive nothing.")
        break  # only the nearest tier inherits the residue

    # ---- 5. Adjustments ----------------------------------------------
    unallocated = ZERO
    if fixed_total > 1:                                   # AWL
        for h in facts.fixed:
            facts.fixed[h] /= fixed_total
            facts.reasons[h].append(Reason(
                "AWL", f"Awl: fixed shares totalled {fixed_total} (>1), so every share was "
                       f"reduced proportionally.", "Consensus of the Companions (ijma)"))
        notes.append(f"Awl applied: fixed shares summed to {fixed_total}; all shares scaled down.")
        trace.append(f"[AWL] total {fixed_total} -> 1")
    elif residue > 0 and not facts.asaba_members:         # RADD
        spouse_keys = [h for h in ("husband", "wife") if h in facts.fixed]
        others = [h for h in facts.fixed if h not in spouse_keys]
        spouse_total = sum((facts.fixed[h] for h in spouse_keys), ZERO)
        others_total = sum((facts.fixed[h] for h in others), ZERO)
        if others:
            for h in others:
                facts.fixed[h] = facts.fixed[h] / others_total * (ONE - spouse_total)
                facts.reasons[h].append(Reason(
                    "RADD", "Radd: surplus returned to the fixed-share heirs (not the spouse) "
                            "in proportion to their shares.", "Hanafi fiqh"))
            notes.append("Radd applied: surplus returned to non-spouse fixed-share heirs.")
            trace.append(f"[RADD] surplus {residue} redistributed")
        elif spouse_keys and case.spouse_takes_remainder:
            h = spouse_keys[0]
            facts.fixed[h] += residue
            facts.reasons[h].append(Reason(
                "RADD_SPOUSE", "No other heir exists, so the remainder was returned to the "
                               "spouse (radd to the spouse, as held by later Hanafi jurists).",
                "Later Hanafi fatwa (verify reference, e.g. Radd al-Muhtar)"))
            notes.append("Only a spouse survives: the remainder was given to the spouse, as chosen.")
            trace.append(f"[RADD_SPOUSE] surplus {residue} returned to {h}")
        else:
            unallocated = residue
            notes.append("Only a spouse survives and no other heir exists: the remainder is not "
                         "allocated (it would go to distant relatives or the state). Many later "
                         "Hanafi jurists return it to the spouse; choose that option to apply it. "
                         "Consult a scholar.")

    # ---- 6. Build results ---------------------------------------------
    results: list[HeirResult] = []
    for key, (label, _max) in HEIRS.items():
        n = facts.n(key)
        if n == 0:
            continue
        fx, rs = facts.fixed.get(key, ZERO), facts.residue.get(key, ZERO)
        share = fx + rs
        if key in facts.blocked:
            status, reasons = "blocked", [facts.blocked[key]]
        else:
            reasons = facts.reasons.get(key, [])
            if fx and rs:
                status = "fixed + residuary"
            elif fx:
                status = "fixed"
            elif key in facts.asaba_members:
                status = "residuary" if rs else "residuary (nothing left)"
                if not rs:
                    reasons = [Reason("EXHAUSTED", "Would be a residuary heir, but the fixed "
                                      "shares used up the whole estate.", "Hanafi fiqh")]
            else:
                status = "no share"
                reasons = [Reason("NONE", "No rule gives this heir a share in this case "
                                  "(outside the scope of this system's rule set).", "-")]
        results.append(HeirResult(key, label, n, status, share, share / n,
                                  share * distributable, list(reasons)))

    if case.predeceased:
        results = _split_predeceased(results, case, distributable)

    check_total((r.share for r in results), unallocated)
    return Distribution(estate, funeral, debts, net, will_applied, distributable,
                        results, notes, trace, unallocated * distributable, case.mode)


def _split_predeceased(results: list[HeirResult], case: Case,
                       distributable: Fraction) -> list[HeirResult]:
    """Replace each predeceased child's seat with rows for their own children (2:1)."""
    out: list[HeirResult] = []
    for r in results:
        pre = [p for p in case.predeceased if p.gender == r.key]
        if not pre:
            out.append(r)
            continue
        living = case.heirs.get(r.key, 0)
        if living:
            share = r.per_head * living
            out.append(replace(r, count=living, share=share, amount=share * distributable))
        for i, p in enumerate(pre, 1):
            parent = p.name or f"predeceased {r.key} #{i}"
            title = parent[:1].upper() + parent[1:]
            pronoun = "his" if r.key == "son" else "her"
            units = 2 * p.sons + p.daughters
            why = Reason("MFLO_S4", f"{title} died before the deceased, so under MFLO "
                         f"s.4 {pronoun} children take the share {parent} would have received, "
                         "split 2:1 between sons and daughters.", MFLO_SRC)
            for child, n, weight in (("son", p.sons, 2), ("daughter", p.daughters, 1)):
                if n == 0:
                    continue
                share = r.per_head * weight * n / units
                out.append(HeirResult(
                    key=f"predeceased_{r.key}_{i}_{child}",
                    label=f"{child.capitalize()}(s) of {parent}",
                    count=n, status=f"{r.status} (MFLO s.4)", share=share,
                    per_head=share / n, amount=share * distributable,
                    reasons=[why] + [replace(x, text=f"{title}'s seat: {x.text}")
                                     for x in r.reasons]))
    return out


def mode_label(mode: str) -> str:
    return MODES.get(mode, mode)
