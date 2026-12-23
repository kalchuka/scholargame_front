import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bugBurrowPosition, BURROW_OPENING } from '../src/game/systems/bugBurrows.ts';

test('bugs only dip once they are over a burrow opening', () => {
  assert.equal(bugBurrowPosition(480, 75, 885).visibility, 1);
  assert.equal(bugBurrowPosition(75 + BURROW_OPENING, 75, 885).visibility, 1);
  assert.equal(bugBurrowPosition(885 - BURROW_OPENING, 75, 885).visibility, 1);
  assert.equal(bugBurrowPosition(75 + BURROW_OPENING / 2, 75, 885).visibility, 0.75);
  assert.deepEqual(bugBurrowPosition(75, 75, 885), { x: 75, visibility: 0 });
  assert.equal(bugBurrowPosition(885, 75, 885).visibility, 0);
});

test('bugs travel underground for a moment before popping out of the other burrow', () => {
  const wrapped = bugBurrowPosition(74, 75, 885);
  assert.ok(wrapped.x > 885);
  assert.equal(wrapped.visibility, 0);
  assert.equal(bugBurrowPosition(900, 75, 885).visibility, 0);
});
