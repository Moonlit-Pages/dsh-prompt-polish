import test from 'node:test';
import assert from 'node:assert/strict';

import { DEFAULT_CONFIG, resolveConfig } from '../lib/config.js';

test('next-step defaults on and can be disabled explicitly', () => {
  assert.equal(DEFAULT_CONFIG.nextStep, true);
  assert.equal(resolveConfig({}).nextStep, true);
  assert.equal(resolveConfig({ nextStep: false }).nextStep, false);
  assert.throws(() => resolveConfig({ nextStep: 'yes' }), /config\.nextStep must be a boolean/);
});
