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
    # extended male residuaries, nearest first
    "full_nephew": ("Full brother's son(s)", 50),
    "consanguine_nephew": ("Consanguine brother's son(s)", 50),
    "full_uncle": ("Full paternal uncle(s) (father's full brother)", 50),
    "consanguine_uncle": ("Consanguine paternal uncle(s) (father's half-brother, same father)", 50),
    "full_cousin": ("Full paternal uncle's son(s)", 50),
    "consanguine_cousin": ("Consanguine paternal uncle's son(s)", 50),
}

SIBLINGS = (
    "full_brother", "full_sister",
    "consanguine_brother", "consanguine_sister",
    "uterine_brother", "uterine_sister",
)

# Which body of rules to apply. The first entry is the app's default.
MODES: dict[str, str] = {
    "pakistan": "Pakistan law (Hanafi fiqh + MFLO 1961 s.4)",
    "hanafi": "Pure Hanafi fiqh",
}


class InputError(ValueError):
    """Raised when the user supplies an impossible or unsupported family."""


def to_money(x) -> Fraction:
    if isinstance(x, Fraction):
        return x
    try:
        return Fraction(str(x))
    except (ValueError, ZeroDivisionError):
        raise InputError(f"Not a valid amount: {x!r}") from None


@dataclass
class PredeceasedChild:
    """A son or daughter who died before the deceased, leaving children (MFLO 1961 s.4)."""
    gender: str          # "son" or "daughter"
    sons: int = 0        # their sons alive when the deceased died
    daughters: int = 0   # their daughters alive when the deceased died
    name: str = ""       # optional, only used in labels


@dataclass
class Case:
    """One inheritance problem: who survived + the money side."""
    heirs: dict[str, int]
    estate: float = 0
    funeral: float = 0
    debts: float = 0
    will: float = 0                  # bequest to non-heirs (capped at 1/3)
    will_to_heir: float = 0          # bequest to an heir (not applied, see inference)
    mode: str = "hanafi"
    predeceased: list[PredeceasedChild] = field(default_factory=list)
    spouse_takes_remainder: bool = False   # only matters when a spouse is the sole heir

    def validate(self) -> None:
        if self.mode not in MODES:
            raise InputError(f"Unknown mode {self.mode!r}; use one of {', '.join(MODES)}")

        for key, n in self.heirs.items():
            if key not in HEIRS:
                raise InputError(f"Unknown heir type: {key!r}")
            if isinstance(n, bool) or not isinstance(n, int) or n < 0:
                raise InputError(f"Count for {key} must be a whole number >= 0")
            if n > HEIRS[key][1]:
                raise InputError(f"{HEIRS[key][0]}: maximum allowed is {HEIRS[key][1]}")
        if self.heirs.get("husband", 0) and self.heirs.get("wife", 0):
            raise InputError("A deceased cannot leave both a husband and wife/wives.")

        self._validate_predeceased()

        if not any(self.heirs.values()) and not self.predeceased:
            raise InputError("No surviving heirs were entered.")
        for name in ("estate", "funeral", "debts", "will", "will_to_heir"):
            if to_money(getattr(self, name)) < 0:
                raise InputError(f"{name} cannot be negative")

    def _validate_predeceased(self) -> None:
        if self.predeceased and self.mode != "pakistan":
            raise InputError("Predeceased children only inherit through their children under "
                             "Pakistan law (MFLO 1961 s.4). Switch to Pakistan law mode, or enter "
                             "the grandchildren as son's son / son's daughter.")
        if self.mode == "pakistan" and (self.heirs.get("son_son") or self.heirs.get("son_daughter")):
            raise InputError("In Pakistan law mode, enter grandchildren under 'predeceased children' "
                             "with their parent. Grandchildren whose parent is alive do not inherit.")
        for i, p in enumerate(self.predeceased, 1):
            who = p.name or f"Predeceased child #{i}"
            if p.gender not in ("son", "daughter"):
                raise InputError(f"{who}: gender must be 'son' or 'daughter'")
            for n in (p.sons, p.daughters):
                if isinstance(n, bool) or not isinstance(n, int) or not 0 <= n <= 50:
                    raise InputError(f"{who}: number of children must be a whole number from 0 to 50")
            if p.sons + p.daughters == 0:
                raise InputError(f"{who}: has no living children, so leave them out "
                                 "(MFLO s.4 only applies through living children).")
        if self.heirs.get("son", 0) + sum(p.gender == "son" for p in self.predeceased) > 50:
            raise InputError("Son(s): maximum allowed is 50, including predeceased sons")
        if self.heirs.get("daughter", 0) + sum(p.gender == "daughter" for p in self.predeceased) > 50:
            raise InputError("Daughter(s): maximum allowed is 50, including predeceased daughters")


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
