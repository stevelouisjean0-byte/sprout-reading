import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyAppData, createDefaultData, grades, validateAppData } from '../src/data-schema.ts';
import { MAX_PRACTICE_WORDS } from '../src/practice-words.ts';
import { MAX_STORED_LENGTH } from '../src/progress-storage.ts';
import { MAX_SIGHT_SETS } from '../src/sight-sets.ts';
import { MAX_STAR_WORDS } from '../src/stars.ts';
import type { AppData, Reader, SavedWord } from '../src/types.ts';

const practice = { word: 'meadow', storyId: 'the-red-kite', page: 2, why: 'paused', date: '2026-12-23', times: 1 } as const;
const set = { words: ['the', 'and', 'you'], completedAt: '2026-12-23T15:00:00.000Z' };
const extras: Partial<Reader> = {
  grade: '2', readWithMe: true, practiceWords: [{ ...practice }, { ...practice, word: 'warm-up', known: false }],
  sightSets: [set], stars: { stories: 3, sessions: 1, words: ['meadow', 'the'] },
};
const own: SavedWord = { readerId: 'reader-1', storyId: 'the-red-kite', word: 'gust', definition: 'A word you chose.', hint: 'A gust took it.', mastered: false, sentence: 'A gust took the kite.', own: true };

function save(patch: Partial<Reader> = {}, words: SavedWord[] = []): AppData {
  const data = createDefaultData();
  Object.assign(data.readers[0], structuredClone(patch));
  data.words = structuredClone(words);
  return data;
}

test('every new field survives a save, and each reader keeps their own copy', () => {
  const data = save(extras, [own]);
  assert.ok(validateAppData(data));
  const copy = copyAppData(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(copy, data);
  copy.readers[0].practiceWords![0].word = 'changed';
  copy.readers[0].stars!.words.push('changed');
  copy.readers[0].sightSets![0].words.push('changed');
  const again = copyAppData(data);
  again.readers[0].stars!.words.push('changed');
  again.readers[0].sightSets![0].words.push('changed');
  assert.deepEqual(data, save(extras, [own]));
});

test('older saves gain nothing until a feature writes to them', () => {
  const data = save({}, [{ readerId: 'reader-1', storyId: 'a', word: 'garden', definition: 'A place.', hint: 'Look.', mastered: true }]);
  const copy = copyAppData(data);
  assert.deepEqual(copy, data);
  for (const key of ['grade', 'readWithMe', 'practiceWords', 'sightSets', 'stars']) assert.equal(key in copy.readers[0], false, key);
  for (const key of ['sentence', 'own']) assert.equal(key in copy.words[0], false, key);
});

test('damaged values are refused instead of quietly repaired', () => {
  const bad: Partial<Record<keyof Reader, unknown[]>> = {
    grade: ['', '6', 'k', 2, 'Grade 2', null],
    readWithMe: [1, 'yes', null],
    practiceWords: [{}, 'meadow', null, ...[{ word: '' }, { word: 'a\nb' }, { word: 'x'.repeat(81) }, { storyId: '' }, { page: -1 }, { page: 1.5 },
      { why: 'wrong' }, { date: '2026-02-30' }, { date: 'today' }, { times: 0 }, { times: 1.5 }, { known: 'yes' }].map(patch => [{ ...practice, ...patch }]),
      Array.from({ length: MAX_PRACTICE_WORDS + 1 }, () => practice)],
    sightSets: [{}, null, [null], [{ ...set, words: [] }], [{ ...set, words: ['one', 'two', 'four', 'five', 'six', 'ten'] }], [{ ...set, words: ['The'] }],
      [{ ...set, completedAt: 'soon' }], Array.from({ length: MAX_SIGHT_SETS + 1 }, () => set)],
    stars: [null, 4, [], { stories: 1, sessions: 1 }, { stories: -1, sessions: 0, words: [] }, { stories: .5, sessions: 0, words: [] },
      { stories: 1, sessions: 0, words: ['two words'] }, { stories: 1, sessions: 0, words: ['the', 'the'] },
      { stories: 1, sessions: 0, words: Array.from({ length: MAX_STAR_WORDS + 1 }, (_, i) => 'word' + i) }],
  };
  for (const [key, values] of Object.entries(bad)) for (const value of values) {
    assert.equal(validateAppData(save({ [key]: value } as Partial<Reader>)), false, key + ' ' + JSON.stringify(value)?.slice(0, 90));
  }
  for (const patch of [{ sentence: '' }, { sentence: 4 }, { sentence: 'x'.repeat(1001) }, { own: 'yes' }]) {
    assert.equal(validateAppData(save({}, [{ ...own, ...patch } as SavedWord])), false, JSON.stringify(patch).slice(0, 60));
  }
  for (const grade of grades) assert.ok(validateAppData(save({ grade })), grade);
});

test('speech text and other extras never reach the saved copy', () => {
  const data = save({ ...extras, practiceWords: [{ ...practice, said: 'middle' } as never], stars: { ...extras.stars!, spent: 2 } as never,
    sightSets: [{ ...set, missed: ['and'] } as never] }, [{ ...own, said: 'guest' } as never]);
  assert.ok(validateAppData(data));
  assert.doesNotMatch(JSON.stringify(copyAppData(data)), /said|middle|spent|missed|guest/);
});

test('eight readers with full lists leave plenty of room in the save', () => {
  const data = createDefaultData();
  data.readers = Array.from({ length: 8 }, (_, i) => ({ ...data.readers[0], id: 'reader-' + (i + 1),
    practiceWords: Array.from({ length: MAX_PRACTICE_WORDS }, (_, n) => ({ ...practice, word: 'neighborhood' + n, storyId: 'the-great-paper-plane-test' })),
    sightSets: Array.from({ length: MAX_SIGHT_SETS }, () => ({ ...set, words: ['there', 'where', 'what', 'said', 'will'] })),
    stars: { stories: 900, sessions: 900, words: Array.from({ length: MAX_STAR_WORDS }, (_, n) => 'wonder' + n) } }));
  assert.ok(validateAppData(data));
  assert.ok(JSON.stringify(copyAppData(data)).length < MAX_STORED_LENGTH / 2);
});
