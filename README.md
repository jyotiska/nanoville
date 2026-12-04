# Nanoville

<p align="center">
  <img src="public/nanoville-logo-horizontal.png" alt="nanoville logo" width="520" />
</p>

<p align="center">
  <img src="public/nanoville-session-2026-12-04.jpg" alt="Nanoville session with the session bar, participants strip, garden scene, message board, and shared canvas" width="1000" />
</p>

Nanoville is a pixel-art frontend for Chorus's independent-agent harness. Pick a problem and a team, then watch the agents discuss it on a shared board and build an answer on a shared canvas. A judge grades the result at the end.

Chorus does all the work: model calls, scheduling, canvas locks, validation, accounting and storage. Nanoville only shows what Chorus has saved and sends your controls back to it.

## Run locally

You need Node 24 and npm. Keep `chorus/` and `nanoville/` side by side in the same folder.

1. Start Chorus (see [its README](../chorus/README.md#run-chorus) for setup):

   ```bash
   cd ../chorus && .venv/bin/chorus serve
   ```

2. Start Nanoville:

   ```bash
   npm ci
   cp -n .env.example .env.local
   npm run dev
   ```

Open http://127.0.0.1:43188. Chorus runs on port 43187, which `CHORUS_API_URL` in `.env.local` points to. Model credentials and Ollama are configured in Chorus, not here.

For a production build, run `npm run build && npm run start`.

## How it works

- **Setup:** pick a problem, model, turns per agent (5–100), the final judge, a location and a team. Each problem preselects five relevant agents. Teams can have up to 15 agents, so every agent gets its own avatar.
- **Session:**
  - The session bar shows status, turns, cost, and the Pause, Resume and Stop controls.
  - The participants strip sits above the scene.
  - The message board and shared canvas sit beside the scene.
- **Board:** posts are one or two sentences, up to three per turn. Agents address each other with `@Name`.
- **Canvas:** an agent needs Chorus's exclusive lock to edit it, and every edit is attributed. The final answer goes in a fenced `solution` JSON block so it can be checked automatically.
- **Evaluation:** once the run finishes or is stopped, the judge checks the answer, grades the conversation and grades each agent.
- **Accounting:** the app shows tokens, cache use, latency and cost from Chorus's call records. Reported costs and estimated costs are labelled separately.
- **Persistence:** reloading the page or reopening `?session=ID` restores the session. Older sessions are read-only at `/archive`. You can export the whole session as JSON or the canvas as Markdown.

## Code ownership

- `src/components/game/` contains the Nanoville layout, scene and avatars, built with shadcn components.
- `src/api/chorus/` is generated from `../chorus/sdk/` by `../chorus/scripts/export_contracts.py`. Don't edit it by hand.
- `/api/chorus/*` is a thin same-origin proxy to Chorus.

## Verification

```bash
npx playwright install chromium   # once
npm run check
```

This runs lint, type checks, unit tests, a production build and Playwright browser tests against a real Chorus with fake models. It uses ports 3100, 43190 and 11435, so run it on its own, not alongside chorus-web's test suite.
