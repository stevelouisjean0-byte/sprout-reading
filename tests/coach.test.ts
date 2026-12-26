import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import test from 'node:test';
import { clueLine, coachFor, gameLine, roundLines, coachLines, praise, right, tryAgain, why, guide, steps } from '../src/coach.ts';
import { soundKey } from '../src/letter-sounds.ts';
import { againLines } from '../src/tries.ts';
import { buildLines, lessons as path, trayFor } from '../src/word-path.ts';
import { games, lessons, nextRound, type Game } from '../src/games.ts';
import { activities, topics, type Topic } from '../src/growth.ts';
import { practiceActivities, practiceQuestions } from '../src/phonics-content.ts';
import type { Story } from '../src/types.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const src = new URL('../src/', import.meta.url);
const compact = (text: string) => text.trim().replace(/\s+/gu, ' ');
const plain = (text: string) => compact(text).toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const rows = JSON.parse(read('src/practice-timings.json')) as [string, number, number, number][];
const clips = new Set(rows.map(row => row[0])), words = new Set(rows.filter(row => !/\s/u.test(row[0])).map(row => plain(row[0])));
// The same lookup the app uses in spoken-library.ts.
const recorded = (line: string | string[]) => [line].flat().every(part => clips.has(compact(part)) || words.has(plain(part)));
const catalog: Story[] = ['stories.json', 'stories-starting.json', 'stories-growing.json', 'stories-stretching.json'].flatMap(file => JSON.parse(read('src/' + file)));

test('every practice activity has Milo, Luna or Bibi as its coach', () => {
  for (const id of [...Object.keys(games), ...Object.keys(topics), ...practiceActivities.map(a => a.id), 'path', 'words', 'paper']) {
    assert.ok(['Milo', 'Luna', 'Bibi'].includes(coachFor[id as keyof typeof coachFor]), id);
  }
  for (const name of ['milo', 'luna', 'bibi']) {
    const size = statSync(new URL(`../assets/illustrations/coach-${name}.jpg`, import.meta.url)).size;
    assert.ok(size > 5_000 && size < 60_000, name);
  }
});

test('every practice-game card has a recorded direction that begins with or contains its bubble', () => {
  let cards = 0;
  for (const game of Object.keys(games) as Game[]) for (const level of ['Starting', 'Growing', 'Stretching'] as const) {
    const pool = lessons(game, catalog, level);
    for (const item of pool) for (const known of [false, true]) {
      const history = known ? [{ activity: game, attempts: [{ key: item.key, right: true }] }] : [];
      const [question] = nextRound([item, ...pool.filter(other => other !== item)].slice(0, 6), history as never, game, () => .5).filter(q => q.item === item);
      if (!question) continue;
      for (const turn of ['learn', 'try'] as const) {
        const line = gameLine(game, item, question.prompt, turn, question.harder);
        assert.ok(recorded(line.spoken), JSON.stringify(line.spoken));
        assert.ok([line.spoken].flat().join(' ').includes(line.text), line.text);
        if (line.mark) assert.match(line.text, new RegExp(`\\b${line.mark}\\b`, 'i'));
        cards++;
      }
    }
  }
  assert.ok(cards > 1_000, String(cards));
});

test('round starts, sentence clues and word lessons can be heard', () => {
  for (const topic of Object.keys(roundLines) as (keyof typeof roundLines)[]) {
    assert.ok(recorded(roundLines[topic]), topic);
    if (topic !== 'review') for (const question of activities(topic as Topic)) assert.equal(question.prompt, roundLines[topic]);
  }
  for (const question of practiceQuestions) if (question.kind === 'sentences') assert.ok(recorded(question.prompt), question.prompt);
  const path = read('src/WordPath.tsx');
  const steps = [...path.slice(path.indexOf('const instructions = {'), path.indexOf('function useWordClock')).matchAll(/: '([^']+)'/g)].map(match => match[1]);
  assert.equal(steps.length, 8);
  for (const step of steps) assert.ok(recorded(step), step);
});

test('the owner’s list holds exactly the directions that have no recording', () => {
  const list = [...read('docs/COACH-LINES.md').matchAll(/^\| ([^|]+) \| (?:Milo|Luna|Bibi) \|/gm)].map(match => match[1]);
  assert.deepEqual(list.sort(), Object.values(coachLines).filter(line => !recorded(line)).sort());
  assert.match(read('src/CoachBubble.tsx'), /voice && recorded\.length > 0 && <Pressable/);
});

test('every clue, cheer and finish can be heard, in kind words', () => {
  const lines = [...Object.values(praise), ...Object.values(buildLines), tryAgain, againLines.found, againLines.clue, againLines.show];
  for (const line of lines) {
    assert.ok(recorded(line), line);
    assert.doesNotMatch(line, /wrong|incorrect|fail|mistake|missed|oops|sorry|bad/i);
  }
  // A finish screen says its line instead of ending in silence.
  for (const [file, line] of [['LearningGames', 'praise.round'], ['PracticeScreen', 'againLines.found'], ['Workshop', 'praise.finished'], ['SightAloud', 'praise.set'], ['ReaderScreen', 'praise.story'], ['StarCards', 'praise.star'], ['WordPath', 'againLines.found']])
    assert.ok(read(`src/${file}.tsx`).includes(line), file);
});

test('a miss always says Try again, and a right answer always says Great job', () => {
  assert.equal(right, 'Great job!');
  assert.equal(againLines.found, right); assert.equal(buildLines.right, right);
  for (const line of [againLines.clue, againLines.show, buildLines.first, buildLines.next, buildLines.again, coachLines.aloudAgain]) assert.match(line, /^Try again\. /);
  for (const game of ['alphabet', 'counting', 'sight', 'builder'] as const) for (const item of lessons(game, catalog, 'Starting')) for (const harder of [false, true]) {
    const clue = clueLine(game, item, harder);
    assert.match(clue.text, /^Try again\. /); assert.equal([clue.spoken].flat()[0], tryAgain);
  }
  // Both are spoken, not only shown, in every place that asks a question.
  assert.match(read('src/ReaderScreen.tsx'), /say\(helpFor\(next\) === 'show' \? againLines\.show : \[againLine, whyNot\.story\], clue\(\)\)/);
  assert.match(read('src/ReaderScreen.tsx'), /say\(againLines\.found, clue\(\)\)/);
  assert.match(read('src/LearningGames.tsx'), /answered \? \[againLines\.found,/);
  assert.match(read('src/PracticeScreen.tsx'), /\[againLines\.found, `/);
  assert.match(read('src/Workshop.tsx'), /const cheer = againLines\.found;/);
  assert.match(read('src/WordPath.tsx'), /'found ' \+ key, againLines\.found/);
  assert.match(read('src/SightAloud.tsx'), /moment === 'heard' \? right/);
});

test('every letter tile and sound box in the word lessons has its own sound', () => {
  const tiles = new Set<string>();
  for (const lesson of path) for (const word of [lesson.model, lesson.guide, ...lesson.forms.map(form => form.target)]) {
    for (const tile of word.split('.')) tiles.add(tile);
    for (let turn = 0; turn < 40; turn++) for (const tile of trayFor(word)) tiles.add(tile);
  }
  assert.equal(tiles.size, 28, [...tiles].sort().join(' '));
  const sounds = new Map(rows.filter(row => row[0].startsWith('sound:')).map(row => [row[0], row[3] - row[2]]));
  for (const tile of tiles) assert.ok(sounds.has(soundKey(tile)), tile);
  assert.equal(sounds.size, new Set([...tiles].map(soundKey)).size, 'no sound is left over');
  for (const [key, length] of sounds) assert.ok(length > 250 && length < 900, `${key} ${length}`);
  assert.equal(soundKey('c'), soundKey('ck'), 'one sound, two spellings');
});

test('the plant stays in the garden and never coaches', () => {
  for (const file of readdirSync(src).filter(name => /\.tsx$/.test(name) && name !== 'Garden.tsx')) {
    assert.doesNotMatch(read('src/' + file), /<HappyBuddy[^>]*\/>/, file);
    if (file !== 'ui.tsx') assert.doesNotMatch(read('src/' + file), /<BuddyBadge/, file);
  }
});

test('a child working alone hears what to do and why a choice does not fit', () => {
  for (const line of [...Object.values(why), ...Object.values(guide), ...Object.values(steps).flatMap(step => Object.values(step))]) assert.ok(recorded(line), line);
  for (const line of Object.values(why)) assert.doesNotMatch(line, /\b(wrong|incorrect|mistake|fail)/i);
  for (const game of Object.keys(games) as Game[]) assert.ok(steps[game], game);
  for (const topic of Object.keys(topics) as Topic[]) assert.ok(why[topic], topic);
  // Every answer in the vocabulary game can be heard, for a child who cannot read it yet.
  for (const level of ['Starting', 'Growing', 'Stretching'] as const) for (let i = 0; i < 40; i++)
    for (const card of nextRound(lessons('builder', catalog, level), [], 'builder', Math.random)) for (const option of card.choices) assert.ok(recorded(option), option);
});
