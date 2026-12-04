## Game presentation restoration — 4 November 2026

The home route uses Nanoville-owned presentation slots around the current harness. New browser coverage verifies that setup lists only problem agents (24) with no category filter, adversary toggles or problem statement, that turns per agent is a dropdown, that a session's scene sprites are all distinct (unit tests cover distinct avatars for every default team and any team of up to 15), that hidden picker models are not offered in the shadcn Model dropdown, location selection in setup without a scene preview, character search, or zoom controls, carryover into a new session, per-session reload persistence, character inspector opening/Escape, and scrolling the camera to the fiftieth character across furnished room zones. Screenshots are captured for setup, classroom, and meeting-room review. Search and zoom remain available in live sessions. Check sprite-to-chair proportions at wide desktop and narrow viewport sizes and after changing scene zoom; sprites must scale with their own room, including in large casts. Existing v2 and legacy suites remain required. The original local pixel sprites are now restored. Browser coverage verifies that all fifty scene images load from local `/agents/` artwork and that setup, scene, and profile use the same image for an identity. Transient contribution effects remain planned.

Laptop layout coverage checks that Start session stays in view at 1024 × 600 with the final judge enabled or disabled. It checks that the first room, zoom, the participants strip above the board (without filters or a name search box), message board and shared canvas are visible at 1024 × 600 and 1280 × 640 without horizontal page overflow.

# nanoville test plan

## Independent harness release on 2 November 2026

`npm run check` passed lint, types, 27 unit/component/client tests, production build, and 17 browser journeys. The default page is the generated v2 harness workspace in Nanoville mode. New journeys verify Luna, automatic editable per-problem rosters, real tool execution, concise flat @mentions, source-evidence inspection, summaries, accounting, deterministic verification/final grading, export/reload, all fifty sprite/portrait identities, the fifty-participant scene and synchronized roster, zoom, reduced motion, and narrow-screen overflow containment.

Backend regressions include a fifty-worker restart stress case, durable independent counters, frozen read-only evaluation, author-only summary access, idempotence, lock fencing, shutdown recovery, and all five checkers. Live Luna/DeepSeek reports and the observed local Qwen 0.8B limitation are recorded in Chorus's release notes.

Historical component cases and browser journeys remain under explicit test-only archive switches. Production `/archive` is read-only; old energy/confidence, five-person scenes, checkpoints, and isolated journals below are archive regressions, not the current product. Shared client/UI/schema copies must be regenerated from Chorus. Run browser suites sequentially using ports 3100/43190/11435 and isolated data.

## PR validation follow-up — 2 November 2026

Full `npm run check` passed again: lint, type checks, all 27 unit/component/client tests, production build, and all 17 browser journeys. The source-evidence selector now follows the evaluation panel's accessible label. The real tool-loop journey explicitly loads conversation records before switching to reasoning summaries and calls, covering the stale-record crash. The generated shared record loader scopes results to the session, record kind, and agent; absent optional values render safely.

## Historical compatibility cases

nanoville becomes a Chorus frontend. Backend behavior is verified in Chorus; retain real component and browser regression coverage here.

- Setup retains scenario, persona, location, model, length and judge selections.
- Catalog and model choices come from Chorus; artwork remains local.
- Creating a session sends configuration once; subsequent requests use its ID and authoritative revision.
- Display committed discussion, skipped notices, unchanged canvas, token/latency metadata, judge checkpoints and final judgement.
- Pause/Resume/Stop and Back call backend commands; no browser speaker rotation, generation retry, judge timing or canvas mutation remains.
- Journals appear only in observer panels and never leak into public requests/events.
- Committed energy/confidence updates animate above affected sprites, dismiss after 2.8 seconds, and update an already-open profile. Meters and change reasons survive reload without replaying effects. Reject out-of-range state and unknown personality settings at the client boundary. Backend tests cover personality rules, directed feedback, cancellation and atomic persistence.
- Reload/reconnect restores the selected durable session without creating another run; stale responses cannot overwrite a newer session.
- Backend unavailability, malformed responses, context overflow and revision conflicts produce readable recovery states.
- Same-origin API proxy forwards cancellation, SSE and errors without model logic.

Run lint, typecheck, component/unit tests, production build and Playwright smoke tests (`npm run check`). Browser tests start fake Ollama, a real Chorus service with an isolated temporary SQLite database, and this application on test-only ports. Cover completion, checkpoint/final review, pause/resume, early stop, Back cancellation, invalid canvas recovery, skipped speech, restart/reconnect and journal isolation. Tests must not depend on installed Ollama models.

## Latest local verification — 22 October 2026

npm run check passed: lint, TypeScript, 6 component/client tests, production build, and 8 browser integration tests against real Chorus with fake Ollama.


## Live built-in browser verification — 22 October 2026

Started the production application on http://localhost:43188 with real Chorus and Ollama, after testing chorus-web.

- Launch an AI reply helper, qwen3.5:2b-mlx, five turns, judge disabled: session `08e7992c-2433-4cc2-a827-0ceabfd2233b`. Verified pause/reload/resume, five-turn completion, token/latency display, and a nonempty saved Riley Chen inner-voice entry in its separate observer panel. The public conversation remained separate. No canvas edit was accepted, leaving an empty final document; this does not pass document-quality acceptance.
- Learn from a service outage, gemma4:e2b-mlx, five turns, judge enabled: session `2940064a-68f8-471d-ae5b-2408e6cc444f`. Saved five contributions and a shared incident-review canvas. Final review failed validation and showed a recoverable paused state. Reload restored the same five-turn session, canvas, and paused review. Judge completion did not pass real-model acceptance.

The full automated check passed again: six component/client tests and eight browser tests, plus lint, types, and production build. Automated browser tests use fake Ollama and do not cover model reliability.

Screenshots are saved under `output/browser-tests/`, including `reply-helper-result.jpg`, `outage-review-paused.jpg`, and `outage-document-status.jpg`.

## Judge model compatibility — 23 October 2026

All catalog models can use the judge, including MLX runners that do not enforce structured output. Chorus retains the selected model, validates individual short answers when necessary, and assembles the same committed review contract. Existing sessions remain readable and exportable; start a new discussion after the engine update.

- Full frontend verification passed: lint, type checks, production build, seven component/client tests, and eight browser journeys. The 20-turn MLX journey completed three checkpoints and one final judgement through real Chorus with fake Ollama.
- Live checkpoint and final reviews passed with all five installed catalog models: Qwen 3 4B, Qwen 3.5 MLX 0.8B/2B/4B, and Gemma 4 E2B MLX. Each MLX model also passed an empty-canvas final review. Gemma 4 E4B MLX was not installed and was not tested live.
- An isolated copy of the five-slot pricing discussion resumed through a real Qwen 0.8B MLX checkpoint, then committed an early-stop final review incorporating the published checkpoint feedback. Its participant slots and canvas remained unchanged; the original user session was preserved.
- The Chorus backend suite passed 97 tests covering compatibility, evidence validation, retries, cancellation, context budgets, token accounting, and recovery without repeated participant turns. No partial review is published if generation fails or is cancelled.


## Private adversaries — 30 October 2026

- Setup supports separate adversary checkboxes for selected participants, including multiple/all selections. Deselecting a participant removes their assignment; changing scenarios prunes assignments outside the new team. Creation forwards IDs only, without browser-authored prompts or public-history changes.
- Restored assignments appear in an observer-only session summary and agent profiles; they cannot be edited during a session. Reload, pause/resume, and backend restart preserve the assignment. Original persona displays and stat rules remain the baseline.
- Full `npm run check` passed: lint, types, 13 unit/component/client tests, production build, and 10 browser journeys. The adversary journey includes two selected agents, reload/resume, an MLX checkpoint and final review, and verification that every fake-model call receives only the intended agent's assignment. Existing cancellation, skip, evidence, journal-isolation, and stat journeys remain green.
- Inspected desktop/mobile setup and observer-profile screenshots under `test-results/`. Corrected clipped mobile checkbox rows and verified unselected rows show disabled controls.
- The idle local app and backend were refreshed with existing sessions preserved. Start a new session to use the new engine. Model compliance and secrecy through generated behavior remain probabilistic; assignment metadata is excluded from peer/judge inputs.


## Model providers — 30 October 2026

- `npm run check` passed: lint, type checking, 16 unit/component tests, production build, and all 10 browser journeys.
- The model selector has exactly two Local MLX choices (Qwen 3.5 0.8B and 4B) plus GPT-6-Luna under OpenAI APIs. Qwen 4B is the default.
- Component tests cover selecting/submitting OpenAI, missing-key availability, and restoring a retired model without losing the document. Browser journeys cover the retained MLX IDs, checkpoints, final judging, cancellation, reload, and private-assignment isolation.
- OpenAI transport and generation-path tests live in Chorus. A live OpenAI request remains unverified because CHORUS_API_KEY is not configured locally.


## OpenRouter integration — 30 October 2026

- `npm run check` passed: lint, type checking, 20 component/client tests, production build, and 14 browser journeys.
- The selector has three provider groups and six models. Qwen 3.5 4B MLX remains the default; the OpenRouter group contains exactly DeepSeek V4.1 Flash 1017, MiniMax M3.1 Flash, and GLM 5.3 Flash.
- Component and browser tests verify selecting/submitting each exact OpenRouter model ID and disabling only those three choices when OPENROUTER_API_KEY is missing. Browser tests explicitly blank both cloud credentials to avoid live requests.
- Backend live checks and model reasoning requirements are recorded in Chorus's TEST_PLAN.md.


## Response usage display — 1 November 2026

- Full check passed: lint, types, 25 unit/component/client tests, production build and 14 browser journeys.
- Shared Chorus usage display covers reply counts versus turn totals, positive/zero/unavailable cache reads, context cap versus model maximum, estimates, partial totals and old snapshots. Browser coverage verifies metrics arrive through real Chorus snapshots alongside discussion, reviews, reload and private-journal isolation.
- New backend metrics require the upgraded Chorus service; older replies show unavailable values. Caching controls remain in Chorus.
