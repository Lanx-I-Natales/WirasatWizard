"""Heir model and working memory (the 'facts' side of the expert system)."""
from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from fractions import Fraction

# key -> (display label, maximum allowed count)
HEIRS: dict[str, tuple[str, int]] = {
    "husband": ("Husband", 1),
    "wife": ("Wife / Wives", 4),
    "son": ("Son(s)", 50),
    "daughter": ("Daughter(s)", 50),
    "father": ("Father", 1),
    "mother": ("Mother", 1),
    "grandfather": ("Paternal grandfather", 1),
    "grandmother_paternal": ("Paternal grandmother (father's mother)", 1),
    "grandmother_maternal": ("Maternal grandmother (mother's mother)", 1),
    "son_son": ("Son's son(s)", 50),
    "son_daughter": ("Son's daughter(s)", 50),
    "full_brother": ("Full brother(s)", 50),
    "full_sister": ("Full sister(s)", 50),
    "consanguine_brother": ("Consanguine brother(s) (same father)", 50),
    "consanguine_sister": ("Consanguine sister(s) (same father)", 50),
    "uterine_brother": ("Uterine brother(s) (same mother)", 50),
    "uterine_sister": ("Uterine sister(s) (same mother)", 50),
}

SIBLINGS = (
    "full_brother", "full_sister",
    "consanguine_brother", "consanguine_sister",
    "uterine_brother", "uterine_sister",
)


class InputError(ValueError):
    """Raised when the user supplies an impossible family."""


def to_money(x) -> Fraction:
    return x if isinstance(x, Fraction) else Fraction(str(x))


@dataclass
class Case:
    """One inheritance problem: who survived + the money side."""
    heirs: dict[str, int]
    estate: float = 0
    funeral: float = 0
    debts: float = 0
    will: float = 0  # bequest to non-heirs

    def validate(self) -> None:
        for key, n in self.heirs.items():
            if key not in HEIRS:
                raise InputError(f"Unknown heir type: {key!r}")
            if not isinstance(n, int) or n < 0:
                raise InputError(f"Count for {key} must be a whole number >= 0")
            if n > HEIRS[key][1]:
                raise InputError(f"{HEIRS[key][0]}: maximum allowed is {HEIRS[key][1]}")
        if self.heirs.get("husband", 0) and self.heirs.get("wife", 0):
            raise InputError("A deceased cannot leave both a husband and wife/wives.")
        if not any(self.heirs.values()):
            raise InputError("No surviving heirs were entered.")
        for name in ("estate", "funeral", "debts", "will"):
            if to_money(getattr(self, name)) < 0:
                raise InputError(f"{name} cannot be negative")


@dataclass
class Reason:
    rule_id: str
    text: str
    source: str


@dataclass
class Facts:
    """Working memory: raw counts + everything the rules infer."""
    counts: dict[str, int]
    blocked: dict[str, Reason] = field(default_factory=dict)
    fixed: dict[str, Fraction] = field(default_factory=dict)     # group share (furud)
    residue: dict[str, Fraction] = field(default_factory=dict)   # group share (asaba)
    asaba_members: set[str] = field(default_factory=set)
    reasons: dict[str, list[Reason]] = field(default_factory=lambda: defaultdict(list))

    # --- helpers used by rule conditions ---
    def n(self, h: str) -> int:
        """Raw count of heir type h."""
        return self.counts.get(h, 0)

    def a(self, h: str) -> int:
        """Active count: 0 if the heir type has been blocked."""
        return 0 if h in self.blocked else self.n(h)

    def has_male_desc(self) -> bool:
        return self.n("son") > 0 or self.n("son_son") > 0

    def has_female_desc(self) -> bool:
        return self.n("daughter") > 0 or self.n("son_daughter") > 0

    def has_desc(self) -> bool:
        return self.has_male_desc() or self.has_female_desc()

    def sibling_total(self) -> int:
        # Hanafi: siblings reduce the mother's share even if they are themselves blocked.
        return sum(self.n(s) for s in SIBLINGS)

    def spouse_present(self) -> bool:
        return self.n("husband") + self.n("wife") > 0

    def spouse_share(self) -> Fraction:
        return self.fixed.get("husband", Fraction(0)) + self.fixed.get("wife", Fraction(0))
