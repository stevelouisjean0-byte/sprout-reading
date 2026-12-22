import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isUntaught } from '../src/carry-over.ts';
import { addPaperStep, currentLimit, dailyBoundary, dailyReading, paperLink, paperPage } from '../src/daily-reading.ts';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { garden } from '../src/growth.ts';
import { LIMITS, sessionStep } from '../src/ten-minutes.ts';
import { beginLesson, lessons, score, spelling } from '../src/word-path.ts';

const today = new Date(2026, 11, 22, 15);
const tomorrow = new Date(2026, 11, 23, 0, 1);
const reader = createDefaultData().readers[0];
const start = () => dailyReading(reader, [], 'first', undefined, today);

test('old saves start at ten minutes and each new limit is independent of the finished-story goal', () => {
  const data = createDefaultData();
  assert.ok(validateAppData(data));
  assert.equal(start().plan.limitMinutes, 10);
  assert.deepEqual(LIMITS, [5, 10, 15, 20]);
  for (const minutes of LIMITS) {
    const profile = { ...reader, minutes, goal: 7 };
    const save = { ...data, readers: [profile] };
    assert.ok(validateAppData(save));
    assert.deepEqual(copyAppData(save).readers[0], profile);
    const { plan } = dailyReading(profile, [], 'first');
    assert.equal(sessionStep(plan, minutes * 60 - 1).timeUp, false);
    assert.equal(sessionStep(plan, minutes * 60).timeUp, true);
  }
  for (const minutes of [0, 6, 25, 1.5, '5', null, true]) {
    assert.equal(validateAppData({ ...data, readers: [{ ...reader, minutes }] }), false);
  }
});

test('the word follows the reading group, a saved draft and then due review', () => {
  for (const [level, index] of [['Starting', 0], ['Growing', 5], ['Stretching', 10]] as const) {
    assert.equal(dailyReading({ ...reader, level }, [], 'first').draft.unit, lessons[index].id);
  }
  const path = beginLesson(lessons[7].id, 1);
  assert.deepEqual(dailyReading({ ...reader, path }, [], 'first').draft, path);
  const practice = { ...score({ ...path, step: 'read', first: true }, 0, today), id: 'activity', readerId: reader.id };
  assert.equal(dailyReading(reader, [practice], 'first', undefined, tomorrow).draft.unit, path.unit);
  assert.equal(dailyReading(reader, [practice], 'first', undefined, tomorrow).draft.form, 0);
});

test('the original paper lesson stays paired even after word scores, a new bookmark or later practice', () => {
  const run = start();
  const practice = { ...score({ ...run.draft, step: 'read', first: true }, 0, today), id: 'a', readerId: reader.id };
  const next = dailyReading(reader, [practice], 'new', undefined, today);
  assert.notEqual(next.draft.unit, run.draft.unit);
  const story = dailyBoundary(run, 'word', 95);
  const resumed = dailyReading({ ...reader, path: next.draft }, [practice], 'bookmark', story, today);
  assert.equal(resumed.storyId, 'bookmark');
  assert.equal(resumed.step, 'story');
  assert.equal(resumed.seconds, 95);
  const paper = dailyBoundary(resumed, 'story', 185);
  assert.equal(paper.step, 'paper');
  assert.deepEqual(paper.draft, run.draft);
  assert.deepEqual(dailyReading(reader, [practice], 'new', paper, today), paper);
  assert.equal(dailyBoundary(paper, 'limit', 185).step, 'paper');
  const done = dailyBoundary(paper, 'paper', 185);
  assert.equal(done.step, 'done');
  assert.equal(dailyBoundary(done, 'paper', 185), done);
  assert.equal(dailyReading(reader, [], 'new', done, today).step, 'done');
  assert.equal(dailyReading(reader, [], 'new', done, tomorrow).step, 'word');
});

test('word and story seconds combine, and an overdue pause still resumes on the current page', () => {
  const profile = { ...reader, minutes: 5 as const };
  const run = dailyReading(profile, [], 'first', undefined, today);
  const word = dailyBoundary(run, 'pause', 110);
  const story = dailyBoundary(word, 'word', 110);
  assert.equal(dailyBoundary(story, 'limit', 110 + 189).step, 'story');
  const paused = dailyBoundary(story, 'pause', 110 + 190);
  const resumed = dailyReading(profile, [], 'first', paused, today);
  assert.equal(resumed.seconds, 300);
  assert.equal(resumed.step, 'story');
  const stop = dailyBoundary(resumed, 'limit', 300);
  assert.equal(stop.step, 'paper');
  assert.equal(stop.plan.storyDone, false);
  assert.equal(dailyBoundary(stop, 'story', 300), stop);
  assert.equal(dailyBoundary(stop, 'paper', 300).step, 'done');
});

test('a changed limit applies at a safe boundary, and a new visit does not inherit elapsed time', () => {
  const run = start();
  const shorter = currentLimit(run.plan, { ...reader, minutes: 5 });
  assert.equal(sessionStep(shorter, 320).timeUp, true);
  assert.equal(sessionStep(run.plan, 320).timeUp, false);
  const paused = dailyBoundary(run, 'pause', 320);
  const path = { ...run.draft, step: 'build' as const, tiles: ['s'] };
  const current = dailyReading({ ...reader, minutes: 5, path }, [], 'first', paused, today);
  assert.equal(current.step, 'word');
  assert.deepEqual(current.draft, path);
  const paper = dailyBoundary(current, 'limit', current.seconds);
  assert.equal(paper.step, 'paper');
  assert.equal(paper.plan.wordDone, false);
  assert.equal(dailyBoundary(current, 'word', 320).step, 'paper');
  assert.equal(dailyBoundary(current, 'paper', 320), current);
  for (const fresh of [dailyReading({ ...reader, path }, [], 'first', undefined, today),
    dailyReading({ ...reader, path }, [], 'first', current, tomorrow)]) {
    assert.equal(fresh.seconds, 0);
    assert.deepEqual(fresh.draft, path);
  }
});

test('one garden step belongs to just this reader and creates no score or adult observation', () => {
  const data = createDefaultData();
  data.readers.push({ ...reader, id: 'other', paperSteps: 4 });
  const awarded = addPaperStep(data, reader.id);
  assert.ok(validateAppData(awarded));
  const copy = copyAppData(awarded);
  assert.deepEqual(copy.readers, [{ ...reader, paperSteps: 1 }, data.readers[1]]);
  assert.deepEqual(garden([], [], [], copy.readers[0].paperSteps),
    { leaves: 0, rounds: 0, drops: 0, paperSteps: 1, growth: 1, blooms: 0, next: 2 });
  assert.deepEqual({ ...copy, readers: data.readers }, data);
  assert.equal(data.readers[0].paperSteps, undefined);
  assert.equal(addPaperStep(copy, reader.id).readers[0].paperSteps, 2);
  assert.deepEqual(addPaperStep(copy, 'absent'), copy);
});

test('the save accepts only bounded whole paper counts and excludes session state', () => {
  const data = createDefaultData();
  for (const paperSteps of [-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, false, '1', null]) {
    assert.equal(validateAppData({ ...data, readers: [{ ...reader, paperSteps }] }), false);
  }
  const profile = { ...reader, paperSteps: 0, minutes: 15 as const, routine: start() };
  const copy = copyAppData({ ...data, readers: [profile] });
  assert.deepEqual(copy.readers[0], { ...reader, minutes: 15, paperSteps: 0 });
  assert.ok(validateAppData(addPaperStep({ ...data, readers: [{ ...reader, paperSteps: Number.MAX_SAFE_INTEGER }] }, reader.id)));
});

test('each of the first 15 untaught words has one printable page and no guide is a worksheet', () => {
  for (const [index, lesson] of lessons.slice(0, 15).entries()) {
    assert.ok(isUntaught(spelling(lesson.extra)));
    assert.equal(paperPage(lesson.id), index + 1);
    assert.equal(paperLink(lesson.id), '/Sprout-Reading-at-home.pdf#page=' + (index + 1));
    const pdf = readFileSync('assets/paper/lesson-' + (index + 1) + '.pdf', 'latin1');
    assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, 1);
  }
  assert.equal(paperLink('missing'), undefined);
  lessons.push({ ...lessons[0], id: 'future' });
  try {
    for (const lesson of lessons.slice(15)) assert.equal(paperLink(lesson.id), undefined);
  } finally { lessons.pop(); }
});
