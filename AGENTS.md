# Nanoville

Nanoville is a local Next.js/React application for Chorus's independent-agent harness. Chorus owns model execution, prompts, tools, validation, scheduling, persistence, cancellation, and authoritative accounting. The browser renders committed backend state and sends user controls.

## Development

Use Node 24 and npm. `npm run check` runs lint, generated route/type checks, unit/component/client tests, production build, and Playwright browser tests. Install Chromium once with `npx playwright install chromium`. Use targeted tests during development and the full check before delivery. Browser suites reserve 3100/43190/11435; run sequentially with chorus-web. Tests use real Chorus, fake providers, and isolated SQLite databases. Report unavailable checks.

Read relevant installed Next.js guides in `node_modules/next/dist/docs/` before framework changes. Keep strict TypeScript, double quotes, semicolons, and CSS Modules. No frontend model execution, speaker selection, canvas patching, simulated agent stats, or authoritative usage calculation.

## Ownership

- `src/app/page.tsx` opens the Nanoville-owned game presentation in `src/components/game/`. Typed presentation slots in the shared harness retain session lifecycle, commands, records, and inspectors.
- `src/api/chorus/harness-workspace.tsx`, its CSS, client, contracts, and usage files are generated from `../chorus/sdk/`. Modify the canonical source and run `scripts/export_contracts.py`; never hand-edit copies.
- `src/app/api/chorus/[...path]/route.ts` is a thin same-origin v2/legacy-read proxy, configured only with server-side `CHORUS_API_URL`.
- `src/components/game/` owns the page layout: a two-column setup (run card with a start box pinned on short screens, then a location card; the team picker beside them), and a live session with a session bar (status, turn progress, cost, controls), a participants strip (no filters), then the scene beside a board/canvas sidebar of matching height, then results and usage. The generated harness markup is styled structurally from `game.module.css`. Use shadcn components from `src/components/ui/` for Nanoville-owned controls; harness dropdowns use `src/components/game/harness-select.tsx` through `HarnessSelectContext`. Tailwind's `muted`/`accent` colours read `--ui-muted`/`--ui-accent` because the harness CSS owns `--muted`/`--accent`, and `[data-slot]` elements revert the harness's unlayered element styles. The setup picker passes `catalogAgents: "problems"`, listing only agents some problem uses, and `setupControls` hides the category filter, adversary toggles and problem statement, offers turns as 5/10/20/50/100, and caps teams at 15. `avatar-roster.ts` gives every agent in a team a distinct design (role art first, then the first free design; sorted IDs make setup and session agree), so teams are capped at the fifteen designs. It also owns compact setup location selection (without a scene preview), live-session furnished five-person room zones, camera zoom/scroll, no character name chips or search (the camera scrolls to later rooms), and same-browser location preferences. The scene supports 2–50 personas using the original local pixel artwork. `src/components/game/agent-art.ts` maps all fifty stable IDs to the fifteen original designs by role; scene sprites and all portrait surfaces share this mapping. The optional SDK portrait renderer keeps chorus-web on its existing backend artwork. Motion reflects committed worker state and valid canvas-lock ownership. Extended environments remain planned.
- Existing studio components and v1 schemas remain for historical decoding/regression compatibility. `/archive` is read-only in production. Explicit test switches exercise old behavior without making it the default product.

## Behavioral invariants

Use the benchmark catalog's default model. Each problem auto-selects its five relevant agents; the observer may edit the roster before starting. Rerenders/catalog refreshes cannot overwrite edits. A problem switch initializes its own roster. Turn caps are per agent; show current turn, cap, and completed cycles.

The board stays flat. Each post is one or two sentences, <=60 words/400 characters; reactions use selected @FirstName mentions and share the three-post-per-turn allowance. Energy/confidence and floating stat effects are absent from new sessions.

Only Chorus grants canvas lockfile leases and commits validated edits/changelog entries. Published posts and edits survive later cycle failure. Pause, Stop, and restart invalidate late publication while preserving committed work and budgets. Reload/reconnection must not duplicate records, roll back revisions, or replay old transient activity.

New structured reasoning summaries are visible to their author, observer, and final judge, but not peers. Historical journals retain observer-only isolation. Provider-private reasoning is excluded. Hidden adversary assignment metadata must never enter judge/peer prompts. Never log content or credentials.

The judge runs only at the end against a frozen result with read-only tools. Correctness is deterministic; qualitative conversation/agent grades require source references. Usage aggregates come from the unique backend call ledger and distinguish unknown, zero, reported, and estimated values. Retain complete history; context overflow pauses rather than truncating silently.

Update README.md, TEST_PLAN.md, and ownership guidance when behavior or verification changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
