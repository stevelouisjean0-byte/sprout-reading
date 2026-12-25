import assert from 'node:assert/strict';
import test from 'node:test';
import { allGrades, benchmarksOf, bookTopics, exerciseBenchmark, gradeOf, topicOf, topicOrder } from '../src/book-labels.ts';
import { readFileSync } from 'node:fs';
import type { Story } from '../src/types.ts';
import { games } from '../src/games.ts';
import { topics } from '../src/growth.ts';
import { practiceActivities } from '../src/phonics-content.ts';

const json = (file: string) => JSON.parse(readFileSync(new URL('../src/' + file, import.meta.url), 'utf8'));
const about = new Map(json('catalog-expansion.json').map((item: Story) => [item.id, item.genre]));
const storyCatalog: Story[] = ['stories.json', 'stories-starting.json', 'stories-growing.json', 'stories-stretching.json'].flatMap(json).map((story: Story) => ({ ...story, genre: story.genre ?? about.get(story.id) }) as Story);

const range = { Starting: ['K', '1', '2'], Growing: ['2', '3', '4'], Stretching: ['4', '5'] };

test('every book shows a grade, a topic and standards for that same grade', () => {
  assert.equal(storyCatalog.length, 61);
  for (const story of storyCatalog) {
    const grade = gradeOf(story);
    assert.ok(grade && range[story.level].includes(grade), `${story.id} ${grade}`);
    assert.notEqual(topicOf(story), 'Family stories', story.category);
    const codes = benchmarksOf(story);
    assert.ok(codes.length >= 2);
    for (const code of codes) assert.match(code, new RegExp(`^ELA\\.${grade}\\.(R\\.[12]\\.[12]|V\\.1\\.[23])$`), story.id);
    if (!story.benchmarks) assert.ok(codes[0].endsWith(story.genre === 'Nonfiction' ? 'R.2.2' : 'R.1.1'), story.id);
  }
  for (const grade of allGrades) assert.ok(storyCatalog.some(story => gradeOf(story) === grade), grade);
  for (const topic of Object.keys(bookTopics)) assert.ok(storyCatalog.filter(story => topicOf(story) === topic).length >= 5, topic);
  assert.equal(topicOrder.at(-1), 'Family stories');
});

test('a family story has no grade, and every exercise names one Florida standard', () => {
  const own = { id: 'custom-1', category: 'Our stories' };
  assert.deepEqual([gradeOf(own), benchmarksOf(own), topicOf(own)], [undefined, [], 'Family stories']);
  for (const id of [...Object.keys(games), ...Object.keys(topics), ...practiceActivities.map(item => item.id), 'path'])
    for (const level of ['Starting', 'Growing', 'Stretching'] as const) assert.match(exerciseBenchmark(id, level), /^(ELA|MA)\.[K123]\.[A-Z]+\.\d\.\d$/, id);
});
