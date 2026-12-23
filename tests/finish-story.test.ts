import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { garden } from '../src/growth.ts';
import { getWeeklySummary } from '../src/learning-plan.ts';
import { addStory, computeStreak } from '../src/reading-engine.ts';
import { readingReport } from '../src/reading-report.ts';
import { shelfStories } from '../src/shelves.ts';
import { balance, collectStars } from '../src/stars.ts';
import type { Session } from '../src/types.ts';

const page = readFileSync(new URL('../src/ReaderScreen.tsx', import.meta.url), 'utf8');

test('a first finished story reaches every counter the same day', () => {
  const first = createDefaultData(), fresh = { ...first, readers: [first.readers[0], { ...first.readers[0], id: 'reader-kai', name: 'Kai' }] }, reader = fresh.readers[0].id, now = new Date();
  assert.equal(fresh.sessions.length, 0);
  assert.equal(balance(collectStars(fresh).readers[0].stars), 0);
  const story = { id: 'water-for-the-little-plant', title: 'Water for the Little Plant' };
  const session: Session = { id: 'lesson-1', readerId: reader, storyId: story.id, completedAt: now.toISOString(), seconds: 95, correct: 2, total: 3, answers: [1, 0, 0], usedListening: false };
  const reading = { ...fresh, bookmarks: [{ readerId: reader, storyId: story.id, page: 4 }, { readerId: 'reader-kai', storyId: story.id, page: 1 }] };
  const data = copyAppData(collectStars(addStory(reading, session)));

  assert.ok(validateAppData(JSON.parse(JSON.stringify(data))), 'it can be saved and opened again');
  assert.deepEqual(data.readers[0].stars, { stories: 1, sessions: 0, words: [] }, 'Stories finished: 1, and the first star');
  assert.equal(getWeeklySummary(data.sessions, 0, now).thisWeek.stories, 1, 'this week');
  assert.deepEqual(shelfStories([story], 'Read', data.sessions, new Set()), [story], 'reading history');
  assert.equal(computeStreak(data.sessions, now), 1);
  assert.ok(garden(data.sessions, [], []).growth > garden([], [], []).growth, 'the garden grows');
  const day = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  assert.equal(readingReport(data.readers[0], data.sessions, [], [story], { start: day, end: day }).finished.length, 1, 'the report');
  assert.deepEqual(data.bookmarks.map(mark => mark.readerId), ['reader-kai'], 'it is not offered as unfinished, and another reader keeps their place');
  assert.equal(data.readers[1].stars, undefined, 'nobody else earns it');
});

test('the story is saved with its last right answer, not at a later tap', () => {
  const choose = page.slice(page.indexOf('const chooseAnswer ='), page.indexOf('const nextQuestion ='));
  assert.match(choose, /if \(questionIndex === story\.questions\.length - 1\) finishStory\(firstTries\);/);
  assert.ok(choose.indexOf('if (!next.found)') < choose.indexOf('finishStory('), 'a miss saves nothing');
  assert.equal(page.match(/onFinish\(\{/g)?.length, 1);
  assert.match(page, /const finishStory = \(firstTries: number\[\]\) => \{\s+if \(saved\.current\) return;\s+saved\.current = true;/, 'once');
  // Leaving on the last question must not bring the bookmark back.
  assert.match(page, /if \(!saved\.current\) onBookmark\(page, seconds, focusedIndex\); onExit\(\);/);
});
