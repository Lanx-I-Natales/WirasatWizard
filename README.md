# WirasatWizard

A rule-based expert system that calculates Islamic inheritance (Faraid) shares under the
Hanafi school, with an option to apply Pakistani law (Muslim Family Laws Ordinance 1961, s.4).

You enter the estate and who survived the deceased. The app shows each heir's share as an
exact fraction, a percentage and an amount in rupees, explains why each heir received that
share (with its Quran or fiqh source), and lists every rule that fired.

> Educational tool only. Consult a qualified scholar or court for an actual distribution.

## What is in this repository

| Part | Folder | What it is |
|---|---|---|
| Engine | `engine/` | The expert system: heirs, rules stored as data, forward-chaining inference, explanations |
| API | `api/` | FastAPI service over the engine: `/api/health`, `/api/meta`, `/api/distribute` |
| Web app | `frontend/` | React + Vite interface: calculator, live results, comparison, report, print |
| Streamlit app | `app.py` | The original single-file interface, still working |
| CLI demo | `main.py` | A worked example in the terminal |
| Tests | `tests/`, `frontend/e2e/` | Engine tests (pytest) and browser tests (Playwright) |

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

## Requirements

| Tool | Version |
|---|---|
| Python | 3.13 or newer |
| Node.js | 20.19 or newer, or 22.12 or newer (Vite 8 requirement) |
| npm | comes with Node.js |

## Installation

### 1. Backend (Python)

From the repository root.

Linux, macOS or WSL:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Windows (PowerShell or cmd):

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Frontend (Node.js)

```bash
cd frontend
npm install
```

## Environment configuration

None is needed. The project reads no environment variables and holds no secrets, so there
is no `.env` file to create.

- The API listens on `127.0.0.1:8000` by default (change it with uvicorn's `--host` and `--port`).
- The frontend dev server forwards every `/api` request to `http://127.0.0.1:8000`
  (see `frontend/vite.config.js`), so the browser sees one origin and no CORS setup is needed.
- The browser tests accept two optional variables, `E2E_APP_URL` and `E2E_API_URL`, documented
  in `frontend/e2e/README.md`.

## Running the app

Use two terminals.

**Terminal 1, backend** (repository root, virtual environment active):

```bash
uvicorn api.main:app --reload
```

Check it: http://127.0.0.1:8000/api/health returns `{"status":"ok","version":"1.0.0"}`.
Interactive API docs: http://127.0.0.1:8000/docs

**Terminal 2, frontend:**

```bash
cd frontend
npm run dev
```

Open http://localhost:5173.

Other ways in:

| What | Command |
|---|---|
| Streamlit interface | `streamlit run app.py` |
| Command-line demo | `python main.py` |

## Testing

| Check | Command | Where | Expected |
|---|---|---|---|
| Engine tests | `python -m pytest -q` | repository root | `90 passed` |
| Frontend lint | `npm run lint` | `frontend/` | no warnings printed |
| Frontend build | `npm run build` | `frontend/` | ends with `✓ built in …` |
| Browser tests | `node e2e/run-all.cjs` | `frontend/` | `All suites passed.` (79 checks) |

The browser tests need the API and the dev server running, and Playwright installed once
without adding it to the project:

```bash
cd frontend
npm install --no-save playwright
npx playwright install chromium
node e2e/run-all.cjs
```

Details: `frontend/e2e/README.md`.

## Deployment

The frontend builds to static files; the API is one Python process. Serve the static files
and forward `/api` to the API.

1. Build the frontend:

   ```bash
   cd frontend
   npm run build
   ```

   The site is now in `frontend/dist/`.

2. Run the API on the server (virtual environment active):

   ```bash
   uvicorn api.main:app --host 127.0.0.1 --port 8000 --workers 2
   ```

3. Serve `frontend/dist/` with any web server and proxy `/api/` to the API. For example, nginx:

   ```nginx
   server {
       listen 80;
       root /var/www/wirasatwizard;          # copy of frontend/dist
       location /api/ { proxy_pass http://127.0.0.1:8000; }
       location / { try_files $uri /index.html; }
   }
   ```

To try the production build locally before deploying, run the API, then
`npm run preview` in `frontend/` and open http://localhost:4173 (it forwards `/api` the same way).

The app has no accounts and stores nothing; each calculation is a stateless API call.

## Project structure

```
api/                       FastAPI service (main.py, schemas.py, serializers.py)
engine/heirs.py            heir types, input checks, working memory
engine/knowledge_base.py   the rules, stored as data
engine/inference.py        forward-chaining engine and MFLO s.4 handling
engine/explain.py          report and table output
data/test_cases.csv        solved textbook-style cases used by the tests
tests/test_engine.py       engine tests
docs/README.md             design notes and known limitations
app.py                     Streamlit interface
main.py                    command-line demo
frontend/
  src/api/                 the only module that calls the API
  src/hooks/               case state, live calculation, comparison, page scroll
  src/components/layout/   navigation, hero, calculator workspace, footer
  src/components/sections/ how it works, the engine, glossary
  src/components/inputs/   the case form and its fields
  src/components/results/  summary, family map, share bar, heir cards, timeline, comparison
  src/components/ui/       button, panel, brand mark, rosette ornament, scroll reveal
  src/styles/              design tokens, base, motion, print
  e2e/                     browser tests
```

## Limitations

See [docs/README.md](docs/README.md). The main ones: no distant relatives (dhawu al-arham),
only one level of grandchildren, and no missing person or unborn child cases. The rules
still need to be verified by a scholar or against a faraid textbook.
