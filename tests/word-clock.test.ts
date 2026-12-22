import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWordClock } from '../src/word-clock.ts';

test('word time needs both an active app and an open routine step', t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let ticks = 0;
  const update = createWordClock(() => ticks++);
  t.mock.timers.tick(3000);
  update({ active: true });
  t.mock.timers.tick(2000);
  assert.equal(ticks, 0);
  update({ paused: false });
  t.mock.timers.tick(900);
  update({ active: true, paused: false });
  t.mock.timers.tick(100);
  assert.equal(ticks, 1, 'a repeated state update retains the running second');
  t.mock.timers.tick(3000);
  assert.equal(ticks, 4, 'only one clock runs');
  update({ active: false });
  t.mock.timers.tick(5000);
  assert.equal(ticks, 4);
});

test('overlapping interruptions must all clear before another word second counts', t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let ticks = 0;
  const update = createWordClock(() => ticks++);
  update({ active: true, paused: false });
  t.mock.timers.tick(1000);
  update({ speaking: true });
  t.mock.timers.tick(2000);
  update({ hidden: true });
  update({ speaking: false });
  t.mock.timers.tick(5000);
  update({ hidden: false, focused: false });
  t.mock.timers.tick(3000);
  update({ focused: true, paused: true });
  t.mock.timers.tick(3000);
  assert.equal(ticks, 1);
  update({ paused: false });
  t.mock.timers.tick(1000);
  assert.equal(ticks, 2);
  update({ active: false });
});

test('browsing, switching and final feedback do not count or catch up later', t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let ticks = 0;
  const update = createWordClock(() => ticks++);
  update({ active: true, paused: false, browsing: true });
  t.mock.timers.tick(2000);
  update({ browsing: false, switching: true });
  t.mock.timers.tick(2000);
  update({ switching: false });
  t.mock.timers.tick(1000);
  update({ finished: true });
  t.mock.timers.tick(3000);
  update({ active: false });
  update({ active: true });
  t.mock.timers.tick(1000);
  assert.equal(ticks, 1);
});
