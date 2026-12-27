# Prompt polish

Adds an **AI polish** button on the left of the composer tool row, a three-way style selector, an optional recent-session context window, request details, and multi-step undo.

- **AI polish** sends the current draft to the Host, rewrites it with the model selected for the session, and writes the result back without sending.
- Styles: structured (numbered requirements and output shape), concise (shortest unambiguous version), and detailed (scope, constraints, edge cases, acceptance criteria). The choice is remembered; only the style id is stored.
- **Undo** steps back one successful polish at a time (up to five), without another model call. The same button becomes **Polish again** after a success, so you can keep refining the current result.
- **Cancel** is available while a request runs, with the elapsed time shown.
- **Details** (ⓘ) show the model, style, input length, context statistics, and the actual System Prompt sent for that request; this stays in browser memory.
- **No silent overwrite**: if you keep typing while the request is in flight, or edit the draft afterwards, the result is not applied and undo refuses to run. Both cases surface an explicit notice.
- **Next-step suggestion (0.8.0)**: after a settled turn, the composer stays empty and the window is active for about 2 seconds, one card may offer a prompt. Local rules handle a failed final tool result and an unchecked `- [ ]` task; the optional, default-off `nextStepModel` can add a grounded suggestion for ordinary conversations. Model suggestions can be refreshed once per turn. Local timestamp-only feedback adds dismissal cooldown, low-adoption slowdown, and a pause on model calls when model suggestions are never adopted. **Use** fills the editable draft; it never sends.

## Install

`0.8.0` is available from the [GitHub Release](https://github.com/Moonlit-Pages/dsh-prompt-polish/releases/tag/v0.8.0). npm latest remains `0.6.0`; `0.8.0` requires an interactive npm OTP before it can be published. The current npm version is:

```sh
dsh plugin --profile web add @moonlitpages/dsh-prompt-polish@0.6.0
```

Or open **Settings → Plugins**, enable **Custom plugin index** under experimental plugins, then open **Discover → Add index source** and enter:

```text
https://moonlit-pages.github.io/dsh-prompt-polish/index.json
```

Search for **Prompt polish**, confirm the source is npm package `@moonlitpages/dsh-prompt-polish` at a compatible version, then install and enable it. The index is self-hosted by this repository; it is not an official DeepSeek index. The unscoped npm package `dsh-prompt-polish@0.1.0` is a separate historical release and is not this package.

For a local checkout, open **Settings → Plugins → Add plugin**, choose this directory (the one containing `package.json`), enable it, then reload the page. The button appears in the composer tool row. The current release targets DSH `^0.4.0-rc.1`.

## Behaviour

- Vague one-line goals expand into a structured prompt; concrete requests that already name files, constraints, and deliverables stay close to the original.
- A reply that only adds 「请」/「please」 is retried once, then reported as `no-improvement` instead of replacing the draft.
- Empty drafts, drafts with references, and drafts over the configured 12000-character limit disable the button with a visible reason.
- Context is opt-in and off by default. When enabled, only recent human/assistant turns are read; system, tool, and project content are excluded, and the transcript is truncated to the configured budget. It is never logged or persisted.
- Drafts containing `@file` references disable the button: replacing the draft would drop the reference chips, so the plugin refuses instead of losing them.
- A failed polish leaves the draft untouched and shows the reason in a dismissible strip above the composer card, including the blank new-session composer.
- The polish route uses the session's selected model, then the profile default, then fails with a clear error.
- The same operation is exposed as the agent tool `polish_prompt`.

## Configuration

Override the `prompt-polish` row's `config` in the profile `cordis.patch.yml`: `maxInputChars`, `maxOutputTokens`, `timeoutMs`, `temperature`, optional `provider`/`model`, optional `systemPrompt`, context fields (`contextDefault`, `contextRounds`, `contextRoundsMax`, `maxContextChars`, `maxContextMessageChars`), `nextStep` (default `true`), and the opt-in model fields `nextStepModel` (default `false`), `nextStepTimeoutMs` (8000), `nextStepMaxContextChars` (6000), and `nextStepMaxTokens` (260).

## Limits

Requires the Host `llm` service and provider credentials. A polish normally makes one real model call, and a near-no-op first reply triggers one retry. The button path never logs or stores the prompt text or context; they are sent only to the selected provider for that request. The result arrives in one piece, not streamed. Undo keeps up to five steps; older steps are dropped.

## Development

```sh
npm test
npm run preflight
```

MIT © 2026 Moonlit Pages
