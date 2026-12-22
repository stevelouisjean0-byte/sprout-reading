import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildLearningPlan, getWeeklySummary } from '../src/learning-plan.ts';
import type { Story, Session } from '../src/types.ts';

const stories = ['a', 'b', 'c'].map((id, i): Story => ({ id, title: id, subtitle: '', level: i === 2 ? 'Growing' : 'Starting',
  category: '', readingMinutes: 1, themeColor: '', paragraphs: [], vocabulary: [], questions: [], wordCount: 10 }));
const lesson = (id: string, storyId: string, correct: number, day: number, total = 3): Session => ({
  id, readerId: 'reader', storyId, correct, total, completedAt: new Date(2020, 0, day, 10).toISOString(),
  seconds: 60, answers: Array.from({ length: total }, () => 0), usedListening: false,
});

test('no data chooses a real story without inventing readiness or scores', () => {
  const p = buildLearningPlan(stories, 'Starting', [], []);
  assert.equal(p.storyId, 'a'); assert.equal(p.focus, 'reading'); assert.equal(p.readyToExploreNextBand, false);
  assert.equal(buildLearningPlan([], 'Starting', [], []).storyId, '');
});
test('low first-answer results suggest a supported reread', () => {
  const p = buildLearningPlan(stories, 'Starting', [lesson('1', 'a', 1, 1)], []);
  assert.equal(p.storyId, 'a'); assert.equal(p.focus, 'comprehension'); assert.match(p.reason, /1 of 3/);
});
test('partial evidence does not suggest a new band', () => {
  const p = buildLearningPlan(stories, 'Starting', [lesson('1', 'a', 3, 1), lesson('2', 'b', 3, 2)], []);
  assert.equal(p.readyToExploreNextBand, false);
});
test('three strong recent lessons across two stories invite adult-led exploration', () => {
  const p = buildLearningPlan(stories, 'Starting', [lesson('1', 'a', 3, 1), lesson('2', 'b', 2, 2), lesson('3', 'a', 3, 3)], []);
  assert.equal(p.readyToExploreNextBand, true); assert.match(p.reason, /Growing/);
  assert.equal(stories.find(s => s.id === p.storyId)?.level, 'Starting');
});
test('other-band history and repeat-only successes cannot create readiness', () => {
  assert.equal(buildLearningPlan(stories, 'Starting', [lesson('1', 'a', 3, 1), lesson('2', 'a', 3, 2), lesson('3', 'a', 3, 3)], []).readyToExploreNextBand, false);
  assert.equal(buildLearningPlan(stories, 'Starting', [lesson('1', 'a', 3, 1), lesson('2', 'c', 3, 2), lesson('3', 'c', 3, 3)], []).readyToExploreNextBand, false);
});
test('recent current-band results replace older successes; dates and duplicate IDs are checked', () => {
  const data = [lesson('1', 'a', 3, 1), lesson('2', 'b', 3, 2), lesson('3', 'a', 3, 3), lesson('4', 'b', 0, 4)];
  assert.equal(buildLearningPlan(stories, 'Starting', data, []).focus, 'comprehension');
  assert.equal(buildLearningPlan(stories, 'Starting', [{ ...data[0], completedAt: 'bad' }, { ...data[1], completedAt: '9999-01-01' }, data[2], data[2]], []).readyToExploreNextBand, false);
});
test('practice suggestions use known activity IDs and real result counts', () => {
  const practice = [{ activity: 'phonics', correct: 1, total: 4, completedAt: '2020-01-01T12:00:00Z' }];
  const p = buildLearningPlan(stories, 'Starting', [], practice);
  assert.equal(p.focus, 'phonics'); assert.equal(p.practiceActivity, 'phonics'); assert.match(p.reason, /1 of 4/);
  assert.equal(buildLearningPlan(stories, 'Starting', [], [{ ...practice[0], total: 0 }]).focus, 'reading');
});
test('weekly periods use completion calendar days and handle empty denominators', () => {
  const now = new Date(2020, 0, 15, 14);
  const summary = getWeeklySummary([lesson('1', 'a', 2, 9), lesson('2', 'b', 3, 15), lesson('3', 'a', 1, 8), lesson('4', 'a', 3, 2), lesson('5', 'a', 3, 1)], 4, now);
  assert.equal(summary.thisWeek.startDate, '2020-01-09'); assert.equal(summary.previousWeek.endDate, '2020-01-08');
  assert.equal(summary.thisWeek.lessons, 2); assert.equal(summary.previousWeek.lessons, 2);
  assert.equal(summary.thisWeek.correct, 5); assert.equal(summary.thisWeek.total, 6); assert.equal(summary.thisWeek.seconds, 120);
  assert.equal(summary.change.seconds, 0); assert.equal(summary.wordsCount, 4);
  const empty = getWeeklySummary([], Number.NaN, now);
  assert.equal(empty.thisWeek.comprehensionPercent, null); assert.equal(empty.change.lessons, 0); assert.equal(empty.wordsCount, 0);
});
test('weekly summaries ignore invalid and future dates, duplicates, and invalid duration', () => {
  const item = lesson('1', 'a', 3, 15);
  const result = getWeeklySummary([item, item, { ...item, id: '2', completedAt: 'invalid' }, { ...item, id: '3', completedAt: new Date(2020, 0, 15, 16).toISOString() }, { ...item, id: '4', seconds: -5 }], -1, new Date(2020, 0, 15, 14));
  assert.equal(result.thisWeek.lessons, 2); assert.equal(result.thisWeek.seconds, 60); assert.equal(result.wordsCount, 0);
});

test('family suggestions describe the actual number of lessons and practice rounds', () => {
  const one = lesson('1', 'a', 3, 1);
  const two = lesson('2', 'b', 3, 2);
  assert.match(buildLearningPlan(stories, 'Starting', [one], []).reason, /last Starting lesson\./);
  assert.match(buildLearningPlan(stories, 'Starting', [one, two], []).reason, /last 2 Starting lessons/);
  const practice = { activity: 'vocabulary', correct: 1, total: 3, completedAt: one.completedAt };
  assert.match(buildLearningPlan(stories, 'Starting', [], [practice]).reason, /last word-meaning activity,/);
  assert.match(buildLearningPlan(stories, 'Starting', [], [practice, practice]).reason, /last 2 word-meaning activities,/);
});
