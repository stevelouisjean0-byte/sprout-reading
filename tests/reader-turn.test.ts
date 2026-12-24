import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { readWithMe } from '../src/read-with-me.ts';
import { readerHint, readerMoment, REOPEN_MS, type Moment } from '../src/reader-turn.ts';

const follow = readWithMe('The cat ran home.');
follow.resume(0);
const view = follow.view(), base = { view, status: 'idle', speaking: false, on: true, opened: false, stopped: false } as const;

test('a turn is always in one clear moment', () => {
  assert.equal(readerMoment(base), 'opening');
  assert.equal(readerMoment({ ...base, status: 'requesting' }), 'opening');
  assert.equal(readerMoment({ ...base, status: 'listening', opened: true }), 'listening');
  assert.equal(readerMoment({ ...base, status: 'listening', opened: true, view: { ...view, silent: true } }), 'silent');
  assert.equal(readerMoment({ ...base, view: { ...view, at: -1 }, status: 'listening' }), 'done');
  assert.equal(readerMoment({ ...base, on: false }), 'ready');
  assert.equal(readerMoment({ ...base, on: false, stopped: true }), 'stopped');
  assert.equal(readerMoment({ ...base, status: 'requesting', speaking: true }), 'opening', 'taking over from Sprout shows one line, not two');
  assert.equal(readerMoment({ ...base, opened: true, stopped: true }), 'stopped', 'a microphone that closed by itself says so at once');
});

test('hearing a word is one moment, from the tap until the microphone is open again', () => {
  const steps = [
    { ...base, opened: true, speaking: true }, { ...base, opened: true }, { ...base, opened: true, status: 'requesting' as const },
  ].map(readerMoment);
  assert.deepEqual(steps, ['helping', 'helping', 'helping'], 'the line on the page does not flicker while Sprout works');
  assert.ok(REOPEN_MS >= 500 && REOPEN_MS <= 1000);
});

test('every moment has one short, kind line', () => {
  const moments: Moment[] = ['opening', 'listening', 'silent', 'helping', 'ready', 'stopped', 'done'];
  const lines = moments.map(moment => readerHint(moment, view));
  assert.equal(new Set(lines).size, moments.length);
  for (const line of [...lines, readerHint('listening', { ...view, waiting: true, started: true }), readerHint('listening', { ...view, started: true })]) {
    assert.ok(line.length <= 60, line);
    assert.doesNotMatch(line, /wrong|incorrect|fail|mistake|missed|error|problem|oops|sorry/i);
  }
});

test('several quick taps open the microphone once, and turning the page is never blocked', () => {
  const page = readFileSync(new URL('../src/ReaderScreen.tsx', import.meta.url), 'utf8');
  assert.match(page, /setTimeout\(\(\) => carryOn\(\), REOPEN_MS\);\s+return \(\) => clearTimeout\(timer\);\s+\}, \[voice\.speaking\]\)/, 'a new tap cancels the opening that was waiting');
  const waits = page.split('\n').filter(line => /disabled=\{[^}]*moment/.test(line));
  assert.equal(waits.length, 1, 'only one button waits while the microphone opens');
  assert.match(waits[0], /onPress=\{readAloud\}/, 'and it is the microphone’s own button');
  assert.match(page, /testID="next-page"[^>]*disabled=\{busy\}/);
  // The offer takes the place of the microphone's button, so the words on the page do not move.
  assert.match(page, /\{readerTurn && moment === 'silent' \? <>[\s\S]*label="Let Sprout read"[\s\S]*label="Try again"[\s\S]*<\/> : readerTurn && <ReaderControl label=\{moment === 'opening'/);
});
