import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { recommendBook } from '../src/recommend.ts';
import type { Level, Story } from '../src/types.ts';

const stories = [['a', 'Starting'], ['b', 'Growing'], ['c', 'Starting'], ['d', 'Starting']].map(([id, level]) => ({ id, level: level as Level }));
const done = (...ids: string[]) => ids.map((storyId, i) => ({ storyId, completedAt: new Date(2026, 11, 20 - i).toISOString() }));

test('the next book is unfinished and in the reader’s own group', () => {
  assert.equal(recommendBook(stories, 'Starting', [])!.story.id, 'a');
  assert.equal(recommendBook(stories, 'Growing', [])!.story.id, 'b');
  const next = recommendBook(stories, 'Starting', done('a', 'a', 'b'))!;
  assert.deepEqual([next.story.id, next.again], ['c', false]);
  assert.equal(next.reason, 'It is in your Starting group, and you have not finished it yet.');
});

test('a heart moves an unfinished book to the front, but not a finished one or another group', () => {
  assert.equal(recommendBook(stories, 'Starting', [], new Set(['d']))!.story.id, 'd');
  assert.match(recommendBook(stories, 'Starting', [], new Set(['d']))!.reason, /heart/);
  assert.equal(recommendBook(stories, 'Starting', done('a'), new Set(['a', 'b']))!.story.id, 'c');
});

test('the open book is not offered twice', () => {
  assert.equal(recommendBook(stories, 'Starting', [], new Set(), 'a')!.story.id, 'c');
  assert.equal(recommendBook(stories, 'Growing', [], new Set(), 'b'), undefined);
});

test('when a group is finished, the book read longest ago comes back with an honest reason', () => {
  const all = recommendBook(stories, 'Starting', done('c', 'a', 'd', 'a'))!;
  assert.deepEqual([all.story.id, all.again], ['d', true]);
  assert.match(all.reason, /every Starting story/);
  const reading = recommendBook(stories, 'Starting', done('c', 'a'), new Set(), 'd')!;
  assert.equal(reading.story.id, 'a');
  assert.doesNotMatch(reading.reason, /every/);
  assert.equal(recommendBook([], 'Starting', []), undefined);
  assert.equal(recommendBook(stories, 'Starting', [{ storyId: 'a', completedAt: 'damaged' }])!.story.id, 'c');
});

test('reading through the whole library never repeats a book before its group is finished', () => {
  const src = new URL('../src/', import.meta.url);
  const library: Story[] = readdirSync(src).filter(f => /^stories.*\.json$/.test(f)).flatMap(f => JSON.parse(readFileSync(new URL(f, src), 'utf8')));
  for (const level of ['Starting', 'Growing', 'Stretching'] as const) {
    const read: { storyId: string; completedAt: string }[] = [];
    const total = library.filter(story => story.level === level).length;
    for (let i = 0; i < total; i++) {
      const { story, again } = recommendBook(library, level, read)!;
      assert.equal(again, false);
      assert.equal(story.level, level);
      assert.ok(!read.some(r => r.storyId === story.id));
      read.unshift({ storyId: story.id, completedAt: new Date(2026, 0, 1 + i).toISOString() });
    }
    assert.equal(recommendBook(library, level, read)!.story.id, read.at(-1)!.storyId);
  }
});

test('the reason never mentions a score, a grade or how well a child reads', () => {
  const reasons = [recommendBook(stories, 'Starting', []), recommendBook(stories, 'Starting', done('a')), recommendBook(stories, 'Starting', [], new Set(['a'])), recommendBook(stories, 'Starting', done('a', 'c', 'd'))].map(r => r!.reason).join(' ');
  assert.doesNotMatch(reasons, /score|correct|question|grade|easy|hard|level [0-9]/i);
});
