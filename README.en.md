# Prompt Polish (dsh-prompt-polish)

[简体中文](README.md) | [English](README.en.md)

![Prompt Polish: the AI Polish button rewrites a draft into a structured prompt and writes it back without sending](https://raw.githubusercontent.com/Moonlit-Pages/dsh-prompt-polish/main/docs/assets/dsh-prompt-polish-en.png)

Adds an **AI Polish** button to the left of the composer tool row in DeepSeek Harness. It offers three styles, optional session context, request details, multi-step undo, and continued polishing. The result is written back to the composer for your review and is **never sent automatically**.

> Current GitHub Release is `0.8.0`; npm latest remains `0.6.0`, because publishing `0.8.0` needs the maintainer to enter a one-time password locally. Supported DSH range: `^0.4.0-rc.1`, validated against `0.4.0-rc.1`. All 79 automated tests and the package preflight pass. Minimum Node.js version: 20.11.

- **AI Polish** sends the current draft to the Host, rewrites it into a clearer, structured, actionable prompt using the model configured for the current session/workspace, then writes it back to the composer. It does not send the draft.
- **Next-step suggestion (0.8.0, local rules + optional model + local personalization)**: after a turn settles, the composer is empty and the window is active for about 2 seconds, one suggestion card may appear above the composer. Model suggestions offer **Try another** once per turn; repeated dismissals trigger a cooldown, low adoption slows the cadence, and a model path with no adoptions pauses its model calls. **Use** fills an editable draft; it never sends.
- **Three styles**: `Structured` (numbered requirements and output shape), `Concise` (shortest unambiguous version), and `Detailed` (scope, constraints, edge cases, acceptance criteria). Your choice is remembered; only the style name is stored, never the draft text.
- **Multi-step undo**: every successful polish records one step (up to 5). Each **Undo** click moves back one step without another model call, and you can return to the original draft.
- **Polish again**: after a successful polish the main button becomes **Polish again**, continuing from the previous result while preserving the undo history.
- **Optional session context**: off by default. Selecting the most recent 3, 5, 10, or 20 turns sends only recent human/assistant messages as reference (system, tool, and project content are excluded). Request details show the number of turns and characters.
- **Request details**: the info button beside the result shows the model, style, input length, context statistics, and actual System Prompt. This stays in browser memory only.
- **Cancel with elapsed time**: while polishing, elapsed seconds are shown and you can cancel at any time. Cancelling restores the previous result.
- **Never overwrites your edits**: if you keep typing while a request is in flight, or edit the draft after polishing, the result is not applied and Undo also refuses to run, with a clear explanation.
- **Preserves meaning and detail**: language, code blocks, inline code, paths, URLs, numbers, and quoted text are to be preserved verbatim. It only adds structure, dimensions, and acceptance criteria without inventing facts.
- **Empty drafts are disabled; drafts over 12,000 characters are disabled before sending** with the limit shown and no request made.
- **Visible failures**: missing model configuration, timeout, empty result, over-length input, model failure, and expired session each produce a matching error strip.
- **Draft text is not recorded**: the button path does not write to disk, log text, or create session events. The text is sent only to the selected provider for that request.
- **English and Chinese**: the interface and plugin metadata are available in both languages.

## Installation

### Install 0.8.0 from the GitHub Release

`0.8.0` is currently distributed through GitHub. Open the [v0.8.0 Release](https://github.com/Moonlit-Pages/dsh-prompt-polish/releases/tag/v0.8.0), download and unpack **Source code (zip)**, then choose the unpacked directory in DSH under **Settings → Plugins → Add plugin** and enable it. From a local checkout, `plugin_manager(action: "install_bundle", target: "/absolute/path/dsh-prompt-polish")` is the equivalent.

Restart DeepSeek Harness; an existing page can load the new client half after a refresh. npm `0.6.0` does not include the 0.7/0.8 refresh and local personalization features.

### Install from npm (recommended)

```sh
dsh plugin --profile web add @moonlitpages/dsh-prompt-polish@0.6.0
```

Restart DeepSeek Harness after installation; on an existing page, a single refresh is enough to load the client half. `npm view @moonlitpages/dsh-prompt-polish version` should return `0.6.0`, and `npm view @moonlitpages/dsh-prompt-polish dist-tags.latest` should point to the current stable version. The npm package is owned and maintained by `moonlitpages` (display name **Moonlit Pages**).

> **Always include the exact version, especially within 24 hours of a release.** pnpm 11 enables `minimumReleaseAge` by default. An unpinned install that names only the package may temporarily fall back to an older version. The Install button under Discover passes the exact version and does not take this unpinned fallback path.
>
> If a version fallback or compatibility error occurs, uninstall the incompatible or older version under **Settings → Plugins**, then use the exact-version command above or install `0.6.0` from Discover. An exact-version install adds the release to the profile's `minimumReleaseAgeExclude`. If the profile explicitly sets `minimumReleaseAgeStrict: true` and reports `ERR_PNPM_NO_MATURE_MATCHING_VERSION`, add this to that profile's `pnpm-workspace.yaml` first:
>
> ```yaml
> minimumReleaseAgeExclude:
>   - '@moonlitpages/dsh-prompt-polish@0.6.0'
> ```
>
> Then retry. Do not grant a DSH version exemption to `0.3.2` as a workaround.

### Install from Discover

1. Open **Settings → Plugins** and enable **Custom plugin index** under **Experimental plugins**.
2. Open **Discover → Add index source** and enter this HTTPS URL:

   ```text
   https://moonlit-pages.github.io/dsh-prompt-polish/index.json
   ```

3. Search for **Prompt polish**. Confirm that the card names the npm package `@moonlitpages/dsh-prompt-polish` at version `0.6.0` or a newer stable version, then install and enable it.
4. Refresh the page. The **AI Polish** button and style selector appear on the left of the composer tool row.

This index is self-hosted by the repository and is not an official DeepSeek index. DSH validates index format and version compatibility; the descriptions in the index are publisher-provided. The repository generates the index from npm-published versions with the official reference generator. The source list is in [`market/plugins.txt`](market/plugins.txt) and the maintainer procedure is in [`docs/PUBLISHING.md`](docs/PUBLISHING.md).

> **An independent npm package:** Starting with `0.3.2`, this project publishes as the new scoped package `@moonlitpages/dsh-prompt-polish`. The older unscoped `dsh-prompt-polish@0.1.0` on public npm is a separate historical release; it is not maintained by Moonlit Pages and is neither the current version nor a dependency of this repository.

### Install from the Plugins panel

Use this route for a local checkout or a version under development:

1. Open **Settings → Plugins → Add plugin**.
2. Choose this directory (the one containing `package.json`).
3. Enable the plugin and refresh the page. The **AI Polish** button and style selector appear on the left of the composer tool row.

### Install the local checkout through CLI / Agent

Install this directory as a bundle:

```text
plugin_manager(action: "install_bundle", target: "/absolute/path/dsh-prompt-polish")
```

It takes effect in new sessions after installation; refresh an existing page once to load the client half.

## Usage

1. Write a draft in the composer. It must be plain text; the button is disabled with a visible reason for an empty draft, a draft containing references, or a draft over 12,000 characters.
2. Choose a style: `Structured` / `Concise` / `Detailed` (default: Structured).
3. Optional: choose the number of context turns (default: no context). When enabled, only recent human/assistant messages are sent; system, tool, and project content are excluded.
4. Click **AI Polish**. Above the composer you will see "Polishing prompt… + seconds" and **Cancel**. When complete, the draft is replaced and is not sent.
5. To roll back, click **Undo** once per step (up to 5 steps). After a success the button becomes **Polish again** so you can keep refining from the current result.
6. Click the info button beside the result to see the request details: model, style, input length, context statistics, and actual System Prompt.
7. If polishing fails, the draft stays unchanged and a dismissible error strip appears above the composer, including on a blank new-session page.
8. Sending or clearing the draft closes the history window. After a manual edit, Undo is disabled to avoid overwriting your changes.

The button is disabled when the draft contains an `@file` reference: replacing the draft would drop the reference chips, so the plugin refuses rather than losing them silently.

## Next-step suggestion (0.8.0)

1. Complete a normal turn. Only after the current session changes from running to idle, with the window active, an empty composer, no references or attachments, and no pending interaction, does it check after about 2 seconds. Opening an old, already-idle session does not trigger it.
2. The Host reads the complete raw event log of the latest committed turn. Local rules first handle a failed final tool result or an unchecked Markdown task (`- [ ] ...`) in the final reply. Running, errored or aborted turns, unsettled background jobs, replies asking for missing information or authorization, task examples inside code fences, and secret-shaped items are suppressed.
3. The optional model path is **off by default**. Set `nextStepModel: true` to send a bounded, redacted evidence pack (recent user/assistant messages, goal state, open todos, tool outcome summaries, edit target paths) to the configured session/workspace provider when local rules find nothing. That call is billed. The model must return strict JSON citing existing evidence ids; unknown ids, invented paths/commands/URLs/numbers, secret-shaped output, invalid JSON, missing evidence, and timeouts are rejected with no card.
4. The card appears above the composer, labels itself as a local rule or model suggestion and shows the evidence kind. While waiting, it neither changes the draft nor sends anything.
5. Clicking **Use** writes the suggestion into the composer for editing before a manual send. **Dismiss** consumes the suggestion for that turn. Typing, sending, or moving to a still-running turn invalidates it.
6. Model suggestions offer **Try another** once per turn; local rules stay deterministic. Two dismissals within ten minutes pause suggestions for ten minutes. With at least ten impressions and under 10% adoption in the seven-day window, suggestions slow to at most one per six hours. With at least eight model impressions and no model adoption, the browser asks for local-only suggestions until those local events age out.
7. Local feedback stores only action names and timestamps, never suggestion text, drafts, or session identifiers. Clearing site storage resets these preferences.
8. Set `nextStep: false` to disable all suggestions.

## Model selection

Polishing prefers the **model selected for the current session**. If there is no session model, it falls back to the profile's `agent-default-model`; if neither exists, it reports that no model is configured for the current workspace. You can pin a dedicated provider/model in the configuration.

## Configuration

Override the `config` of the `id: prompt-polish` entry in the profile's `cordis.patch.yml`. Configuration is replaced as a whole, so include every field you want to keep:

```yaml
- id: prompt-polish
  config:
    maxInputChars: 12000
    maxOutputTokens: 4096
    timeoutMs: 60000
    temperature: 0.3
    provider: ''
    model: ''
    systemPrompt: ''
    contextDefault: false
    contextRounds: 5
    contextRoundsMax: 20
    maxContextChars: 4000
    maxContextMessageChars: 1200
    nextStep: true
    nextStepModel: false
    nextStepTimeoutMs: 8000
    nextStepMaxContextChars: 6000
    nextStepMaxTokens: 260
```

| Field | Default | Meaning |
|---|---|---|
| `maxInputChars` | `12000` | Maximum input characters for one polish. Over-limit drafts are disabled in the UI with an explanation and no model request is made. Range: 64–200000. |
| `maxOutputTokens` | `4096` | Output token limit. Range: 64–32000. |
| `timeoutMs` | `60000` | End-to-end timeout. On expiry the model request is aborted and the route returns 504. Range: 1000–300000. |
| `temperature` | `0.3` | Sampling temperature; lower is more conservative. Range: 0–2. |
| `provider` / `model` | empty | Pin a dedicated polish route. Both fields must be set together; leave both empty to follow the session model. |
| `systemPrompt` | empty | Override the built-in polish prompt. Empty uses the built-in prompt. Maximum: 16,000 characters. A custom prompt disables the near-no-op retry. |
| `contextDefault` | `false` | Whether session context is on by default; it can still be toggled per polish in the UI. |
| `contextRounds` | `5` | Default number of context turns. Range: 1–50, and no more than `contextRoundsMax`. |
| `contextRoundsMax` | `20` | Maximum number of turns selectable in the UI. Range: 1–100. |
| `maxContextChars` | `4000` | Total character budget for injected context; the oldest messages are dropped first. Range: 500–20000. |
| `maxContextMessageChars` | `1200` | Character budget per context message. Longer messages keep their beginning and end with a truncation marker. Range: 100–10000. |
| `nextStep` | `true` | Whether to run local rules after a settled turn and show the suggestion card above the composer. Set to `false` to disable. No model call is made. |
| `nextStepModel` | `false` | When local rules find no evidence, whether to call the model selected for the session/workspace. Enabling it sends a redacted, bounded evidence pack to the provider and incurs model charges. |
| `nextStepTimeoutMs` | `8000` | End-to-end timeout for a model suggestion. On expiry no card is shown; local rules are unaffected. Range: 1000–60000. |
| `nextStepMaxContextChars` | `6000` | Total character budget for the evidence pack. Lower-priority evidence is dropped first. Range: 500–20000. |
| `nextStepMaxTokens` | `260` | Output token limit for a model suggestion. Range: 64–2048. |

## Agent tool

The same operation is also registered as the Agent tool `polish_prompt` with `prompt` and optional `style`, `include_context`, and `context_rounds` parameters. It shares the Host logic with the button and returns the polished plain text. This is useful for requests such as "help me improve this prompt". Note that tool calls enter the session record; use only the button when you need the strict no-storage path.

## Request path

```text
Browser button
  → POST api/dsh-prompt-polish/optimize   (document-relative path, with browser session)
  → route admission: connection.requestRejection (Host/Origin + sign-in session)
  → resolve model: config override → session model → profile default
  → llm.prepareCall → llm.stream → assemble text
  → returns { text, provider, model, meta } (meta contains actual System Prompt, style, context stats, retry count)
```

`GET api/dsh-prompt-polish/health` is available for self-checking (version, limits, pinned route, available styles, and context limits). On startup the client reads the limits to disable over-length drafts early and populate the context-turn choices. `GET api/dsh-prompt-polish/next-step?sessionId=...` uses the same browser-session admission and returns a local deterministic suggestion. It reads the complete raw log through `sessionQuery.readSession()` and never returns raw tool output or the full prompt.

### Privacy

The button path does not write logs, persist text, or create session events. Draft text is sent only as the `POST /optimize` request body to the currently selected provider. When context is enabled, recent human/assistant messages are sent with the same request (no system, tool, or project content) and are not persisted. Style and context-turn choices are stored in browser localStorage only as `structured|concise|detailed` and numbers, with no draft text. Local next-step rules run entirely on the machine without a model, network request, or additional copy of the text. With `nextStepModel` enabled, the Host sends a redacted, bounded evidence summary to the selected provider, never hidden reasoning, raw tool output, full files, or secret-shaped values, and does not persist the suggestion text. The response contains only the suggestion text, source, confidence, evidence ids/kind, and event sequence. The 0.7/0.8 local feedback stores only action names such as `shown`, `accepted`, `dismissed`, and `refresh` plus timestamps in browser localStorage, never the text.

## Limitations

- Requires the Host `llm` service and provider credentials. Without an available model the button reports an error instead of failing silently.
- Each polish is normally a real model call. A first result that is nearly a no-op triggers one retry. Usage is billed by the selected provider; results are not cached.
- Non-streaming: the full result is written at once. Long prompts may take seconds to tens of seconds, with "Polishing prompt…" displayed above the composer.
- Drafts containing `@file` references are not handled; the button is disabled for them.
- All three styles share the same preservation rules. `Concise` still removes ambiguity and is not guaranteed to be word-for-word identical to the original.
- Undo keeps up to the most recent 5 steps; older history is discarded.
- Context reads only the current session's user/assistant surface. It does not read project files, tool results, or the system prompt.
- Local next-step rules cover only two explicit evidence classes: a failed final tool result and an unchecked task in the final reply. The model path is off by default; when enabled it still requires sufficient context and rejects outputs that do not cite existing evidence. It performs no model retries and does not infer preferences absent from the evidence.
- Visual verification depends on the real page. The tests cover Host core behavior, HTTP routes, client actions, and slot registration; they do not replace visual inspection in a browser.

## Development and testing

```sh
npm test          # optimizer / routes / context / client / next-step / next-step-model / config (79 tests)
npm run preflight # manifest, bundle, locale, icon, and theme-token checks
```

Layout:

- `lib/optimizer.js` — prompt construction, model call, stream assembly, output cleanup
- `lib/routes.js` — HTTP routes, admission, boundaries, and error mapping
- `lib/tool.js` — the `polish_prompt` tool
- `lib/index.js` — assembly and model-route resolution
- `lib/context.js` — session surface reading, filtering, and head/tail truncation
- `lib/next-step.js` — complete raw-log reading and deterministic suggestion rules
- `lib/next-step-model.js` — evidence pack, model call, JSON/evidence validation, and fallback
- `lib/client.js` — browser bundle (buttons, next-step card, undo, details, error strip)
- `test/` — Node tests; `scripts/preflight.mjs` — distribution preflight

## License

MIT © 2026 Moonlit Pages
