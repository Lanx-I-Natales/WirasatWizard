"""Explanation facility: turns a Distribution into readable text / table rows."""
from __future__ import annotations

from .inference import Distribution, mode_label


def fmt(frac) -> str:
    return str(frac.numerator) if frac.denominator == 1 else f"{frac.numerator}/{frac.denominator}"


def to_rows(d: Distribution) -> list[dict]:
    """Rows ready for pandas.DataFrame / Streamlit tables."""
    return [{
        "Heir": r.label, "Count": r.count, "Status": r.status,
        "Share (fraction)": fmt(r.share), "Share (%)": round(float(r.share) * 100, 2),
        "Per person": fmt(r.per_head), "Amount (Rs.)": round(float(r.amount), 2),
    } for r in d.results]


def format_report(d: Distribution) -> str:
    out = [f"Rules applied: {mode_label(d.mode)}",
           f"Net estate: Rs. {float(d.net_estate):,.2f}  |  Will: Rs. {float(d.will_applied):,.2f}"
           f"  |  Distributable: Rs. {float(d.distributable):,.2f}", ""]
    for r in d.results:
        out.append(f"* {r.label} x{r.count}: {fmt(r.share)} ({float(r.share)*100:.2f}%)  "
                   f"= Rs. {float(r.amount):,.2f}   [{r.status}]")
        for why in r.reasons:
            out.append(f"    - {why.text}  ({why.source})")
    if d.unallocated:
        out.append(f"\nUnallocated: Rs. {float(d.unallocated):,.2f}")
    if d.notes:
        out.append("\nSpecial-case flags:")
        out += [f"  ! {n}" for n in d.notes]
    out.append("\nEducational tool only. Consult a qualified scholar or court for actual distribution.")
    return "\n".join(out)
