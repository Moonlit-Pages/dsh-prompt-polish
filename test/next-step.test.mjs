import test from 'node:test';
import assert from 'node:assert/strict';

import { deriveNextStep, readNextStep } from '../lib/next-step.js';

function reply(seq, turn, text, extra = []) {
  return {
    type: 'assistant/message',
    seq,
    data: { turn, step: 1, message: { content: [...extra, { type: 'text', text }] } },
  };
}

function tool(seq, turn, callId, name) {
  return {
    type: 'tool/call',
    seq,
    data: { turn, step: 1, callId, name, arguments: '{}' },
  };
}

function result(seq, turn, callId, isError) {
  return {
    type: 'tool/result',
    seq,
    data: { turn, step: 1, message: { toolCallId: callId, isError, content: [{ type: 'text', text: 'RESULT' }] } },
  };
}

function turn({ replyText = 'Done.', tools = [], reason = 'completed', ended = true, jobs = [], after = [] } = {}) {
  const events = [
    { type: 'turn/start', seq: 1, data: { turn: 1 } },
    { type: 'user/message', seq: 2, data: { role: 'user', content: [{ type: 'text', text: 'Do the task' }] } },
  ];
  let seq = 3;
  for (const item of tools) {
    events.push(tool(seq++, 1, item.id, item.name));
    events.push(result(seq++, 1, item.id, item.isError === true));
  }
  if (replyText !== null) {
    events.push(reply(seq++, 1, replyText, tools.length > 0 ? [{ type: 'text', text: 'Working.' }] : []));
  }
  for (const job of jobs) {
    events.push(job);
  }
  if (ended) {
    events.push({ type: 'turn/end', seq: seq++, data: { turn: 1, reason: { kind: reason } } });
  }
  return [...events, ...after];
}

test('a failed final tool result yields a grounded fallback recovery prompt', () => {
  const events = turn({
    tools: [{ id: 'c1', name: 'pwsh', isError: true }],
    replyText: '命令仍然失败。',
  });
  const { suggestion, reason } = deriveNextStep(events, 's1');
  assert.equal(reason, 'ok');
  assert.equal(suggestion.source, 'heuristic');
  assert.equal(suggestion.text, '修复刚才失败的命令并重新运行验证。');
  assert.deepEqual(suggestion.evidence, [{ kind: 'failed-tool', seq: 4 }]);
  assert.deepEqual(suggestion.anchor, { sessionId: 's1', turnId: 1, seq: 6 });
  assert.equal(JSON.stringify(suggestion).includes('RESULT'), false);
});

test('an earlier tool failure does not win after a later successful result', () => {
  const events = turn({
    tools: [
      { id: 'c1', name: 'pwsh', isError: true },
      { id: 'c2', name: 'pwsh', isError: false },
    ],
    replyText: '重试后通过。',
  });
  assert.deepEqual(deriveNextStep(events, 's1'), { suggestion: null, reason: 'no-actionable-evidence' });
});

test('an unchecked Markdown task is copied as the next prompt', () => {
  const events = turn({ replyText: '还剩一项：\n\n- [ ] 为登录页补充键盘操作测试\n- [ ] 更新文档' });
  const { suggestion, reason } = deriveNextStep(events, 's1');
  assert.equal(reason, 'ok');
  assert.match(suggestion.text, /为登录页补充键盘操作测试/);
  assert.equal(suggestion.evidence[0].kind, 'open-item');
});

test('checkboxes inside fenced code do not count as unfinished work', () => {
  const events = turn({ replyText: 'Example:\n\n```md\n- [ ] fake task\n```' });
  assert.deepEqual(deriveNextStep(events, 's1'), { suggestion: null, reason: 'no-actionable-evidence' });
});

test('an unfinished turn, aborted turn, or question yields no suggestion', () => {
  assert.equal(deriveNextStep(turn({ ended: false }), 's1').reason, 'no-completed-turn');
  const nextTurn = [
    ...turn({ replyText: 'Done.' }),
    { type: 'turn/start', seq: 20, data: { turn: 2 } },
  ];
  assert.equal(deriveNextStep(nextTurn, 's1').reason, 'turn-running');
  assert.equal(deriveNextStep(turn({ reason: 'aborted' }), 's1').reason, 'turn-incomplete');
  assert.equal(
    deriveNextStep(turn({ tools: [{ id: 'c1', name: 'pwsh', isError: true }], replyText: '要我现在重试吗？' }), 's1').reason,
    'user-input-needed',
  );
  assert.equal(
    deriveNextStep(turn({ tools: [{ id: 'c1', name: 'pwsh', isError: true }], replyText: '这一步需要你授权后才能继续。' }), 's1').reason,
    'user-input-needed',
  );
});

test('a registered background job blocks suggestions until it settles', () => {
  const job = { type: 'job/registered', seq: 20, data: { jobId: 'j1' } };
  const settled = { type: 'job/settled', seq: 21, data: { jobId: 'j1' } };
  const pending = turn({ jobs: [job] });
  assert.equal(deriveNextStep(pending, 's1').reason, 'work-pending');
  const done = turn({ jobs: [job, settled] });
  assert.equal(deriveNextStep(done, 's1').reason, 'no-actionable-evidence');
});

test('a secret-shaped task is suppressed rather than copied into the composer', () => {
  const events = turn({ replyText: 'TODO:\n- [ ] rotate token=abcdefghijklmnop' });
  const { suggestion } = deriveNextStep(events, 's1');
  assert.equal(suggestion, null);
});

test('English replies receive an English template', () => {
  const events = turn({ replyText: 'Remaining:\n- [ ] Add the export test' });
  const { suggestion } = deriveNextStep(events, 's1');
  assert.match(suggestion.text, /^Continue with the unchecked task/);
  assert.match(suggestion.text, /Add the export test/);
});

test('a turn with no final answer does not reuse an earlier progress note', () => {
  const events = turn({ replyText: null, tools: [{ id: 'c1', name: 'pwsh', isError: false }] });
  assert.equal(deriveNextStep(events, 's1').reason, 'no-final-answer');
});

test('readNextStep consumes the full raw log and degrades quietly without it', async () => {
  assert.deepEqual(await readNextStep({ sessionQuery: undefined, sessionId: 's1' }), {
    suggestion: null,
    reason: 'unavailable',
  });
  assert.deepEqual(await readNextStep({
    sessionQuery: { readSession: async () => { throw new Error('gone'); } },
    sessionId: 's1',
  }), { suggestion: null, reason: 'read-failed' });
  const events = turn({ replyText: 'TODO:\n- [ ] verify the export' });
  const result = await readNextStep({
    sessionQuery: { readSession: async () => ({ events }) },
    sessionId: 's1',
  });
  assert.equal(result.reason, 'ok');
  assert.match(result.suggestion.text, /verify the export/);
});
