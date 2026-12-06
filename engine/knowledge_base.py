"""Knowledge base: Hanafi inheritance rules stored as DATA (not buried in if-else).

Three rule families:
  BLOCK_RULES  - hajb (exclusion)
  FIXED_RULES  - ashab al-furud (Qur'anic fixed shares); first matching rule per heir wins
  ASABA_RULES  - residuary heirs, grouped in priority tiers (lower tier = nearer)

!! Draft knowledge base: have a faraid teacher / scholar verify before final submission.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from fractions import Fraction as F
from typing import Callable, Union

from .heirs import HEIRS, Facts

Cond = Callable[[Facts], bool]


@dataclass(frozen=True)
class BlockRule:
    id: str
    heir: str
    condition: Cond
    reason: str
    source: str


@dataclass(frozen=True)
class FixedRule:
    id: str
    heir: str
    condition: Cond
    share: Union[F, Callable]          # group share; may be a function of Facts
    reason: str
    source: str


@dataclass(frozen=True)
class AsabaRule:
    id: str
    heir: str
    tier: int
    weight: int                        # 2 for males, 1 for females (the 2:1 rule)
    condition: Cond
    reason: str
    source: str


# ---------------------------------------------------------------- sources
Q411 = "Quran 4:11"
Q412 = "Quran 4:12"
Q4176 = "Quran 4:176"
HANAFI = "Hanafi fiqh (verify in al-Sirajiyyah)"
GM_SRC = "Hadith and ijma on the grandmother's 1/6 (verify exact reference)"
UMAR = "Ruling of Umar (RA) accepted by the jurists (Umariyyatayn)"

# ---------------------------------------------------------------- BLOCKING
BLOCK_RULES: list[BlockRule] = []


def _block(heirs, blocker_label, cond, source=HANAFI):
    for h in heirs:
        BLOCK_RULES.append(BlockRule(
            id=f"HAJB_{h.upper()}_BY_{re.sub(r'[^A-Z0-9]+', '_', blocker_label.upper()).strip('_')}",
            heir=h, condition=cond,
            reason=f"Blocked (hajb) by {blocker_label}.", source=source))


_SON = lambda f: f.n("son") > 0
_SON_SON = lambda f: f.n("son_son") > 0
_FATHER = lambda f: f.n("father") > 0
_MOTHER = lambda f: f.n("mother") > 0
_GRANDFATHER = lambda f: f.a("grandfather") > 0     # active only if father is absent

# grandchildren through a son
_block(["son_son", "son_daughter"], "the son", _SON)
_block(["son_daughter"], "two or more daughters",
       lambda f: f.n("daughter") >= 2 and f.a("son_son") == 0)

# grandparents
_block(["grandfather"], "the father", _FATHER)
_block(["grandmother_paternal"], "the father", _FATHER)
_block(["grandmother_paternal", "grandmother_maternal"], "the mother", _MOTHER)

# full siblings
_block(["full_brother", "full_sister"], "the son", _SON)
_block(["full_brother", "full_sister"], "the son's son", _SON_SON)
_block(["full_brother", "full_sister"], "the father", _FATHER)
_block(["full_brother", "full_sister"], "the paternal grandfather (Hanafi)", _GRANDFATHER)

# consanguine siblings
_cons = ["consanguine_brother", "consanguine_sister"]
_block(_cons, "the son", _SON)
_block(_cons, "the son's son", _SON_SON)
_block(_cons, "the father", _FATHER)
_block(_cons, "the paternal grandfather (Hanafi)", _GRANDFATHER)
_block(_cons, "a full brother", lambda f: f.a("full_brother") > 0)
_block(_cons, "a full sister inheriting with daughters",
       lambda f: f.a("full_sister") > 0 and f.has_female_desc())
_block(["consanguine_sister"], "two or more full sisters (2/3 already complete)",
       lambda f: f.a("full_sister") >= 2 and f.a("consanguine_brother") == 0
       and not f.has_desc())

# uterine siblings
_ut = ["uterine_brother", "uterine_sister"]
_block(_ut, "a descendant of the deceased", lambda f: f.has_desc())
_block(_ut, "the father", _FATHER)
_block(_ut, "the paternal grandfather", _GRANDFATHER)

# extended male residuaries (nephews, uncles, cousins), nearest first
EXTENDED_ASABA = ["full_nephew", "consanguine_nephew", "full_uncle",
                  "consanguine_uncle", "full_cousin", "consanguine_cousin"]
_block(EXTENDED_ASABA, "a nearer male residuary (son, son's son, father, grandfather or brother)",
       lambda f: any(f.a(h) > 0 for h in ("son", "son_son", "father", "grandfather",
                                          "full_brother", "consanguine_brother")))
_block(EXTENDED_ASABA, "a sister inheriting as residuary with daughters",
       lambda f: (f.a("full_sister") > 0 or f.a("consanguine_sister") > 0) and f.has_female_desc())
for _i, _h in enumerate(EXTENDED_ASABA):
    for _nearer in EXTENDED_ASABA[:_i]:
        _block([_h], HEIRS[_nearer][0].lower().replace("(s)", ""),
               lambda f, _n=_nearer: f.a(_n) > 0)

# ---------------------------------------------------------------- FIXED SHARES
# ORDER MATTERS: spouse rules first (Umariyyatayn needs the spouse share).
FIXED_RULES: list[FixedRule] = [
    # Husband
    FixedRule("HUSBAND_1_4", "husband", lambda f: f.has_desc(), F(1, 4),
              "Husband gets 1/4 because the deceased left descendants.", Q412),
    FixedRule("HUSBAND_1_2", "husband", lambda f: True, F(1, 2),
              "Husband gets 1/2 because the deceased left no descendants.", Q412),
    # Wife / wives (group share, divided equally)
    FixedRule("WIFE_1_8", "wife", lambda f: f.has_desc(), F(1, 8),
              "Wife (all wives together) gets 1/8 because the deceased left descendants.", Q412),
    FixedRule("WIFE_1_4", "wife", lambda f: True, F(1, 4),
              "Wife (all wives together) gets 1/4 because the deceased left no descendants.", Q412),
    # Father / grandfather
    FixedRule("FATHER_1_6_MALE_DESC", "father", lambda f: f.has_male_desc(), F(1, 6),
              "Father gets 1/6 because the deceased left a son or son's son.", Q411),
    FixedRule("FATHER_1_6_FEMALE_DESC", "father", lambda f: f.has_desc(), F(1, 6),
              "Father gets 1/6 (and also the residue) because the deceased left only female descendants.", Q411),
    FixedRule("GRANDFATHER_1_6_MALE_DESC", "grandfather", lambda f: f.has_male_desc(), F(1, 6),
              "Grandfather (acting as father) gets 1/6 because a son or son's son exists.", HANAFI),
    FixedRule("GRANDFATHER_1_6_FEMALE_DESC", "grandfather", lambda f: f.has_desc(), F(1, 6),
              "Grandfather (acting as father) gets 1/6 plus the residue because only female descendants exist.", HANAFI),
    # Mother
    FixedRule("MOTHER_1_6", "mother", lambda f: f.has_desc() or f.sibling_total() >= 2, F(1, 6),
              "Mother gets 1/6 because the deceased left descendants or two or more siblings.", Q411),
    FixedRule("MOTHER_1_3_OF_REMAINDER", "mother",
              lambda f: f.n("father") > 0 and f.spouse_present(),
              lambda f: (1 - f.spouse_share()) / 3,
              "Umariyyatayn: spouse + both parents only, so mother gets 1/3 of what remains after the spouse.", UMAR),
    FixedRule("MOTHER_1_3", "mother", lambda f: True, F(1, 3),
              "Mother gets 1/3 because there are no descendants and fewer than two siblings.", Q411),
]

for _h in ("grandmother_paternal", "grandmother_maternal"):
    FIXED_RULES.append(FixedRule(
        f"GRANDMOTHER_1_6_{_h.upper()}", _h, lambda f: True,
        (lambda f, _h=_h: F(1, 6) * f.a(_h) /
         (f.a("grandmother_paternal") + f.a("grandmother_maternal"))),
        "Grandmother(s) share 1/6 equally.", GM_SRC))

FIXED_RULES += [
    # Daughters (only when there is no son)
    FixedRule("DAUGHTER_1_2", "daughter", lambda f: f.n("son") == 0 and f.n("daughter") == 1, F(1, 2),
              "A single daughter with no son gets 1/2.", Q411),
    FixedRule("DAUGHTER_2_3", "daughter", lambda f: f.n("son") == 0 and f.n("daughter") >= 2, F(2, 3),
              "Two or more daughters with no son share 2/3 equally.", Q411),
    # Son's daughters
    FixedRule("SON_DAUGHTER_1_2", "son_daughter",
              lambda f: f.a("son_daughter") == 1 and f.n("daughter") == 0 and f.a("son_son") == 0, F(1, 2),
              "A single son's daughter with no daughter or son's son gets 1/2.", HANAFI),
    FixedRule("SON_DAUGHTER_2_3", "son_daughter",
              lambda f: f.a("son_daughter") >= 2 and f.n("daughter") == 0 and f.a("son_son") == 0, F(2, 3),
              "Two or more son's daughters (no daughter) share 2/3.", HANAFI),
    FixedRule("SON_DAUGHTER_1_6", "son_daughter",
              lambda f: f.n("daughter") == 1 and f.a("son_son") == 0, F(1, 6),
              "Son's daughter(s) get 1/6, completing the daughters' 2/3 (takmilat al-thuluthayn).", HANAFI),
    # Full sisters (fixed only when no descendants at all and no full brother)
    FixedRule("FULL_SISTER_1_2", "full_sister",
              lambda f: f.a("full_sister") == 1 and f.a("full_brother") == 0 and not f.has_desc(), F(1, 2),
              "A single full sister (no descendants, father or full brother) gets 1/2.", Q4176),
    FixedRule("FULL_SISTER_2_3", "full_sister",
              lambda f: f.a("full_sister") >= 2 and f.a("full_brother") == 0 and not f.has_desc(), F(2, 3),
              "Two or more full sisters share 2/3.", Q4176),
    # Consanguine sisters
    FixedRule("CONS_SISTER_1_2", "consanguine_sister",
              lambda f: f.a("consanguine_sister") == 1 and f.a("consanguine_brother") == 0
              and f.a("full_sister") == 0 and not f.has_desc(), F(1, 2),
              "A single consanguine sister (no full siblings) gets 1/2.", Q4176),
    FixedRule("CONS_SISTER_2_3", "consanguine_sister",
              lambda f: f.a("consanguine_sister") >= 2 and f.a("consanguine_brother") == 0
              and f.a("full_sister") == 0 and not f.has_desc(), F(2, 3),
              "Two or more consanguine sisters share 2/3.", Q4176),
    FixedRule("CONS_SISTER_1_6", "consanguine_sister",
              lambda f: f.a("consanguine_sister") > 0 and f.a("consanguine_brother") == 0
              and f.a("full_sister") == 1 and not f.has_desc(), F(1, 6),
              "Consanguine sister(s) get 1/6, completing the full sister's 2/3.", HANAFI),
]

for _h in ("uterine_brother", "uterine_sister"):
    FIXED_RULES.append(FixedRule(
        f"UTERINE_1_6_{_h.upper()}", _h,
        lambda f: f.a("uterine_brother") + f.a("uterine_sister") == 1, F(1, 6),
        "A single uterine sibling gets 1/6.", Q412))
    FIXED_RULES.append(FixedRule(
        f"UTERINE_1_3_{_h.upper()}", _h,
        lambda f: f.a("uterine_brother") + f.a("uterine_sister") >= 2,
        (lambda f, _h=_h: F(1, 3) * f.a(_h) / (f.a("uterine_brother") + f.a("uterine_sister"))),
        "Two or more uterine siblings share 1/3 equally (male = female).", Q412))

# ---------------------------------------------------------------- RESIDUARY (ASABA)
ASABA_RULES: list[AsabaRule] = [
    AsabaRule("ASABA_SON", "son", 1, 2, lambda f: True,
              "Son is a residuary heir; he takes twice a daughter's share.", Q411),
    AsabaRule("ASABA_DAUGHTER_WITH_SON", "daughter", 1, 1, lambda f: f.a("son") > 0,
              "Daughter becomes residuary alongside the son (2:1).", Q411),
    AsabaRule("ASABA_SON_SON", "son_son", 2, 2, lambda f: True,
              "Son's son is a residuary heir (no son present).", HANAFI),
    AsabaRule("ASABA_SON_DAUGHTER_WITH_SON_SON", "son_daughter", 2, 1, lambda f: f.a("son_son") > 0,
              "Son's daughter becomes residuary alongside the son's son (2:1).", HANAFI),
    AsabaRule("ASABA_FATHER", "father", 3, 1, lambda f: not f.has_male_desc(),
              "Father takes the residue because there is no male descendant.", Q411),
    AsabaRule("ASABA_GRANDFATHER", "grandfather", 3, 1, lambda f: not f.has_male_desc(),
              "Grandfather (acting as father) takes the residue.", HANAFI),
    AsabaRule("ASABA_FULL_BROTHER", "full_brother", 4, 2, lambda f: True,
              "Full brother is a residuary heir.", Q4176),
    AsabaRule("ASABA_FULL_SISTER", "full_sister", 4, 1,
              lambda f: f.a("full_brother") > 0 or f.has_female_desc(),
              "Full sister is residuary (with a full brother 2:1, or with daughters as asaba ma'a al-ghayr).", Q4176),
    AsabaRule("ASABA_CONS_BROTHER", "consanguine_brother", 5, 2, lambda f: True,
              "Consanguine brother is a residuary heir.", Q4176),
    AsabaRule("ASABA_CONS_SISTER", "consanguine_sister", 5, 1,
              lambda f: f.a("consanguine_brother") > 0 or f.has_female_desc(),
              "Consanguine sister is residuary (with a consanguine brother 2:1, or with daughters).", Q4176),
]

for _tier, _h in enumerate(EXTENDED_ASABA, start=6):
    ASABA_RULES.append(AsabaRule(
        f"ASABA_{_h.upper()}", _h, _tier, 2, lambda f: True,
        f"{HEIRS[_h][0]} is a residuary heir because no nearer male relative survives.", HANAFI))
