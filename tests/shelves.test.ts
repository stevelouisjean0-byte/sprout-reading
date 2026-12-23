import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyShelf, shelfStories, shelves } from '../src/shelves.ts';

const stories = ['a', 'b', 'c', 'd'].map(id => ({ id, title: id.toUpperCase() }));
const done = (...ids: string[]) => ids.map(storyId => ({ storyId }));
const ids = (...args: Parameters<typeof shelfStories>) => shelfStories(...args).map(story => story.id).join('');

test('finished-story records decide Read and Unread, and every story is on exactly one of them', () => {
  const finished = done('c', 'a', 'c', 'gone');
  assert.equal(ids(stories, 'All', finished, new Set()), 'abcd');
  assert.equal(ids(stories, 'Read', finished, new Set()), 'ca', 'newest first, once each');
  assert.equal(ids(stories, 'Unread', finished, new Set()), 'bd');
  for (const list of [[], finished, done('a', 'b', 'c', 'd')]) {
    const both = ids(stories, 'Read', list, new Set()) + ids(stories, 'Unread', list, new Set());
    assert.equal([...both].sort().join(''), 'abcd');
  }
});

test('favorites and the original list are left alone', () => {
  const before = structuredClone(stories);
  assert.equal(ids(stories, 'Favorites', done('a'), new Set(['d', 'b', 'gone'])), 'bd');
  shelfStories(stories, 'All', [], new Set()).reverse();
  shelfStories(stories, 'Read', done('d', 'a'), new Set());
  assert.deepEqual(stories, before);
});

test('each shelf has a kind empty message and the order is All, Read, Unread, Favorites', () => {
  assert.deepEqual(shelves, ['All', 'Read', 'Unread', 'Favorites']);
  for (const shelf of shelves) assert.ok(emptyShelf[shelf].title && emptyShelf[shelf].text);
});
