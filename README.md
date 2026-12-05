# WirasatWizard

A rule-based expert system that calculates Islamic inheritance (Faraid) shares under the
Hanafi school, with an option to apply Pakistani law (Muslim Family Laws Ordinance 1961, s.4).

You enter the estate and who survived the deceased. The app shows each heir's share as a
fraction, a percentage and an amount in rupees, explains why each heir received that share
(with its Quran or fiqh source), and lists every rule that fired.

> Educational tool only. Consult a qualified scholar or court for an actual distribution.

## What it handles

- **Heirs:** spouse, children, son's children, parents, grandparents, full, consanguine and
  uterine siblings, nephews, paternal uncles and their sons
- **Money:** funeral costs, then debts, then a will to non-heirs (capped at 1/3). A bequest to
  an heir is flagged and not applied, because it needs the other heirs' consent.
- **Blocking (hajb):** nearer heirs exclude farther ones, including Hanafi positions such as
  the grandfather excluding siblings
- **Special cases:** Awl, Radd, Umariyyatayn, Minbariyya, Mushtaraka (Hanafi view), sisters
  inheriting as residuaries with daughters
- **Two rule modes:**
  - *Pakistan law:* Hanafi fiqh plus MFLO 1961 s.4. Children of a son or daughter who died
    before the deceased take the share their parent would have received.
  - *Pure Hanafi fiqh:* classical rules only. Grandchildren inherit in their own right.
- **Only a spouse survives:** choose whether the remainder goes to the spouse or stays
  unallocated

## Setup

Requires Python 3.13 or newer.

Windows:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Linux or macOS:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run

| What | Command |
|---|---|
| Web app | `streamlit run app.py` |
| Command-line demo | `python main.py` |
| Tests | `python -m pytest -q` |

## Project structure

```
app.py                     Streamlit interface
main.py                    command-line demo
engine/heirs.py            heir types, input checks, working memory
engine/knowledge_base.py   the rules, stored as data
engine/inference.py        forward-chaining engine and MFLO s.4 handling
engine/explain.py          report and table output
data/test_cases.csv        solved textbook-style cases used by the tests
tests/test_engine.py       automated tests
docs/README.md             design notes and known limitations
```

## Limitations

See [docs/README.md](docs/README.md). The main ones: no distant relatives (dhawu al-arham),
only one level of grandchildren, and no missing person or unborn child cases. The rules
still need to be verified by a scholar or against a faraid textbook.
WIRASAT_EOF