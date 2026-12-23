import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { addPaperStep } from '../src/daily-reading.ts';
import { markWord, removeWord } from '../src/practice-words.ts';
import { balance, collectStars, MAX_STAR_WORDS } from '../src/stars.ts';
import type { AppData, Reader } from '../src/types.ts';

const session = (id: string, readerId = 'reader-1', correct = 3) => ({ id, readerId, storyId: 'the-red-kite', completedAt: '2026-12-20T15:00:00.000Z', seconds: 60, correct, total: 3, answers: [0, 0, 0], usedListening: false });
const saved = (word: string, mastered: boolean, readerId = 'reader-1') => ({ word, definition: 'A word.', hint: 'A hint.', readerId, storyId: 'the-red-kite', mastered });
const practice = (word: string, known: boolean) => ({ word, storyId: 'the-red-kite', page: 0, why: 'skipped' as const, date: '2026-12-20', times: 1, known });
const start = (patch: Partial<AppData> = {}, reader: Partial<Reader> = {}): AppData => { const data = createDefaultData(); return { ...data, readers: [{ ...data.readers[0], id: 'reader-1', name: 'Sunny', ...reader }], activeReaderId: 'reader-1', ...patch }; };
const stars = (data: AppData, i = 0) => data.readers[i].stars;

test('finished stories, finished daily sessions and known words each earn one star', () => {
  let data = collectStars(start({ sessions: [session('a'), session('b')], words: [saved('meadow', true), saved('lantern', false)] }, { practiceWords: [practice('kite', true), practice('river', false)] }));
  assert.deepEqual(stars(data), { stories: 2, sessions: 0, words: ['kite', 'meadow'] });
  data = collectStars(addPaperStep(data, 'reader-1'));
  assert.equal(balance(stars(data)), 5);
});

test('answers never change the star for a story', () => {
  assert.equal(balance(stars(collectStars(start({ sessions: [session('a', 'reader-1', 0)] })))), balance(stars(collectStars(start({ sessions: [session('a')] })))));
});

test('no change to the records can take a star away', () => {
  const full = collectStars(start({ sessions: [session('a'), session('b')], words: [saved('meadow', true)] }, { paperSteps: 3, practiceWords: [practice('kite', true)] }));
  const before = stars(full), reader = full.readers[0];
  const later: AppData[] = [
    { ...full, sessions: [] },
    { ...full, words: full.words.map(word => ({ ...word, mastered: false })) },
    { ...full, words: [] },
    { ...full, readers: [{ ...reader, practiceWords: markWord(reader.practiceWords, 'kite', false) }] },
    { ...full, readers: [{ ...reader, practiceWords: removeWord(reader.practiceWords, 'kite') }] },
    { ...full, readers: [{ ...reader, paperSteps: 0 }] },
  ];
  for (const data of later) assert.deepEqual(stars(collectStars(data)), before);
});

test('one word earns one star, wherever it was learned and however it is written', () => {
  const data = collectStars(start({ words: [saved('Kite', true), saved('kite,', true)] }, { practiceWords: [practice('kite', true), practice('“Don’t', true)] }));
  assert.equal(stars(data)!.words.length, 2);
  assert.equal(stars(collectStars({ ...data, words: [saved('KITE', true)] }))!.words.length, 2);
});

test('with nothing new to add, the same data comes back', () => {
  const empty = start();
  assert.equal(collectStars(empty), empty);
  const once = collectStars(start({ sessions: [session('a')] }));
  assert.equal(collectStars(once), once);
});

test('each reader has a separate balance', () => {
  const data = start({ sessions: [session('a'), session('b', 'reader-2'), session('c', 'reader-2')] });
  data.readers.push({ ...data.readers[0], id: 'reader-2', name: 'Kai' });
  const next = collectStars(data);
  assert.deepEqual(next.readers.map(reader => balance(reader.stars)), [1, 2]);
});

test('the balance is valid, survives a save and stops adding words at its limit', () => {
  const words = Array.from({ length: MAX_STAR_WORDS + 5 }, (_, n) => saved('word' + n, true));
  const data = collectStars(start({ words, sessions: [session('a')] }, { paperSteps: Number.MAX_SAFE_INTEGER }));
  assert.equal(stars(data)!.words.length, MAX_STAR_WORDS);
  assert.ok(validateAppData(data));
  const reopened = JSON.parse(JSON.stringify(copyAppData(data))) as AppData;
  assert.ok(validateAppData(reopened));
  assert.deepEqual(stars(reopened), stars(data));
  assert.equal(collectStars(reopened), reopened);
});

test('nothing in the app opens, closes or costs anything because of the balance', () => {
  const src = new URL('../src/', import.meta.url);
  const readers = readdirSync(src).filter(file => /\.tsx?$/.test(file) && /\bbalance\(|reader\.stars|\.stars\b/.test(readFileSync(new URL(file, src), 'utf8')));
  assert.deepEqual(readers.sort(), ['StarCards.tsx', 'data-schema.ts', 'stars.ts']);
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  // `owned` only tells the sight-word finish screen how many stars are new.
  for (const use of app.matchAll(/reader\.stars/g)) assert.match(app.slice(use.index - 8, use.index), /(stars|owned)=\{$/, 'the balance is only shown');
});
