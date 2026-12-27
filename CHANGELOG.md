# Changelog

## 0.8.0 — 2026-12-28

### 0.7 interaction and trust

- Added **Try another** for model suggestions, limited to one refresh per turn. The refresh calls the model again with a prompt to avoid the obvious continuation; heuristic suggestions stay deterministic. A failed or duplicate refresh restores the card without another attempt.
- Dismissing two suggestions within ten minutes now pauses new suggestions for ten minutes. Dismissals and adoptions are stored only as timestamped action counters, never as text, drafts, or session ids.
- Added a local feedback channel for shown, accepted, dismissed, refresh, model-shown, and model-accepted events. It is capped at 300 sanitized events in a rolling seven-day window.

### 0.8 local personalization

- When at least ten suggestions were shown in the seven-day window with under 10% adoption, suggestions slow to at most one every six hours.
- When at least eight model suggestions were shown with no model adoption, the browser requests local-only suggestions for up to seven days (`model=0`), so no further model calls are made until the local window ages out.
- Both adaptations are client-local and reset naturally when the seven-day events age out. Clearing site storage also resets them.
- Updated the host route to forward `refresh=1` and `model=0`, with local rules still taking priority and all 0.6 evidence validation unchanged.
- Added feedback-policy, refresh-flag, and refreshed-prompt tests. The suite now has 79 tests. Verified in the live DSH desktop app that a model card exposes Try another, the refresh returns another candidate, and the refreshed card no longer offers the button.
- Published as GitHub Release `v0.8.0`. npm `0.8.0` still requires an interactive OTP from the maintainer; npm latest remains `0.6.0` until that publish completes.

## 0.6.0 — 2026-12-28

- Added the opt-in `nextStepModel` path. Deterministic rules still win; only a completed, non-questioning turn with no local evidence and enough substantive context calls the configured session/default model.
- Added `lib/next-step-model.js`: a bounded, redacted evidence pack built from `sessionQuery.readSession()`, recent user/assistant messages, goal state, open todos, tool outcomes, and edit target paths. Raw tool output, hidden reasoning, file contents, and secret-shaped values are not included.
- The model must return strict JSON with one suggestion, cited evidence ids, and confidence. Unknown ids, unsupported backticked paths/commands/URLs/numbers, secret-shaped output, invalid JSON, missing evidence, and oversized suggestions are rejected with no card.
- Added `nextStepModel` (default `false`), `nextStepTimeoutMs` (8000), `nextStepMaxContextChars` (6000), and `nextStepMaxTokens` (260). A missing route, provider failure, timeout, or insufficient context leaves local-only behavior intact.
- Added 6 model-path/config tests. The suite now has 77 tests.
- Verified in the live DSH desktop app: an ordinary status summary produced a grounded model card, and **Use** filled the editable composer without adding a turn. Published as `@moonlitpages/dsh-prompt-polish@0.6.0` on npm (`latest`) and as GitHub Release `v0.6.0`.

## 0.5.0 — 2026-12-28

- Added the opt-out local `nextStep` card. After an observed turn changes from running to idle, the composer stays empty and the window stays active for 2 seconds, the Host may offer one suggestion derived from a failed final tool result or an unchecked Markdown task in the final reply. No model is called and nothing is sent automatically. Clicking **Use** fills the editable Host draft without sending it.
- Added `GET api/dsh-prompt-polish/next-step`, gated by the same browser-session check as the polish route. It reads the latest committed turn, rejects running/aborted turns, pending background jobs, replies that ask the user for input, and secret-shaped checklist items.
- Existing draft protection is reused for accepting a suggestion: the current editor revision must equal the revision captured when the suggestion arrived, and the live draft must still be empty.
- Fixed the Host evidence reader to use `sessionQuery.readSession()` (full raw log), because `listEvents()` returns metadata without event payloads. Verified end-to-end in the running DSH desktop app: the card appeared after a turn ended, stayed unsent, and Use filled the composer without adding a turn.
- Added next-step/config tests and updated the client registration test; the suite now has 71 tests. Published to GitHub as a source release; the npm publication was initially skipped and later superseded by 0.6.0.

## 0.4.0 — 2026-12-27

- Verified against DeepSeek Harness `0.4.0-rc.1` and widened `engines.dsh` to `^0.4.0-rc.1` (the 0.4 line).
- Replaced the removed `--dsw-alias-interactive-bg-hover` theme token with the supported `--dsw-alias-bg-layer-2` token and refreshed the theme-token whitelist from the DSH 0.4 runtime.
- Verified the Host and Client surfaces the plugin uses are unchanged in 0.4: `webServer.register`, `connection` admission defaults, `sessionQuery.readSurface`, `llm.prepareCall`, `agents.get().model.current()`, `agentDefaultModel.currentSelection()`, `tools.register`, `inputActions`, and the `conversation.input.left` / `conversation.input.dock` slots.

## 0.3.2 — 2026-12-17

- Split the README into complete Chinese and English editions, with matching product overview images.
- Published the independent scoped package `@moonlitpages/dsh-prompt-polish` on npm as the current `latest` release and moved index generation to that npm source.
- Included `README.en.md` and the index source list in the package archive.

## 0.3.1 — 2026-12-17

- Added package authorship, source repository, homepage and issue links for DSH plugin-index metadata.
- Set the DSH compatibility range to the tested `^0.3.0-rc.3` runtime line.
- Documented installation through the repository's self-published Git plugin index and removed ambiguity around the stale unscoped npm release.
- Added the machine-readable index, its source list, and the maintainer publishing procedure under `docs/` and `market/`.

## 0.3.0 — 2026-11-28

- P0: added a slot-level React error boundary so a component crash cannot blank the composer.
- P0: loading strip now shows elapsed seconds and a **Cancel** action; cancelling restores the previous successful step.
- P0: `/optimize` returns `meta` (style, actual System Prompt, model, input length, retry count, context stats) and the ⓘ button opens a read-only request-details card.
- P0: every successful polish is recorded (up to 5 steps); **Undo** walks back one step and the main button becomes **Polish again** for iteration.
- P1-1: opt-in recent-session context (off by default) read through `ctx.sessionQuery.readSurface()`, filtered to human/assistant messages with head/tail truncation and total/per-message budgets. The UI exposes 0/3/5/10/20 rounds.
- Added `lib/context.js`, context config fields, `include_context`/`context_rounds` tool parameters, and 16 new tests (56 total).

## 0.2.0 — 2026-11-25

- Moved the entry to the left of the composer tool row and renamed it to **AI polish**.
- Added `structured` / `concise` / `detailed` styles, selectable in the composer and remembered in localStorage (style id only, never prompt text).
- Default input limit is now 12000 characters; the client reads the live limit from `/health` and disables the button with a localized reason before sending.
- Documented code-block/inline-code preservation and the no-logging posture of the button path.
- Added style instructions and regression tests (40 total).

## 0.1.1 — 2026-11-25

- Stronger rewrite policy: a vague one-line goal expands into a structured prompt with analysis dimensions, output shape, and acceptance criteria; a concrete request that already names files, constraints, and deliverables stays close to the original.
- Near-no-op guard: a reply that only adds 「请」/「麻烦」/「please」 is retried once with an explicit correction, then reported as `no-improvement` instead of replacing the draft with an identical prompt.
- Custom `systemPrompt` overrides keep full control and skip the automatic retry.

## 0.1.0 — 2026-11-25

- First release.
- Composer tool-row buttons: **Polish** (session model, configurable override) and **Undo** (restores the exact pre-polish draft).
- Explicit refusal instead of overwriting a changed draft.
- Dismissible error strip under the composer.
- `polish_prompt` agent tool sharing the same Host operation.
- `GET /api/dsh-prompt-polish/health` self-check route.
- zh / en UI dictionaries and display metadata.
