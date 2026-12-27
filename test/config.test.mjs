import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_CONFIG, resolveConfig } from '../lib/config.js';

test('next-step defaults on and can be disabled explicitly', () => {
  assert.equal(DEFAULT_CONFIG.nextStep, true);
  assert.equal(resolveConfig({}).nextStep, true);
  assert.equal(resolveConfig({ nextStep: false }).nextStep, false);
  assert.throws(() => resolveConfig({ nextStep: 'yes' }), /config\.nextStep must be a boolean/);
});

test('model suggestions stay opt-in and their bounds are validated', () => {
  const defaults = resolveConfig({});
  assert.equal(defaults.nextStepModel, false);
  assert.equal(defaults.nextStepTimeoutMs, 8000);
  assert.equal(defaults.nextStepMaxContextChars, 6000);
  assert.equal(defaults.nextStepMaxTokens, 260);
  assert.equal(resolveConfig({ nextStepModel: true }).nextStepModel, true);
  assert.throws(() => resolveConfig({ nextStepModel: 1 }), /config\.nextStepModel must be a boolean/);
  assert.throws(() => resolveConfig({ nextStepTimeoutMs: 500 }), /config\.nextStepTimeoutMs/);
  assert.throws(() => resolveConfig({ nextStepMaxContextChars: 100 }), /config\.nextStepMaxContextChars/);
  assert.throws(() => resolveConfig({ nextStepMaxTokens: 10 }), /config\.nextStepMaxTokens/);
});
