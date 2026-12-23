import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { clueLine } from '../src/coach.ts';
import { gap, lessons, type Game } from '../src/games.ts';
import { activities, firstClue, topics, type Topic } from '../src/growth.ts';
import type { Level, Story } from '../src/types.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const storyCatalog = ['stories', 'stories-starting', 'stories-growing', 'stories-stretching'].flatMap(name => JSON.parse(read(`src/${name}.json`)) as Story[]);
const lines = JSON.parse(read('src/practice-timings.json')) as [string, number, number, number][];
const plain = (text: string) => text.trim().replace(/\s+/gu, ' ').toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const exact = new Set(lines.map(line => line[0])), words = new Set(lines.map(line => plain(line[0])));
const recorded = (spoken: string | string[]) => [spoken].flat().every(part => exact.has(part.trim().replace(/\s+/gu, ' ')) || (!/\s/u.test(part.trim()) && words.has(plain(part))));
const levels: Level[] = ['Starting', 'Growing', 'Stretching'];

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
