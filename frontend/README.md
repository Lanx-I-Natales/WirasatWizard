# WirasatWizard frontend

React + Vite interface for the WirasatWizard API.

Run the API first (repository root, venv active):

    uvicorn api.main:app --reload

Then, in this folder:

    npm install
    npm run dev

Open http://localhost:5173. Requests to `/api` are forwarded to http://127.0.0.1:8000 (see `vite.config.js`).

Checks: `npm run lint` and `npm run build`.

## Using the results

- **Save to compare** keeps the current result. Change any input and a table shows each heir's share before and after, with the difference in rupees.
- **Compare with the other rules** calculates the same family under the other rule set (Pakistan law or pure Hanafi fiqh) and shows it next to the current one. The engine refuses this when the case uses children who died first, because only Pakistan law handles them; the message says so.
- **Download report** saves a plain-text report: the case details, the engine's own report and the scholar notice.
- **Print** prints only the result, with the case details on top. Elements opt in or out of print with `data-print="hide" | "only" | "stack" | "full"` (see `src/styles/print.css`).
