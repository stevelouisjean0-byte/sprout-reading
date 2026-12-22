import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { games, lessons, nextRound, progress, gap, type Game } from '../src/games.ts';
import { createDefaultData, validateAppData, copyAppData } from '../src/data-schema.ts';
import type { Story, PracticeResult } from '../src/types.ts';

const catalog: Story[] = ['stories', 'stories-starting', 'stories-growing', 'stories-stretching'].flatMap(
  (f) => JSON.parse(readFileSync(new URL('../src/' + f + '.json', import.meta.url), 'utf8')),
);
const result = (activity: Game, attempts: NonNullable<PracticeResult['attempts']>): PracticeResult => ({
  id: 'test',
  readerId: 'reader-1',
  activity,
  attempts,
  total: attempts.length,
  correct: attempts.filter((a) => a.right).length,
  completedAt: new Date().toISOString(),
});

test('all 26 letters have a matching picture word and number lessons cover 1 to 10', () => {
  const cards = lessons('alphabet', catalog, 'Starting');
  assert.equal(cards.map((x) => x.word).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  assert(cards.every((x) => x.symbol && x.word === x.example[0].toUpperCase()));
  assert.deepEqual(
    lessons('counting', catalog, 'Starting').map((x) => x.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
});
test('sight words fill exactly one gap and preserve the original sentence', () => {
  const cards = lessons('sight', catalog, 'Starting');
  assert.equal(new Set(cards.map((x) => x.word)).size, 30);
  for (const item of cards) {
    assert.ok(gap(item).includes('____'), item.word);
    assert.equal(gap(item).replace('____', item.word).toLowerCase(), item.example.toLowerCase());
  }
});
test('vocabulary lessons include all 244 entries in their reading groups', () => {
  for (const level of ['Starting', 'Growing', 'Stretching'] as const) {
    const pool = lessons('builder', catalog, level);
    const expected = level === 'Starting' ? 84 : 80;
    assert.equal(pool.length, expected);
    assert.equal(new Set(pool.map((x) => x.key)).size, expected);
    for (const x of pool) assert(x.source && x.hint && x.example && x.word);
  }
});
test('games serve five unique questions, advance and revisit each item with three choices', () => {
  for (const id of Object.keys(games) as Game[]) {
    for (const level of ['Starting', 'Growing', 'Stretching'] as const) {
      const pool = lessons(id, catalog, level),
        history: PracticeResult[] = [];
      let seed = 23;
      for (let r = 0; r < pool.length; r++) {
        const round = nextRound(pool, history, id, () => (seed = (seed * 16807) % 2147483647) / 2147483647);
        assert.equal(new Set(round.map((q) => q.item.word)).size, 5);
        for (const q of round) {
          assert.equal(new Set(q.choices).size, 3);
          assert.ok(q.choices.includes(q.answer));
        }
        history.unshift(
          result(
            id,
            round.map((q) => ({ key: q.item.key, right: true })),
          ),
        );
      }
      const { scores, stars } = progress(history, id);
      assert.equal(stars, 5 * pool.length);
      assert.equal(scores.size, pool.length);
      assert([...scores.values()].every((n) => n === 2));
    }
  }
});
test('misses return without removing earned stars, harder tasks follow success', () => {
  const pool = lessons('alphabet', catalog, 'Starting');
  const history = [
    result('alphabet', [
      { key: 'A', right: false },
      { key: 'B', right: true },
    ]),
  ];
  const next = nextRound(pool, history, 'alphabet');
  assert.equal(next[0].item.word, 'A');
  assert.equal(next[0].answer, 'a');
  assert.equal(next.find((q) => q.item.word === 'B')?.answer, 'B');
  assert.equal(progress(history, 'alphabet').stars, 1);
  assert.equal(progress(history, 'builder').stars, 0);
});
test('new game records survive a save and reject malformed or inconsistent first attempts', () => {
  const data = createDefaultData();
  data.practices = [result('sight', [{ key: 'here', right: false }])];
  assert(validateAppData(data));
  assert.deepEqual(copyAppData(data).practices, data.practices);
  for (const wrong of [
    { right: true, key: 'here' },
    { right: 'no', key: 'A' },
    { right: false, key: '' },
  ])
    assert.equal(
      validateAppData({ ...data, practices: [{ ...data.practices[0], attempts: [wrong] }] }),
      false,
    );
});
