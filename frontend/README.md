# WirasatWizard frontend

React + Vite interface for the WirasatWizard API.

Run the API first (repository root, venv active):

    uvicorn api.main:app --reload

Then, in this folder:

    npm install
    npm run dev

Open http://localhost:5173. Requests to `/api` are forwarded to http://127.0.0.1:8000 (see `vite.config.js`).

Checks: `npm run lint` and `npm run build`.
