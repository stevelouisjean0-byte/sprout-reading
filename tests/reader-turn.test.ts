import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { readWithMe } from '../src/read-with-me.ts';
import { readerHint, readerMoment, REOPEN_MS, type Moment, afterLastPage, readingAction, echoHint, firstReading, readAgainLine, readingLabel, ways } from '../src/reader-turn.ts';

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

test('Echo is a third way to read, one sentence at a time, and its lines never say a word was missed', () => {
  assert.deepEqual(ways.map(item => item.way), ['sprout', 'reader', 'echo']);
  // The spoken name of each choice holds the words printed on it.
  for (const { label, says } of ways) assert.ok(says.startsWith(label), label);
  assert.equal(echoHint('opening'), 'Listen to the sentence. Then you read it.');
  assert.equal(echoHint('helping'), echoHint('opening'));
  assert.equal(echoHint('done'), 'You read the sentence. Tap Next sentence.');
  assert.equal(echoHint('ready'), 'Your turn. Read the same sentence.');
  // Every other moment keeps the line a whole page uses, so a quiet or stopped microphone reads the same.
  for (const moment of ['silent', 'stopped', 'listening'] as const) assert.equal(echoHint(moment), readerHint(moment));
  const lines = (['opening', 'listening', 'silent', 'helping', 'ready', 'stopped', 'done'] as const).map(moment => echoHint(moment)).join(' ');
  assert.doesNotMatch(lines, /wrong|incorrect|mistake|missed|error|faster|slow|score|percent|per minute/i);
});

test('a story read again counts readings only: no second quiz, no second star line, no speed', () => {
  assert.ok(firstReading(1));
  assert.ok(!firstReading(2));
  assert.equal(afterLastPage(1), 'quiz');
  assert.equal(afterLastPage(2), 'result');
  assert.equal(afterLastPage(5), 'result');
  assert.equal(readingLabel(1), '');
  assert.equal(readingLabel(3), ' · Reading 3');
  assert.equal(readAgainLine('The Red Kite', 2), 'You read The Red Kite 2 times today.');
  assert.doesNotMatch(readAgainLine('The Red Kite', 4) + readingLabel(4), /faster|slow|seconds|minute|score|percent|star/i);
});

import { readingStep } from '../src/reading-flow.ts';

test('Echo names the available action at sentence, page, quiz, repeat and paper boundaries', () => {
  const pages = [['One.', 'Two.'], ['Three.']];
  for (const [page, sentence, pass, expired, expected] of [
    [0, 0, 1, false, 'Next sentence'],
    [0, 1, 1, false, 'Next page'],
    [1, 0, 1, false, 'Story questions'],
    [1, 0, 2, false, 'Finish reading'],
    [1, 0, 2, true, 'Go to paper'],
  ] as const) {
    const action = readingAction(readingStep(pages, page, sentence, true, 1), pass, expired);
    assert.equal(action, expected);
    assert.equal(echoHint('done', undefined, action), `You read the sentence. Tap ${expected}.`);
  }
});
