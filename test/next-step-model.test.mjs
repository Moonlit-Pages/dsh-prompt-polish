import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildEvidencePack,
  modelNextStep,
  parseModelJson,
  readNextStepWithModel,
  validateModelSuggestion,
} from '../lib/next-step-model.js';

function final(seq, turn, text) {
  return {
    type: 'assistant/message',
    seq,
    data: { turn, step: 1, message: { content: [{ type: 'reasoning', text: 'hidden' }, { type: 'text', text }] } },
  };
}

function ordinaryEvents(text = '## Analysis\nThe current implementation has three parts. We compared the options and documented the trade-offs in a table.\n\n| Option | Result |\n| --- | --- |\n| A | Faster |\n| B | Simpler |') {
  return [
    { type: 'turn/start', seq: 1, data: { turn: 1 } },
    {
      type: 'user/message',
      seq: 2,
      data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Compare A and B for this module.' }] },
    },
    final(3, 1, text),
    { type: 'turn/end', seq: 4, data: { turn: 1, reason: { kind: 'completed' } } },
  ];
}

function richEvents() {
  return [
    { type: 'turn/start', seq: 1, data: { turn: 1 } },
    {
      type: 'user/message',
      seq: 2,
      data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Review the auth flow and add tests.' }] },
    },
    {
      type: 'tool/call',
      seq: 3,
      data: { turn: 1, callId: 'c1', name: 'apply_patch', arguments: '*** Begin Patch\n*** Update File: src/auth.ts\n*** End Patch' },
    },
    {
      type: 'tool/result',
      seq: 4,
      data: { turn: 1, message: { toolCallId: 'c1', isError: false, content: [{ type: 'text', text: 'applied' }] } },
    },
    {
      type: 'goal/change',
      seq: 5,
      data: { goal: { objective: 'Ship auth tests', phase: 'active' } },
    },
    {
      type: 'todo/write',
      seq: 6,
      data: { todos: [{ content: 'Add expired-token test', status: 'pending' }, { content: 'Done', status: 'completed' }] },
    },
    final(
      7,
      1,
      '## Summary\nUpdated `src/auth.ts` with a guard. The test is still missing.\n\n- [x] updated the guard\n\napi_key=supersecret123',
    ),
    { type: 'turn/end', seq: 8, data: { turn: 1, reason: { kind: 'completed' } } },
  ];
}

test('evidence pack keeps bounded context and redacts secrets', () => {
  const pack = buildEvidencePack(richEvents());
  assert.ok(pack);
  assert.match(pack.text, /CURRENT_GOAL/);
  assert.match(pack.text, /Ship auth tests/);
  assert.match(pack.text, /Add expired-token test/);
  assert.doesNotMatch(pack.text, /Done/);
  assert.match(pack.text, /apply_patch succeeded/);
  assert.match(pack.text, /src\/auth\.ts/);
  assert.doesNotMatch(pack.text, /supersecret123/);
  assert.match(pack.text, /\[redacted\]/);
  assert.equal(pack.substantive, true);
});

test('model JSON parsing tolerates a fence and rejects non-objects', () => {
  assert.deepEqual(parseModelJson('```json\n{"suggestion":null,"evidenceIds":[],"confidence":0}\n```'), {
    suggestion: null,
    evidenceIds: [],
    confidence: 0,
  });
  assert.equal(parseModelJson('[]'), null);
  assert.equal(parseModelJson('not json'), null);
});

test('validation requires known evidence and rejects invented concrete details', () => {
  const pack = buildEvidencePack(richEvents());
  const good = validateModelSuggestion({
    suggestion: 'Add the expired-token test for `src/auth.ts`, then run it.',
    evidenceIds: ['E4'],
    confidence: 0.8,
  }, pack);
  assert.equal(good.ok, false);
  assert.equal(good.reason, 'model-unsupported-detail');

  const grounded = validateModelSuggestion({
    suggestion: 'Add the expired-token test, then run it.',
    evidenceIds: ['E4'],
    confidence: 0.8,
  }, pack);
  assert.equal(grounded.ok, true);
  assert.equal(grounded.text, 'Add the expired-token test, then run it.');
  assert.equal(grounded.confidence, 0.8);

  assert.equal(validateModelSuggestion({ suggestion: 'Do it.', evidenceIds: ['E99'], confidence: 0.5 }, pack).reason, 'model-unknown-evidence');
  assert.equal(validateModelSuggestion({ suggestion: 'Do it.', evidenceIds: [], confidence: 0.5 }, pack).reason, 'model-missing-evidence');
  assert.equal(validateModelSuggestion({ suggestion: 'Ship token=abcdefghijklmnop', evidenceIds: ['E1'], confidence: 0.5 }, pack).reason, 'model-invalid-suggestion');
  assert.equal(validateModelSuggestion({ suggestion: null, evidenceIds: [], confidence: 0 }, pack).reason, 'model-none');
});

function fakeLlm(payload) {
  const calls = [];
  const streams = [];
  return {
    calls,
    streams,
    async prepareCall(options, signal) {
      calls.push({ options, signal });
      return {
        config: {},
        stream: async function* (options) {
          streams.push(options);
          yield { type: 'text-delta', text: typeof payload === 'string' ? payload : JSON.stringify(payload) };
          yield { type: 'finish', reason: { kind: 'stop' } };
        },
      };
    },
  };
}

function modelConfig(overrides = {}) {
  return {
    nextStepModel: true,
    nextStepTimeoutMs: 1000,
    nextStepMaxContextChars: 6000,
    nextStepMaxTokens: 260,
    ...overrides,
  };
}

test('model path runs only after local rules find no evidence and returns a validated suggestion', async () => {
  const llm = fakeLlm({ suggestion: 'Expand the comparison with one concrete example.', evidenceIds: ['E1'], confidence: 0.72 });
  const result = await modelNextStep({
    events: ordinaryEvents(),
    sessionId: 's1',
    llm,
    route: { provider: 'p', model: 'm' },
    config: modelConfig(),
  });
  assert.equal(result.reason, 'ok');
  assert.equal(result.suggestion.source, 'model');
  assert.equal(result.suggestion.text, 'Expand the comparison with one concrete example.');
  assert.deepEqual(result.suggestion.evidence[0], { kind: 'model', ids: ['E1'] });
  assert.equal(llm.calls.length, 1);
  assert.equal(llm.calls[0].options.maxTokens, 260);
  await modelNextStep({
    events: ordinaryEvents(),
    sessionId: 's1',
    llm,
    route: { provider: 'p', model: 'm' },
    config: modelConfig(),
    refresh: true,
  });
  assert.match(llm.streams[1].system, /REFRESH:/);

  const heuristicEvents = ordinaryEvents('Still open:\n- [ ] Add the missing test');
  const second = fakeLlm({ suggestion: 'should not be used', evidenceIds: ['E1'], confidence: 0.5 });
  const local = await readNextStepWithModel({
    sessionQuery: { readSession: async () => ({ events: heuristicEvents }) },
    sessionId: 's2',
    model: { llm: second, route: { provider: 'p', model: 'm' }, config: modelConfig() },
  });
  assert.equal(local.suggestion.source, 'heuristic');
  assert.equal(second.calls.length, 0);
});

test('a trivial turn does not call the model and the model switch defaults off', async () => {
  const llm = fakeLlm({ suggestion: 'Do more work.', evidenceIds: ['E1'], confidence: 0.5 });
  const trivial = await modelNextStep({
    events: ordinaryEvents('Hello.'),
    sessionId: 's1',
    llm,
    route: { provider: 'p', model: 'm' },
    config: modelConfig(),
  });
  assert.equal(trivial.reason, 'insufficient-context');
  assert.equal(llm.calls.length, 0);

  const disabled = await modelNextStep({
    events: ordinaryEvents(),
    sessionId: 's1',
    llm,
    route: { provider: 'p', model: 'm' },
    config: modelConfig({ nextStepModel: false }),
  });
  assert.equal(disabled.reason, 'model-disabled');
  assert.equal(llm.calls.length, 0);
});
