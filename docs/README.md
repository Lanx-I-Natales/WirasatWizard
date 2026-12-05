# WirasatWizard - design notes

Setup and run instructions are in the main [README](../README.md).

## Architecture

- `engine/heirs.py`: heir model, `Case` input and its validation, `PredeceasedChild`, `Facts` (working memory)
- `engine/knowledge_base.py`: rules as data: `BLOCK_RULES`, `FIXED_RULES`, `ASABA_RULES`
- `engine/inference.py`: forward chaining: money deductions, then blocking (to a fixed point),
  fixed shares, residuary tiers, Awl / Radd, MFLO s.4 split, final total check
- `engine/explain.py`: explanation facility (text report and table rows)
- `data/test_cases.csv`: solved textbook-style cases (T01 to T34)

## Residuary order (asaba)

Each tier inherits only if no nearer tier has an active heir:

1. Son (with daughters 2:1)
2. Son's son (with son's daughters 2:1)
3. Father, or paternal grandfather when the father is absent
4. Full brother (with full sisters 2:1), or full sister with daughters
5. Consanguine brother (with consanguine sisters 2:1), or consanguine sister with daughters
6. Full brother's son
7. Consanguine brother's son
8. Full paternal uncle
9. Consanguine paternal uncle
10. Full paternal uncle's son
11. Consanguine paternal uncle's son

## Pakistan law mode (MFLO 1961 s.4)

- Each son or daughter who died before the deceased, and who left living children, is
  counted as alive. Their seat is calculated normally, including blocking, Awl and Radd.
- That seat's share is split among their children, sons taking twice a daughter's share.
- In this mode, grandchildren are entered only as children of a predeceased parent.
  Grandchildren whose parent is alive do not inherit.

Assumption to verify: the 2:1 split among the predeceased parent's children follows the usual
reading of s.4 ("per stirpes"). Confirm this against Pakistani case law.

## Other rulings to verify

- Radd to the spouse when the spouse is the only heir (offered as an option, off by default
  in the engine and on by default in the app)
- The bequest-to-heir rule: the engine never applies it, it only flags it

## Known limitations

- No dhawu al-arham (distant relatives such as daughter's children in pure Hanafi mode,
  maternal uncles, aunts)
- Only one level of grandchildren; no great-grandparents
- No missing person, unborn child, or simultaneous death cases
- Residuaries stop at the paternal uncle's son (no farther male agnates)
- Test cases T01 to T34 were checked by hand; each still needs a page reference from a
  faraid textbook (for example al-Sirajiyyah)
- Rules are a draft and must be verified by a scholar
