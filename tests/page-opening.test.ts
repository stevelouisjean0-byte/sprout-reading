import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { clueLine } from '../src/coach.ts';
import { gap, lessons, nextRound, type Game } from '../src/games.ts';
import { activities, firstClue, topics, type Topic } from '../src/growth.ts';
import { getPracticeQuestions } from '../src/phonics-content.ts';
import { PICTURE_SHAPE, pictureSize } from '../src/reading-flow.ts';
import { scrollFor } from '../src/scroll-for.ts';
import type { Level, Story } from '../src/types.ts';
import { lessons as path, spelling } from '../src/word-path.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const storyCatalog = ['stories', 'stories-starting', 'stories-growing', 'stories-stretching'].flatMap(name => JSON.parse(read(`src/${name}.json`)) as Story[]);
const lines = JSON.parse(read('src/practice-timings.json')) as [string, number, number, number][];
const plain = (text: string) => text.trim().replace(/\s+/gu, ' ').toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const exact = new Set(lines.map(line => line[0])), words = new Set(lines.map(line => plain(line[0])));
const recorded = (spoken: string | string[]) => [spoken].flat().every(part => exact.has(part.trim().replace(/\s+/gu, ' ')) || (!/\s/u.test(part.trim()) && words.has(plain(part))));
const levels: Level[] = ['Starting', 'Growing', 'Stretching'];

test('every page, question and card starts its own sound, once', () => {
  const page = read('src/ReaderScreen.tsx');
  assert.match(page, /if \(!here \|\| waiting \|\| arrived\.current === here\) return;\s+arrived\.current = here;\s+arrive\(\);/);
  assert.match(page, /if \(recording && !alone\) \{ setTurn\('sprout'\); readFrom\(0, true\); \}\s+else if \(hears && micWanted\) listenNow\(\);/);
  assert.match(page, /recordedPrompt\(spokenQuestion\(question\)\), settings\.speechRate, \{ auto: true \}/);
  // One line for the card and one for its answer. Their switches are opposites, so two can never start together.
  const switches = (file: string) => [...read(`src/${file}.tsx`).matchAll(/^\s*useOpeningLine\(voice, .*?, (?:rate|speechRate)(?:, (.+?))?\);$/gms)].map(match => match[1] ?? 'true');
  assert.deepEqual(switches('LearningGames').length, 1);
  assert.deepEqual(switches('WordPath').map(on => /(!+)finished/.exec(on)?.[1]), ['!', '!!']);
  assert.deepEqual(switches('PracticeScreen').map(on => /&& (!?found)$/.exec(on)?.[1] ?? /phase === '(\w+)'/.exec(on)?.[1]), ['intro', '!found', 'found']);
  assert.deepEqual(switches('Workshop').map(on => [/&& (!?done)\b/.exec(on)?.[1], /&& (!?found)\b/.exec(on)?.[1]].join(' ').trim()), ['', '!done !found', '!done found', 'done']);
  assert.match(switches('Workshop')[0], /^!q && /, 'the start page, before any card');
  assert.match(read('src/WordSheet.tsx'), /useEffect\(\(\) => \{ sayWord\(\); \}, \[word\.word\]\);/);
});

test('a screen that starts its own sound never shows an audio problem to a child', () => {
  const hook = read('src/useReadingVoice.ts'), play = hook.slice(hook.indexOf('const playRecording = useCallback'), hook.indexOf('const speak = useCallback'));
  assert.match(play, /const problem = \(text: string\) => options\?\.auto \? '' : text;/);
  assert.equal(play.match(/still stopping/g)?.length, play.match(/problem\('Audio is still stopping/g)?.length);
  assert.match(play, /done\(problem\('Audio couldn’t play/);
  assert.match(play, /if \(whole\) options\?\.ended\?\.\(\);/, 'the reader’s turn follows only a page heard to its end');
});

test('a clue never gives the answer away and always has a recording', () => {
  for (const topic of Object.keys(topics) as Topic[]) for (const item of activities(topic, [], () => .4)) {
    const clue = firstClue(item);
    assert.ok(clue.length > 12, topic);
    if (/^\d+$/.test(item.answer)) assert.doesNotMatch(clue, new RegExp(`(to|is|make|reach) ${item.answer}\\b`), clue);
    if (item.book) assert.doesNotMatch(clue, new RegExp(`\\b${item.book.word}\\b`));
  }
  for (const level of levels) for (const game of ['alphabet', 'counting', 'sight', 'builder'] as Game[]) for (const item of lessons(game, storyCatalog, level)) for (const harder of [false, true]) {
    const line = clueLine(game, item, harder);
    assert.ok(recorded(line.spoken), `${game} ${item.word}: ${line.spoken}`);
    if (game === 'builder') assert.ok(!line.text.toLowerCase().includes((harder ? item.word : item.hint).toLowerCase()) || gap(item) === item.example, line.text);
    if (game === 'counting') assert.doesNotMatch(line.text, /\b\d+\b/);
  }
});

test('every card in the games opens with a recorded line, and a round ends with its words', () => {
  for (const level of levels) for (const game of ['alphabet', 'counting', 'sight', 'builder'] as Game[]) {
    const pool = lessons(game, storyCatalog, level);
    for (const item of pool) assert.ok(recorded(item.word), `${game} ${item.word}`);
    assert.equal(nextRound(pool, [], game, () => .3).length, 5);
  }
});

test('practice questions, number rounds and word lessons all open with a recorded line', () => {
  for (const level of levels) {
    for (const question of getPracticeQuestions('phonics', level)) assert.ok(question.kind === 'phonics' && recorded([question.prompt, question.word]), question.id);
    for (const question of getPracticeQuestions('vocabulary', level)) assert.ok(question.kind === 'vocabulary' && recorded(`${question.context} ${question.prompt}`), question.id);
    for (const question of getPracticeQuestions('sentences', level)) assert.ok(recorded(question.prompt), question.id);
  }
  const directions = [...read('src/WordPath.tsx').matchAll(/^  (?:model|build|spell|read): '([^']+)',$/gm)].map(match => match[1]).slice(0, 4);
  assert.equal(directions.length, 4);
  for (const line of directions) assert.ok(recorded(line), line);
  for (const lesson of path) {
    for (const word of [lesson.model, lesson.guide, ...lesson.forms.map(form => form.target)]) assert.ok(recorded(spelling(word)), word);
    for (const form of lesson.forms) assert.ok(recorded(form.passage), form.target);
  }
});

test('a story picture keeps its shape on every screen and leaves room for the words', () => {
  for (const width of [288, 339, 354, 390, 680]) for (const height of [320, 568, 667, 844, 932, 1180]) for (const lineCount of [2, 5, 9, 14, 30]) {
    const size = pictureSize({ width, height, lines: lineCount, lineHeight: 44 });
    assert.ok(Math.abs(size.width / size.height - PICTURE_SHAPE) < .02, JSON.stringify({ width, height, lineCount, size }));
    assert.ok(size.width <= width + 1 && size.height >= 80, JSON.stringify({ width, height, lineCount, size }));
  }
  const short = pictureSize({ width: 354, height: 844, lines: 3, lineHeight: 44 }), long = pictureSize({ width: 354, height: 844, lines: 12, lineHeight: 44 });
  assert.ok(short.height > long.height, 'long pages give the room to the words');
});

test('the page moves only when the line being read is out of sight', () => {
  assert.equal(scrollFor(100, 144, 0, 400), undefined, 'already showing');
  assert.equal(scrollFor(390, 434, 0, 400), 310, 'below the page: the line moves near the top');
  assert.equal(scrollFor(20, 64, 200, 400), 0, 'above the page');
  assert.equal(scrollFor(600, 644, 0, 0), undefined, 'nothing is measured yet');
  for (let top = 0; top < 2000; top += 44) { const y = scrollFor(top, top + 44, 0, 210); if (y !== undefined) assert.equal(scrollFor(top, top + 44, y, 210), undefined, 'one move is enough'); }
});
