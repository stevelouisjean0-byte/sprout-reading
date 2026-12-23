import assert from 'node:assert/strict';
import test from 'node:test';
import { canSwitch, locked, nextSession, SWITCH_MINUTES, timeLeft, type GrownUpSession, type SessionEvent } from '../src/grown-up-session.ts';

const minute = 60_000;
const run = (...steps: [SessionEvent, number][]) => steps.reduce<GrownUpSession>((s, [event, at]) => nextSession(s, event, at * minute), locked);

test('nothing opens without the PIN', () => {
  for (const event of ['to-grown-up', 'to-reader', 'away', 'lock'] as const) assert.deepEqual(run([event, 0]), locked);
  assert.equal(canSwitch(locked, 0), false);
});

test('after one PIN entry, each switch is one step in both directions', () => {
  const session = run(['pin', 0], ['to-reader', 1], ['to-grown-up', 5], ['to-reader', 6], ['to-grown-up', 15]);
  assert.deepEqual(session, { state: 'inside', pin: false });
});

test('the time limit starts when the reader gets the screen, not when the PIN was entered', () => {
  const reading = run(['pin', 0], ['to-reader', 30]);
  assert.equal(timeLeft(reading, 30 * minute), SWITCH_MINUTES * minute);
  assert.equal(canSwitch(reading, 40 * minute - 1), true);
  assert.equal(canSwitch(reading, 40 * minute), false);
  assert.deepEqual(nextSession(reading, 'to-grown-up', 40 * minute), locked);
  assert.equal(timeLeft(reading, 41 * minute), 0);
});

test('Lock, leaving Sprout and a clock moved back all bring the PIN back', () => {
  assert.deepEqual(run(['pin', 0], ['lock', 1], ['to-grown-up', 1]), locked);
  assert.deepEqual(run(['pin', 0], ['to-reader', 1], ['away', 2], ['to-grown-up', 2]), locked);
  assert.equal(canSwitch(run(['pin', 0], ['to-reader', 30]), 29 * minute), false);
});

test('a switch without the PIN is remembered, so deleting everything can ask for it', () => {
  assert.deepEqual(run(['pin', 0]), { state: 'inside', pin: true });
  assert.deepEqual(run(['pin', 0], ['to-reader', 1], ['to-grown-up', 2]), { state: 'inside', pin: false });
  assert.deepEqual(run(['pin', 0], ['to-reader', 1], ['to-grown-up', 2], ['pin', 3]), { state: 'inside', pin: true });
});

test('the grown-up area stays on screen when its owner looks away', () => {
  assert.deepEqual(run(['pin', 0], ['away', 3]), { state: 'inside', pin: true });
});
