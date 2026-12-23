import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { activities } from '../src/growth.ts';
import { normalize } from '../src/reading-engine.ts';
import { readingSentences } from '../src/reading-flow.ts';
import { bankEntry, bareWord, dropWord, everydayWords, keepWord, MAX_WORDS, OWN_MEANING, quizLine, splitAtWord } from '../src/word-bank.ts';
import type { SavedWord, Story } from '../src/types.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const catalog: Story[] = ['stories.json', 'stories-starting.json', 'stories-growing.json', 'stories-stretching.json'].flatMap(file => JSON.parse(read('src/' + file)));
const everyday = everydayWords(catalog);
const kite = catalog.find(story => story.id === 'the-red-kite')!;
const LINE = 'Then a gust took the kite!';

test('any printed word is kept with its sentence, and a word the story explains keeps that meaning', () => {
  assert.deepEqual(bankEntry('“gust,”', LINE, kite, everyday), { word: 'gust', definition: OWN_MEANING, hint: LINE, sentence: LINE, own: true });
  const known = kite.vocabulary[0], entry = bankEntry(known.word.toUpperCase() + '.', 'A line.', kite, everyday)!;
  assert.deepEqual(entry, { ...known, sentence: 'A line.' });
  assert.equal('own' in entry, false);
  assert.equal(bankEntry('—', LINE, kite, everyday), undefined);
  // Word help can open without a sentence. The story still has one.
  assert.ok(bankEntry(known.word, undefined, kite, everyday)!.sentence!.length > 0);
});

test('the first word of a sentence loses its capital, and a name keeps it', () => {
  assert.equal(bankEntry('Then', LINE, kite, everyday)!.word, 'then');
  for (const name of ['Abuela', 'Nico', 'Antonio']) assert.equal(bankEntry(name, name + ' smiled.', kite, everyday)!.word, name);
  assert.equal(bankEntry('I', 'I see it.', kite, everyday)!.word, 'I');
  assert.equal(bareWord('(“warm-up!”)'), 'warm-up');
});

test('keeping a word twice changes nothing, and an older saved word gains its sentence', () => {
  const entry = bankEntry('gust', LINE, kite, everyday)!;
  const once = keepWord([], entry, 'reader-1', kite.id);
  assert.equal(keepWord(once, entry, 'reader-1', kite.id), once);
  assert.equal(keepWord(once, entry, 'reader-2', kite.id).length, 2);
  const known = kite.vocabulary[0], old: SavedWord[] = [{ ...known, readerId: 'reader-1', storyId: kite.id, mastered: true }];
  const after = keepWord(old, bankEntry(known.word, 'A line.', kite, everyday)!, 'reader-1', kite.id);
  assert.deepEqual(after, [{ ...old[0], sentence: 'A line.' }]);
  assert.deepEqual(dropWord(keepWord(after, entry, 'reader-2', kite.id), 'reader-1', known.word).map(item => item.readerId), ['reader-2']);
  const full = Array.from({ length: MAX_WORDS }, (_, i): SavedWord => ({ ...known, word: 'word' + i, readerId: 'reader-1', storyId: kite.id, mastered: false }));
  const more = keepWord(full, entry, 'reader-1', kite.id);
  assert.deepEqual([more.length, more[0].word, more.at(-1)!.word], [MAX_WORDS, 'word1', 'gust']);
});

test('every word in every story can be saved, reopened and practiced', () => {
  const data = createDefaultData(), readerId = data.readers[0].id;
  let count = 0;
  for (const story of catalog) {
    let words: SavedWord[] = [];
    for (const page of story.paragraphs) for (const sentence of readingSentences(page)) for (const token of sentence.split(/\s+/u)) {
      const entry = bankEntry(token, sentence, story, everyday);
      if (!entry) { assert.equal(normalize(token), '', token); continue; }
      words = keepWord(words, entry, readerId, story.id);
      count++;
    }
    const saved = { ...data, words };
    assert.ok(validateAppData(saved), story.id);
    assert.deepEqual(copyAppData(JSON.parse(JSON.stringify(saved))).words, words);
    for (const item of words) {
      assert.ok(item.sentence && splitAtWord(item.sentence, item.word).length > 1, item.word);
      if (item.own) { assert.ok(quizLine(item).includes('____')); assert.equal(splitAtWord(quizLine(item), item.word).length, 1, quizLine(item)); }
    }
  }
  assert.ok(count > 9_000, String(count));
});

test('my word quiz practices the reader’s own words in their sentences', () => {
  const lines = { gust: 'We felt a gust today.', kite: 'The red kite flew.', park: 'They walked to the park.' };
  const words = [...Object.entries(lines).map(([word, line]) => ({ ...bankEntry(word, line, kite, everyday)!, readerId: 'reader-1', storyId: kite.id, mastered: word === 'park' })),
    { ...kite.vocabulary[0], readerId: 'reader-1', storyId: kite.id, mastered: false }];
  const rounds = activities('review', words, () => .4);
  assert.deepEqual(rounds.map(item => item.answer), ['gust', 'kite', kite.vocabulary[0].word]);
  assert.equal(rounds[0].display, 'We felt a ____ today.');
  assert.deepEqual(rounds[0].own, { storyId: kite.id, sentence: lines.gust });
  assert.equal(rounds[2].display, kite.vocabulary[0].definition);
  assert.equal(rounds[2].own, undefined);
  for (const item of rounds) { assert.equal(item.options.length, 3); assert.ok(item.options.includes(item.answer)); assert.equal(item.prompt, 'Which saved word fits?'); }
  assert.equal(activities('review', words.slice(0, 1)).length, 0);
  // Two words that both fit the same line are never offered against each other.
  const twins = ['gust', 'bird'].map(word => ({ ...bankEntry(word, `We saw a ${word} today.`, kite, everyday)!, readerId: 'reader-1', storyId: kite.id, mastered: false }));
  assert.equal(activities('review', twins).length, 0);
});

test('a long family-story page keeps only the part around the word', () => {
  const page = 'We walked and walked '.repeat(80) + 'to the old lighthouse ' + 'and sang a song '.repeat(80);
  const entry = bankEntry('lighthouse', page, { paragraphs: [page], vocabulary: [] }, everyday)!;
  assert.ok(entry.sentence!.length <= 320, String(entry.sentence!.length));
  assert.ok(entry.sentence!.startsWith('… ') && entry.sentence!.endsWith(' …') && entry.sentence!.includes('old lighthouse and'));
});

test('a word is found whole, whatever is around it', () => {
  assert.deepEqual(splitAtWord('“Cat!” said the cat-lover. Concatenate a cat.', 'cat'), ['“', 'Cat', '!” said the ', 'cat', '-lover. Concatenate a ', 'cat', '.']);
  assert.deepEqual(splitAtWord('Joël’s bike', 'Joël’s'), ['', 'Joël’s', ' bike']);
});

test('press and hold works on every word, and word help can save any word too', () => {
  assert.match(read('src/ReaderScreen.tsx'), /\{\.\.\.hold\.props\(i\)\} onPress=\{\(\) => \{ if \(busy \|\| hold\.justHeld\(\)\) return;/);
  assert.match(read('src/WordBank.tsx'), /Platform\.OS !== 'web' \? \{ onLongPress: \(\) => save\(index\) \}/);
  assert.match(read('src/WordSheet.tsx'), /\{!saved\s+\? <Button label="Save word"/);
});
