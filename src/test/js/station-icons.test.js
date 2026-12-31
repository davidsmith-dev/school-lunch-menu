import assert from 'node:assert/strict';
import { test } from 'node:test';
import { iconFor } from '../../main/resources/static/station-icons.js';

test('matches a word anywhere in the station name, ignoring case', () => {
  assert.deepEqual(iconFor('SALAD Station'), { icon: 'salad', tone: 'green' });
  assert.equal(iconFor('Sample Grill').icon, 'grill');
});

test('falls back to a plain icon for names it does not know', () => {
  assert.equal(iconFor('Mission Control').icon, 'plate');
  assert.equal(iconFor('').icon, 'plate');
});
