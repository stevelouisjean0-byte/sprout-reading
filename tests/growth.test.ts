import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activities,
  selectRound,
  topics,
  littleBooks,
  garden,
  skillReport,
  suggestedGroup,
  checks,
  checkInResult,
} from '../src/growth.ts';
import { createDefaultData, copyAppData, validateAppData } from '../src/data-schema.ts';
import type { PracticeResult, SavedWord } from '../src/types.ts';

const result = (key: string, right: boolean, activity = 'blend'): PracticeResult => ({
  id: key,
  readerId: 'reader-1',
  activity,
  attempts: [{ key, right }],
  correct: Number(right),
  total: 1,
  completedAt: '2026-01-10T12:00:00Z',
});
const word = (word: string, definition: string, mastered = false): SavedWord => ({
  word,
  definition,
  hint: 'Try it in a sentence.',
  readerId: 'reader-1',
  storyId: 'home',
  mastered,
});

test('Little books cover all five short vowels with four unique targets each', () => {
  assert.equal(new Set(littleBooks.map((b) => b.word)).size, 20);
  for (const vowel of 'aeiou') assert.equal(littleBooks.filter((b) => b.word[1] === vowel).length, 4);
  for (const b of littleBooks) {
    assert.match(b.word, /^[^aeiou][aeiou][^aeiou]$/);
    assert.ok(
      b.text
        .toLowerCase()
        .split(/[^a-z]+/)
        .includes(b.word),
    );
    assert.ok(b.spanish && b.example && b.contrast);
  }
});
test('A repeat changes to the first sound only after success', () => {
  const pool = activities('blend');
  for (const q of pool) {
    const fresh = selectRound(pool, [result(q.key, false)], 'blend', q.key)[0];
    const again = selectRound(pool, [result(q.key, true)], 'blend', q.key)[0];
    assert.equal(fresh.answer, q.key[1]);
    assert.equal(again.answer, q.key[0]);
    assert.equal(again.options.filter((x) => x === again.answer).length, 1);
    assert.equal(new Set(again.options).size, 3);
  }
});
test('Practice blends two retries with new items, respecting a chosen story', () => {
  const pool = activities('blend');
  const history = ['cat', 'bag', 'fin', 'pen'].map((key) => result(key, false));
  const round = selectRound(pool, history, 'blend');
  assert.equal(new Set(round.map((q) => q.key)).size, 5);
  assert.equal(round.filter((q) => history.some((h) => h.id === q.key)).length, 2);
  assert.equal(selectRound(pool, history, 'blend', 'bus')[0].key, 'bus');
  assert.equal(
    selectRound(pool, [result('cat', true), ...history], 'blend').some((q) => q.key === 'cat'),
    false,
  );
});
test('All number problems have three different valid choices including the right one', () => {
  for (const topic of ['tens', 'patterns', 'sums'] as const) {
    for (const q of activities(topic)) {
      assert.equal(new Set(q.options).size, 3);
      assert.ok(q.options.includes(q.answer));
      assert.ok(q.options.every((n) => Number(n) >= 0 && Number(n) <= 20));
    }
  }
  assert.deepEqual(
    activities('tens').map((q) => q.count),
    [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
  );
});
test('Number patterns work both ways and sums stay within ten', () => {
  const directions = new Set();
  for (const q of activities('patterns')) {
    const [a, b, c] = q.display.split(/\s+/).map(Number);
    directions.add(Math.sign(b - a));
    assert.equal(c - b, b - a);
    assert.equal(c + b - a, Number(q.answer));
  }
  assert.equal(directions.size, 2);
  for (const q of activities('sums')) {
    const [a, b] = q.display
      .split(' ')
      .filter((x) => /^\d+$/.test(x))
      .map(Number);
    assert.equal(a + b, Number(q.answer));
    assert.ok(a + b <= 10);
  }
});
test('Saved-word quiz excludes mastered prompts, duplicates and ambiguous definitions', () => {
  const shelf = [word('leap', 'jump'), word('Leap', 'jump'), word('sleep', 'rest', true)];
  assert.deepEqual(
    activities('review', shelf).map((q) => q.key),
    ['Leap'],
  );
  assert.equal(activities('review', [word('leap', 'jump'), word('hop', 'jump')]).length, 0);
  assert.equal(activities('review', []).length, 0);
});
test('New preferences and attempts round-trip without changing other profiles or older saves', () => {
  const data = createDefaultData();
  assert.ok(validateAppData(copyAppData(data)));
  data.readers.push({ ...data.readers[0], id: 'reader-2' });
  Object.assign(data.readers[0], { quiet: true, groupShelf: true, spanish: false });
  data.practices = Object.keys(topics).map((t) => result(t, true, t));
  const copy = copyAppData(data);
  assert.ok(validateAppData(copy));
  assert.deepEqual(copy, data);
  assert.equal(copy.readers[1].quiet, undefined);
  copy.practices![0].attempts![0].right = false;
  assert.equal(data.practices[0].attempts![0].right, true);
  assert.equal(validateAppData(copy), false);
});
test('Backup validation rejects invalid preference flags and unknown games', () => {
  const d = createDefaultData();
  for (const k of ['quiet', 'groupShelf', 'spanish'])
    assert.equal(validateAppData({ ...d, readers: [{ ...d.readers[0], [k]: 'yes' }] }), false);
  assert.equal(validateAppData({ ...d, practices: [result('bad', true, 'unrecognized')] }), false);
});
test('Skill report compares three recent sessions to three earlier sessions per skill', () => {
  const rows = [true, true, false, true, false, false, true].map((r, i) => result(String(i), r));
  rows.splice(2, 0, result('the', true, 'sight'));
  const [first, second] = skillReport(rows, []);
  assert.deepEqual([first.correct, first.total, first.prior, first.outOf], [2, 3, 1, 3]);
  assert.equal(second.total, 1);
});
test('A later correct answer removes a missed word from the family review list', () => {
  const rows = [result('cat', true), result('dog', false), result('cat', false)];
  assert.deepEqual(skillReport(rows, [])[0].review, ['dog']);
  assert.match(skillReport([result('tens-0', false, 'tens')], [])[0].review[0], /11/);
});
test('Starting suggestions respect early stops and every prompt has a valid answer', () => {
  assert.equal(suggestedGroup([1]), 'Starting');
  assert.equal(suggestedGroup([2, 1]), 'Starting');
  assert.equal(suggestedGroup([2, 2, 1]), 'Growing');
  assert.equal(suggestedGroup([2, 2, 2]), 'Stretching');
  assert.equal(checks.length, 3);
  for (const c of checks) {
    assert.equal(c.prompts.length, 2);
    c.prompts.forEach((p, i) => assert.ok(p[c.answers[i] + 1]));
  }
});
test('check-in waits for a complete pair and the first passage below two ends the check-in', () => {
  const correct = checks.flatMap((check) => check.answers);
  for (let i = 0; i < correct.length; i++) assert.equal(checkInResult(correct.slice(0, i)), null);
  assert.equal(checkInResult([2]), null);
  const first = checkInResult([2, 2]);
  assert.ok(first);
  assert.deepEqual(first.scores, [0]);
  assert.match(first.practice, /detail/);
  assert.deepEqual(checkInResult([2, 2, ...correct.slice(2)]), first);
});
test('the same passage score gives different practice for each question without changing the group', () => {
  const cases = [
    { group: 'Starting', skills: [/detail/, /goal/] },
    { group: 'Starting', skills: [/cause/, /feelings/] },
    { group: 'Growing', skills: [/change/, /sunlight/] },
  ];
  for (const [index, { group, skills }] of cases.entries()) {
    const prior = checks.slice(0, index).flatMap((check) => check.answers);
    for (const [step, skill] of skills.entries()) {
      const pair = [...checks[index].answers];
      pair[step] = (pair[step] + 1) % 3;
      const result = checkInResult([...prior, ...pair]);
      assert.ok(result);
      assert.equal(result.group, group);
      assert.deepEqual(result.scores, [...Array(index).fill(2), 1]);
      assert.match(result.practice, skill);
    }
  }
});
test('a complete check-in with all correct answers offers a new prediction about the final passage', () => {
  const result = checkInResult(checks.flatMap((check) => check.answers));
  assert.ok(result);
  assert.equal(result.group, 'Stretching');
  assert.deepEqual(result.scores, [2, 2, 2]);
  assert.match(result.practice, /prediction.*puddle/);
});
test('Garden counts effort and known words and awards every third step', () => {
  const rows = [result('dog', false), result('hen', true)];
  assert.equal(garden([], rows, []).next, 1);
  const g = garden([], rows, [word('hop', 'jump', true), word('hide', 'conceal')]);
  assert.deepEqual(g, { leaves: 0, rounds: 2, drops: 1, paperSteps: 0, growth: 3, blooms: 1, next: 3 });
});
