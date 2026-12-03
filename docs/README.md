# WirasatWizard - backend (Hanafi faraid expert system)

Run demo:      python main.py
Run frontend:  streamlit run app.py
Run tests:  python -m pytest -q

Architecture
- engine/heirs.py           heir model, Case input, Facts (working memory)
- engine/knowledge_base.py  rules as data: BLOCK_RULES, FIXED_RULES, ASABA_RULES
- engine/inference.py       forward chaining: blocking -> fixed -> residuary -> Awl/Radd
- engine/explain.py         explanation facility (text + table rows)
- data/test_cases.csv       21 solved textbook-style cases (verify against a faraid text)

Known limitations (state these in the report)
- No uncles/cousins (extended asaba), dhawu al-arham, missing person, unborn child.
- Only one level of grandchildren; no great-grandparents.
- Pakistan's MFLO 1961 s.4 (orphaned grandchildren) not yet implemented.
- Rules are a draft: must be verified by a scholar / faraid textbook.
