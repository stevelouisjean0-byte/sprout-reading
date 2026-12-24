import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { againLines, canTry, helpFor, noTries, tryAnswer } from '../src/tries.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('a question opens the way forward only when its right answer is chosen', () => {
  let tries = noTries<number>();
  assert.equal(helpFor(tries), 'ask');
  tries = tryAnswer(tries, 2, 0);
  assert.equal(helpFor(tries), 'clue', 'one miss brings a clue, not the answer');
  assert.deepEqual(tryAnswer(tries, 2, 0), tries, 'the same choice again changes nothing');
  tries = tryAnswer(tries, 1, 0);
  assert.equal(helpFor(tries), 'show');
  assert.equal(tries.found, false, 'seeing the answer is not enough');
  for (let i = 3; i < 12; i++) tries = tryAnswer(tries, i, 0);
  assert.equal(tries.found, false, 'tries never run out');
  tries = tryAnswer(tries, 0, 0);
  assert.equal(helpFor(tries), 'found');
  assert.equal(tries.first, 2, 'the first try is the one that is kept');
  assert.equal(tryAnswer(tries, 1, 0), tries, 'nothing after the answer changes it');
  assert.equal(tryAnswer(noTries<number>(), 0, 0).first, 0);
  assert.equal(tryAnswer(tryAnswer(noTries<string>(), '', 'a'), 'a', 'a').first, '', 'an empty first try still counts as the first');
});

test('a choice rests once it is tried, and only the answer is left when it is shown', () => {
  const open = (tries: ReturnType<typeof noTries<number>>) => [0, 1, 2, 3].filter(choice => canTry(tries, choice, 2));
  let tries = noTries<number>();
  assert.deepEqual(open(tries), [0, 1, 2, 3]);
  tries = tryAnswer(tries, 3, 2);
  assert.deepEqual(open(tries), [0, 1, 2], 'the tried one cannot be tapped again');
  tries = tryAnswer(tries, 1, 2);
  assert.deepEqual(open(tries), [2], 'two wrong taps are the most a question can take');
  assert.deepEqual(open(tryAnswer(tries, 2, 2)), [], 'nothing is left once the answer is found');
  // Every screen with choices to tap uses the same rule.
  for (const file of ['ReaderScreen', 'LearningGames', 'PracticeScreen', 'Workshop', 'WordPath']) assert.match(read(`src/${file}.tsx`), /canTry(?:<[^>]+>)?\(tries, /, file);
});

test('trying again is said kindly', () => {
  const words = [againLines.found, againLines.clue, againLines.show, againLines.tried, againLines.tap('A hard piece of stone.')].join(' ');
  assert.doesNotMatch(words, /wrong|incorrect|fail|mistake|missed|oops|sorry|bad/i);
  assert.equal(againLines.tap('A hard piece of stone.'), 'Here is the answer: A hard piece of stone. Tap it to keep going.');
});
