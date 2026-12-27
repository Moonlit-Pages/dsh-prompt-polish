/**
 * Local, deterministic next-step suggestions.
 *
 * This module never calls a model and never writes a suggestion to a session.
 * It looks at the last committed turn and only proposes an action when the
 * events contain unambiguous evidence: a failed final tool result, or an
 * unchecked Markdown task in the final assistant reply. Everything else is
 * intentionally "no suggestion".
 *
 * @module dsh-prompt-polish/next-step
 */

const MAX_ITEM_CHARS = 160;
const FAILED_TOOL_WORDS = Object.freeze({
  zh: Object.freeze({
    command: '修复刚才失败的命令并重新运行验证。',
    edit: '修复刚才失败的修改并重新验证。',
    fallback: '修复刚才失败的步骤并重新验证。',
  }),
  en: Object.freeze({
    command: 'Fix the command that failed in your last reply and rerun the verification.',
    edit: 'Fix the edit that failed in your last reply and verify it again.',
    fallback: 'Fix the step that failed in your last reply and verify it again.',
  }),
});

const COMMAND_TOOLS = new Set(['bash', 'pwsh']);
const EDIT_TOOLS = new Set(['apply_patch', 'edit', 'write']);

/** Patterns that should never be copied into a user-visible suggestion. */
const SENSITIVE_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(?:sk|ghp|github_pat|xox[baprs])[-_][A-Za-z0-9_-]{12,}/,
  /\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|token|password|passwd|secret)\s*[:=]\s*\S{6,}/i,
  /\bBearer\s+[A-Za-z0-9._-]{12,}/,
];

/**
 * Join the text blocks of an assistant message. Reasoning and tool calls are
 * deliberately excluded; they are not the reply the user can act on.
 *
 * @param {unknown} content - message content block array.
 * @returns {{ text: string, hasToolCall: boolean }} visible text and call flag.
 */
export function assistantText(content) {
  if (!Array.isArray(content)) return { text: '', hasToolCall: false };
  const pieces = [];
  let hasToolCall = false;
  for (const block of content) {
    if (block === null || typeof block !== 'object') continue;
    if (block.type === 'text' && typeof block.text === 'string') pieces.push(block.text);
    if (block.type === 'tool-call') hasToolCall = true;
  }
  return { text: pieces.join('\n').trim(), hasToolCall };
}

/**
 * Whether a final reply is asking the user for a decision or missing input.
 * A deterministic suggestion must not answer on the user's behalf.
 *
 * @param {string} text - final assistant text.
 * @returns {boolean} true when the reply appears to end with a request to the user.
 */
export function asksUser(text) {
  const tail = text.slice(-320).trimEnd().replace(/[\s*_`)\]】）]+$/, '');
  if (/[?？]$/.test(tail)) return true;
  return /(?:请(?:你|您)?(?:先)?(?:告诉我|确认|选择|提供|补充|授权|批准|登录)|需要(?:你|您)(?:来)?(?:确认|选择|提供|补充|授权|批准|登录)|please (?:confirm|provide|tell me|grant|authorize|sign in|log in)|you need to (?:confirm|approve|authorize|sign in|log in)|would you like me to|should i continue)/i.test(tail);
}

/**
 * Find the last committed turn's final assistant text.
 *
 * @param {readonly object[]} events - events in the turn, ascending seq.
 * @returns {{ text: string, seq: number|undefined } | null} final reply.
 */
function finalAssistantReply(events) {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event?.type !== 'assistant/message') continue;
    const visible = assistantText(event.data?.message?.content);
    if (visible.hasToolCall || visible.text === '') return null;
    return { text: visible.text, seq: event.seq };
  }
  return null;
}

/**
 * Extract the first unchecked Markdown task from a reply. Only structural
 * `- [ ] ...` tasks count; prose containing the word "todo" does not.
 *
 * @param {string} text - assistant text.
 * @returns {string | null} clean task text.
 */
function uncheckedTask(text) {
  let fenced = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const match = /^\s*[-*+]\s+\[\s\]\s+(.+?)\s*$/.exec(line);
    if (match === null) continue;
    const item = match[1]
      .replace(/[`*_~]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/[。.;；]+$/, '')
      .trim();
    if (item === '' || item.length < 2) continue;
    const bounded = item.length > MAX_ITEM_CHARS ? `${item.slice(0, MAX_ITEM_CHARS - 1)}…` : item;
    return containsSensitive(bounded) ? null : bounded;
  }
  return null;
}

/** @param {string} text - proposed suggestion or extracted item. */
export function containsSensitive(text) {
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Replace secret-shaped values before text can be sent to a model provider.
 *
 * @param {string} text - untrusted source text.
 * @returns {string} text with sensitive values removed.
 */
export function redactSensitive(text) {
  let output = typeof text === 'string' ? text : '';
  for (const pattern of SENSITIVE_PATTERNS) {
    const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
    output = output.replace(new RegExp(pattern.source, flags), '[redacted]');
  }
  return output;
}

/**
 * Choose the deterministic suggestion language from the final reply. The
 * heuristic supports Chinese and English; other languages use English rather
 * than emitting a mixed-language template.
 *
 * @param {string} text - assistant text.
 * @returns {'zh'|'en'} language key.
 */
function languageOf(text) {
  return /[\u3400-\u9fff]/.test(text) ? 'zh' : 'en';
}

/**
 * Validate whether the latest turn is complete and safe to analyze.
 *
 * @param {readonly object[]} events - raw session events, ascending seq.
 * @returns {object} analysis context with `ok: false, reason`, or the final turn data.
 */
export function analyzeLatestTurn(events) {
  if (!Array.isArray(events) || events.length === 0) {
    return { ok: false, reason: 'no-events' };
  }

  let lastStart = -1;
  let lastEnd = -1;
  for (let index = 0; index < events.length; index += 1) {
    if (events[index]?.type === 'turn/start') lastStart = index;
    if (events[index]?.type === 'turn/end') lastEnd = index;
  }
  if (lastEnd < 0) return { ok: false, reason: 'no-completed-turn' };
  if (lastStart > lastEnd) return { ok: false, reason: 'turn-running' };

  const ended = events[lastEnd];
  if (ended?.data?.reason?.kind !== 'completed') {
    return { ok: false, reason: 'turn-incomplete' };
  }

  // A turn can finish while a background job is still running. Do not suggest
  // another action until every job registered in the session has settled.
  const jobs = new Set();
  for (const event of events) {
    if (event?.type === 'job/registered' && typeof event.data?.jobId === 'string') jobs.add(event.data.jobId);
    if (event?.type === 'job/settled' && typeof event.data?.jobId === 'string') jobs.delete(event.data.jobId);
  }
  if (jobs.size > 0) return { ok: false, reason: 'work-pending' };

  const turn = ended.data?.turn;
  const turnEvents = events.slice(lastStart + 1, lastEnd)
    .filter((event) => event?.data?.turn === turn || event?.type === 'assistant/message');
  const final = finalAssistantReply(turnEvents);
  if (final === null || final.text === '') return { ok: false, reason: 'no-final-answer' };
  if (asksUser(final.text)) return { ok: false, reason: 'user-input-needed' };

  return { ok: true, turn, ended, turnEvents, final };
}

/**
 * Derive at most one suggestion from the latest committed turn.
 *
 * @param {readonly object[]} events - raw session events, ascending seq.
 * @param {string} sessionId - session identifier for the returned object.
 * @returns {{ suggestion: object|null, reason: string }} result.
 */
export function deriveNextStep(events, sessionId) {
  const analyzed = analyzeLatestTurn(events);
  if (!analyzed.ok) return { suggestion: null, reason: analyzed.reason };
  const { turn, ended, turnEvents, final } = analyzed;

  const language = languageOf(final.text);
  let lastTool = null;
  const names = new Map();
  for (const event of turnEvents) {
    if (event?.type === 'tool/call' && typeof event.data?.callId === 'string') {
      names.set(event.data.callId, typeof event.data.name === 'string' ? event.data.name : '');
    }
    if (event?.type === 'tool/result') {
      const callId = event.data?.message?.toolCallId ?? event.data?.message?.source?.callId;
      lastTool = {
        isError: event.data?.message?.isError === true,
        name: names.get(callId) ?? '',
        seq: event.seq,
      };
    }
  }

  let text = '';
  let kind = '';
  let evidenceSeq = ended.seq;
  let confidence = 0.6;
  if (lastTool?.isError === true) {
    kind = 'failed-tool';
    evidenceSeq = lastTool.seq ?? ended.seq;
    confidence = 0.7;
    const toolKind = COMMAND_TOOLS.has(lastTool.name)
      ? 'command'
      : EDIT_TOOLS.has(lastTool.name) ? 'edit' : 'fallback';
    text = FAILED_TOOL_WORDS[language][toolKind];
  } else {
    const item = uncheckedTask(final.text);
    if (item !== null) {
      kind = 'open-item';
      evidenceSeq = final.seq ?? ended.seq;
      confidence = 0.65;
      text = language === 'zh'
        ? `继续完成上一条回复中未勾选的待办，先从「${item}」开始，并验证结果。`
        : `Continue with the unchecked task from your last reply, starting with “${item}”, and verify the result.`;
    }
  }
  if (text === '') return { suggestion: null, reason: 'no-actionable-evidence' };
  if (containsSensitive(text)) return { suggestion: null, reason: 'sensitive' };
  if (text.length > 360) return { suggestion: null, reason: 'too-long' };

  const anchor = { sessionId, turnId: turn, seq: ended.seq };
  return {
    suggestion: {
      id: `${sessionId}:${evidenceSeq}:${kind}`,
      sessionId,
      text,
      source: 'heuristic',
      confidence,
      generatedAt: Date.now(),
      evidence: [{ kind, seq: evidenceSeq }],
      anchor,
    },
    reason: 'ok',
  };
}

/**
 * Read and classify one session's raw events. Missing services are reported as
 * "unavailable" so the browser can quietly omit the card on older Hosts.
 *
 * @param {object} options - read options.
 * @param {{ readSession?: Function } | undefined} options.sessionQuery - Host service.
 * @param {string} options.sessionId - session to inspect.
 * @returns {Promise<{ suggestion: object|null, reason: string }>} deterministic result.
 */
export async function readNextStep({ sessionQuery, sessionId }) {
  if (typeof sessionQuery?.readSession !== 'function') {
    return { suggestion: null, reason: 'unavailable' };
  }
  let snapshot;
  try {
    snapshot = await sessionQuery.readSession(sessionId);
  } catch {
    return { suggestion: null, reason: 'read-failed' };
  }
  return deriveNextStep(snapshot?.events, sessionId);
}
