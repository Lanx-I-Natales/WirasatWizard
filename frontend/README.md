# WirasatWizard frontend

React + Vite interface for the WirasatWizard API.

Run the API first (repository root, venv active):

    uvicorn api.main:app --reload

Then, in this folder:

    npm install
    npm run dev

Open http://localhost:5173. Requests to `/api` are forwarded to http://127.0.0.1:8000 (see `vite.config.js`).

Checks: `npm run lint`, `npm run build`, and the browser tests in [`e2e/`](e2e/README.md).

## Design

One page in bands that alternate ink and paper: hero (ink), how it works, calculator,
the engine (ink), glossary, footer (ink).

- **Palette.** Deep ink green as the stage, brass for fine ornament and calls to action,
  warm paper for reading. All values live in `src/styles/tokens.css`; components use the
  variables only. Text pairs meet WCAG AA contrast.
- **Type.** Newsreader (serif, with its true italic) for headings and fractions, Inter for
  the interface. Both are self-hosted.
- **Ornament.** The eight-point star from the brand mark, drawn as thin lines
  (`components/ui/Rosette.jsx`) and as small background lattices.
- **Real data only.** The hero ring, its caption and the page's counts come from
  `/api/distribute` and `/api/meta`. Nothing on the page is invented.
- **Motion** (`src/styles/motion.css`). Sections rise in as they scroll into view
  (`components/ui/Reveal.jsx`, one shared IntersectionObserver), results cards enter with a
  short stagger, bars grow, the spouse switch slides, groups open smoothly. The hero backdrop
  has CSS scroll-driven parallax where the browser supports it. Everything is turned off for
  `prefers-reduced-motion`, and nothing is hidden when printing.
- **Family map** (`components/results/FamilyMap.jsx`). The deceased in the middle, parents
  above, children below, spouse and siblings at the sides. Each relative shows the engine's
  share or "Excluded"; selecting one scrolls to its explanation card.


## Using the results

- **Save to compare** keeps the current result. Change any input and a table shows each heir's share before and after, with the difference in rupees.
- **Compare with the other rules** calculates the same family under the other rule set (Pakistan law or pure Hanafi fiqh) and shows it next to the current one. The engine refuses this when the case uses children who died first, because only Pakistan law handles them; the message says so.
- **Download report** saves a plain-text report: the case details, the engine's own report and the scholar notice.
- **Print** prints only the result, with the case details on top. Elements opt in or out of print with `data-print="hide" | "only" | "stack" | "full"` (see `src/styles/print.css`).
