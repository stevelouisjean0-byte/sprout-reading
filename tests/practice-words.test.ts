import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { garden } from '../src/growth.ts';
import { buildLearningPlan, getWeeklySummary } from '../src/learning-plan.ts';
import { collectStars } from '../src/stars.ts';
import { collectWords, lineFor, markWord, MAX_PRACTICE_WORDS, reasonText, removeWord, toPractice, validPracticeWords } from '../src/practice-words.ts';
import { smallGroups } from '../src/small-groups.ts';

const source = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const place = { storyId: 'the-red-kite', page: 1 };
const day = (n: number) => new Date(2026, 11, n, 9);

test('words join the list once, newest first, with a count and the latest reason', () => {
  let list = collectWords(undefined, [{ word: 'meadow', why: 'paused' }, { word: 'gust', why: 'skipped' }], place, day(20));
  assert.deepEqual(list.map(w => w.word), ['gust', 'meadow']);
  list = collectWords(list, [{ word: 'Meadow', why: 'changed' }], { storyId: 'the-busy-bee', page: 3 }, day(22));
  assert.deepEqual(list[0], { word: 'Meadow', storyId: 'the-busy-bee', page: 3, why: 'changed', date: '2026-12-22', times: 2 });
  assert.equal(list.length, 2);
  assert.ok(validPracticeWords(list));
  const before = structuredClone(list);
  collectWords(list, [], place);
  assert.deepEqual(list, before);
});

test('a reader can mark a word, change their mind, and meet it again', () => {
  const list = collectWords(undefined, [{ word: 'meadow', why: 'paused' }, { word: 'gust', why: 'skipped' }], place, day(20));
  const marked = markWord(list, 'meadow', true);
  assert.deepEqual(toPractice(marked).map(w => w.word), ['gust']);
  assert.deepEqual(toPractice(markWord(marked, 'meadow', false)).length, 2);
  const again = collectWords(marked, [{ word: 'meadow', why: 'skipped' }], place, day(21));
  assert.deepEqual([again[0].word, again[0].known, again[0].times], ['meadow', undefined, 2]);
  assert.deepEqual(removeWord(list, 'GUST').map(w => w.word), ['meadow']);
  assert.deepEqual([markWord(undefined, 'a', true), removeWord(undefined, 'a'), toPractice(undefined)], [[], [], []]);
});

test('the oldest words leave a full list, and the save stays valid', () => {
  let list = collectWords(undefined, Array.from({ length: MAX_PRACTICE_WORDS + 25 }, (_, i) => ({ word: 'word' + i, why: 'skipped' as const })), place);
  assert.equal(list.length, MAX_PRACTICE_WORDS);
  assert.equal(list[0].word, 'word' + (MAX_PRACTICE_WORDS + 24));
  const data = createDefaultData();
  data.readers[0].practiceWords = list;
  assert.ok(validateAppData(copyAppData(data)));
});

test('a word is shown in its own line, even if its page has moved', () => {
  const pages = ['Rain fell. The warm-up was short.', 'Nico ran. A gust took the kite!'];
  const item = (word: string, page: number) => ({ word, storyId: 'x', page, why: 'skipped', date: '2026-12-20', times: 1 }) as const;
  assert.equal(lineFor(item('gust', 1), pages), 'A gust took the kite!');
  assert.equal(lineFor(item('gust', 0), pages), 'A gust took the kite!');
  assert.equal(lineFor(item('warm-up', 0), pages), 'The warm-up was short.');
  assert.equal(lineFor(item('up', 0), pages), 'The warm-up was short.');
  assert.equal(lineFor(item('gone', 0), pages), undefined);
  assert.equal(lineFor(item('gone', 0), undefined), undefined);
});

test('practice words change no score, plan, garden, group or export', () => {
  const plain = createDefaultData(), listed = createDefaultData();
  plain.readers.push({ ...plain.readers[0], id: 'reader-2', name: 'Kai' });
  listed.readers.push({ ...listed.readers[0], id: 'reader-2', name: 'Kai' });
  listed.readers[0].practiceWords = collectWords(undefined, [{ word: 'meadow', why: 'changed' }, { word: 'gust', why: 'skipped' }], place);
  const story = JSON.parse(source('src/stories-starting.json'))[0];
  const now = day(23);
  const results = [plain, listed].map(data => ({
    plan: buildLearningPlan([story], data.readers[0].level, data.sessions, data.practices ?? []),
    week: getWeeklySummary(data.sessions, 0, now),
    garden: garden(data.sessions, data.practices ?? [], data.words, data.readers[0].paperSteps),
    groups: { ...smallGroups(data.readers, data.practices ?? [], 3, 5, now) },
  }));
  assert.equal(JSON.stringify(results[1].plan), JSON.stringify(results[0].plan));
  assert.deepEqual(results[1].week, results[0].week);
  assert.deepEqual(results[1].garden, results[0].garden);
  const names = (value: unknown) => JSON.stringify(value).replace(/"practiceWords":\[.*?\],?/g, '');
  assert.equal(names(results[1].groups), names(results[0].groups));

  // A word offered for practice earns nothing and costs nothing. Only the reader's own "I can read it" adds a star.
  assert.equal(collectStars(listed), listed);
  const earned = collectStars({ ...listed, readers: listed.readers.map((r, i) => i ? r : { ...r, practiceWords: markWord(r.practiceWords, 'gust', true) }) });
  assert.deepEqual(earned.readers[0].stars?.words, ['gust']);
  const offered = { ...earned, readers: earned.readers.map((r, i) => i ? r : { ...r, practiceWords: collectWords(r.practiceWords, [{ word: 'gust', why: 'skipped' }], place) }) };
  assert.equal(collectStars(offered), offered);

  // Only the page, the list, the report, the grown-up profile, the stars and the save may know about these words.
  // The profile reads them for a grown-up and keeps them last: see docs/INSTRUCTIONAL-PROFILE.md.
  const allowed = ['ParentPanel.tsx', 'PracticeWords.tsx', 'ReaderScreen.tsx', 'data-schema.ts', 'instructional-profile.ts', 'practice-words.ts', 'stars.ts', 'types.ts'];
  for (const file of readdirSync(new URL('../src/', import.meta.url)).filter(name => /\.tsx?$/.test(name) && !allowed.includes(name))) {
    assert.doesNotMatch(source('src/' + file), /practiceWords|collectWords|onPracticeWords/, file);
  }
  const panel = source('src/ParentPanel.tsx');
  assert.doesNotMatch(panel.slice(panel.indexOf('export function createProgressCsv'), panel.indexOf('export function ParentPanel(')), /practiceWords/);
});

test('no words on the page, in the list or in the report call a reading wrong', () => {
  const screens = source('src/ReadWithMe.tsx') + source('src/PracticeWords.tsx') + Object.values(reasonText).join(' ');
  const visible = [...screens.matchAll(/>([^<>{}]+)<|'([^'\n]{12,})'|label="([^"]+)"/g)].map(match => match[1] ?? match[2] ?? match[3]).join(' ');
  assert.doesNotMatch(visible, /\b(wrong|incorrect|error|failed|mistaken|behind|accuracy|percent|per minute|red)\b|%/i);
  assert.match(visible, /It is not a score/);
});

test('Read With Me keeps speech on the device and never opens in a browser', () => {
  assert.equal(createDefaultData().readers[0].readWithMe, undefined, 'a grown-up has not turned it off');
  const hook = source('src/useReadingVoice.ts');
  const start = hook.slice(hook.indexOf('const start = useCallback'));
  assert.ok(start.indexOf('if (follow && !listensOnDevice()) return stopped();') < start.indexOf('makeSession('), 'checked before the microphone opens');
  assert.match(hook, /follow \? \{ requiresOnDeviceRecognition: true/);
  assert.match(hook, /recordingOptions: \{ persist: false \}/);
  assert.match(source('src/ReaderScreen.tsx'), /const together = withMe && showListening;/);
  for (const file of ['src/read-with-me.ts', 'src/word-sounds.ts', 'src/practice-words.ts', 'src/ReadWithMe.tsx', 'src/PracticeWords.tsx']) {
    assert.doesNotMatch(source(file), /console\.|AsyncStorage|localStorage|fetch\(/, file);
  }
});
