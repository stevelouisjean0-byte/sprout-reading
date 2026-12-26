import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { letterArt } from '../src/letter-art.ts';
import { vocabularyChoices } from '../src/vocabulary-choices.ts';
import { cardName, games, lessons, nextRound, progress, gap, type Game } from '../src/games.ts';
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
  assert.deepEqual(cards.map(x => x.example), Object.keys(letterArt));
  assert.equal(new Set(Object.values(letterArt).map(v => JSON.stringify(v))).size, 26);
  for (const card of cards) {
    assert.equal(card.word, card.example[0].toUpperCase());
    assert.ok(letterArt[card.example].length >= 3);
    for (const part of letterArt[card.example]) {
      assert.ok(part.d.startsWith('M') && !/NaN|undefined/.test(part.d),card.example);
    }
  }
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

test('every vocabulary question uses reviewed contrasts without answering itself', () => {
  for (const level of ['Starting', 'Growing', 'Stretching'] as const) {
    const pool = lessons('builder', catalog, level);
    assert.deepEqual(new Set(vocabularyChoices[level].keys()), new Set(pool.map(x => x.word)));
    for (const item of pool) {
      const allowed = item.contrasts!;
      assert.ok(allowed.length >= 2, item.word);
      assert.ok(!allowed.includes(item.word));
      for (const other of allowed) {
        assert.ok(vocabularyChoices[level].get(other)?.includes(item.word), other);
        assert.doesNotMatch(item.hint, new RegExp('\\b' + other + '\\b', 'i'));
      }
      const first = [item, ...pool.filter(x => x.key !== item.key)];
      for (const harder of [false, true]) {
        const attempts = harder ? first.map(x => ({key:x.key, right:true})) : [];
        const round = nextRound(first, [result('builder', attempts)], 'builder', () => .5);
        const q = round.find(x => x.item.key === item.key)!;
        assert.equal(q.harder, harder);
        assert.equal(new Set(q.choices).size,3);
        for (const option of q.choices.filter(c => c !== q.answer)) {
          assert.ok(pool.some(x => allowed.includes(x.word) && option === (harder ? x.word : x.hint)), option);
        }
      }
    }
  }
});

test('ambiguous pairs stay apart in both directions', () => {
  for (const [a,b] of [['path','bend'],['break','pause'],['tug','force'],['mend','repair'],
    ['shadow','shade'],['observation','observations'],['draft','prototype'],['route','access']]) {
    for (const groups of Object.values(vocabularyChoices)) {
      assert.ok(!groups.get(a)?.includes(b) && !groups.get(b)?.includes(a));
    }
  }
});

test('a game card says the words printed on it, in their order, before its stars', () => {
  const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  for (const key of Object.keys(games) as Game[]) {
    const { title, hint } = games[key];
    const line = 'Kindergarten · ELA.K.F.1.3';
    const name = cardName(games[key], line, 0);
    // The card prints the title, the hint and the grade line. The wider card prints Play as well.
    assert.ok(words(name).includes(words(`${title} ${hint} ${line} Play`)), name);
    assert.match(name, /0 stars\.$/);
  }
  assert.match(cardName(games.alphabet, 'Kindergarten', 1), /1 star\.$/);
});
