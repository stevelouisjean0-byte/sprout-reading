import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import type { AppData, Story } from '../src/types.ts';

function restore(value: unknown): AppData {
  assert.ok(validateAppData(value));
  return copyAppData(value);
}

function customStory(): Story {
  const passage = 'Maya packed a small bag.\nShe put a book beside her lunch and carried the bag to the park. At the gate, she met her friend and they sat under a tree. They opened the book together and read about a little dog that found its way home.';
  return {
    id: 'custom-park', title: 'Park day', subtitle: 'A story chosen by your grown-up.', level: 'Starting',
    category: 'Your collection', readingMinutes: 1, themeColor: '#DCEEE6', paragraphs: [passage],
    wordCount: passage.split(/\s+/u).length, vocabulary: [],
    questions: Array.from({ length: 3 }, (_, correctIndex) => ({
      question: 'What did Maya pack?', options: ['A small bag', 'A red box', 'A blue cup'], correctIndex,
      evidence: 'Maya packed a small bag.', explanation: 'Look back at this part of the story.',
    })),
  };
}

test('a legacy schema-1 save restores its progress without requiring newer optional fields', () => {
  const oldSave: AppData = {
    schema: 1, activeReaderId: 'reader-1',
    readers: [{ id: 'reader-1', name: 'Inés', level: 'Growing', goal: 15, avatar: 'sprout' }],
    sessions: [{ id: 'lesson-1', readerId: 'reader-1', storyId: 'old-story', completedAt: '2026-01-10T12:30:00Z',
      seconds: 82, correct: 2, total: 3, answers: [0, 1, 1], usedListening: false }],
    words: [{ readerId: 'reader-1', storyId: 'old-story', word: 'garden', definition: 'A place to grow plants.', hint: 'Think of flowers.', mastered: false }],
    bookmarks: [{ readerId: 'reader-1', storyId: 'another-story', page: 2 }],
    settings: { textSize: 30, speechRate: .65, voiceEnabled: true },
  };
  const restored = restore(JSON.parse(JSON.stringify(oldSave)));
  assert.deepEqual(restored.sessions, oldSave.sessions);
  assert.deepEqual(restored.words, oldSave.words);
  assert.deepEqual(restored.readers, oldSave.readers);
  assert.deepEqual(restored.settings, oldSave.settings);
  assert.deepEqual(restored.bookmarks, [{ ...oldSave.bookmarks[0], seconds: 0 }]);
  assert.deepEqual([restored.practices, restored.favorites, restored.customStories], [[], [], []]);
  assert.equal(restored.parentLock, undefined);
});

test('a two-reader v9 save round-trips without adding session lengths or converting paper notes', () => {
  const v9: AppData = {
    schema: 1, activeReaderId: 'reader-2',
    readers: [
      { id: 'reader-1', name: 'Sunny', level: 'Growing', goal: 15, avatar: 'sprout', quiet: false,
        paper: [{ unit: 'sh', independent: false, date: '2026-12-18' }],
        path: { unit: 'sh', form: 0, step: 'spell', help: false, tiles: ['sh', 'i'] } },
      { id: 'reader-2', name: 'Sky', level: 'Starting', goal: 10, avatar: 'sprout', spanish: true,
        comfort: { sentenceFocus: true }, paper: [{ unit: 'sh', independent: true, date: '2026-12-19' }] },
    ],
    sessions: [{ id: 'story-1', readerId: 'reader-1', storyId: 'the-busy-bee', completedAt: '2026-12-18T16:00:00Z',
      seconds: 135, correct: 2, total: 3, answers: [1, 0, 2], usedListening: false }],
    words: [{ readerId: 'reader-1', storyId: 'the-busy-bee', word: 'nectar', definition: 'Sweet liquid in flowers.',
      hint: 'Bees collect it.', mastered: false }],
    practices: [{ id: 'practice-1', readerId: 'reader-2', activity: 'path', correct: 2, total: 2,
      attempts: [{ key: 'sh.1.spell', right: true }, { key: 'sh.1.meaning', right: true }], completedAt: '2026-12-19T15:00:00Z' }],
    bookmarks: [{ readerId: 'reader-2', storyId: 'the-busy-bee', page: 1, sentence: 0, seconds: 38 }],
    favorites: [{ readerId: 'reader-1', storyId: 'the-busy-bee' }],
    customStories: [], settings: { textSize: 26, speechRate: .82, voiceEnabled: false },
  };
  const restored = restore(JSON.parse(JSON.stringify(v9)));
  assert.deepEqual(restored, v9);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(copyAppData(restored)))), v9);
});

test('a copied save owns its paper checks and enforces the 400-note limit per reader', () => {
  const data = createDefaultData();
  const note = { unit: 'sh', task: 'read', word: 'shed', result: 'alone', date: '2026-12-20' } as const;
  data.readers[0].carry = Array.from({ length: 400 }, () => ({ ...note }));
  data.readers.push({ ...data.readers[0], id: 'reader-2', name: 'Sky', carry: [{ ...note, result: 'help' }] });
  const copy = restore(data);
  assert.deepEqual(copy, data);
  copy.readers[0].carry![0].result = 'not-yet';
  copy.readers[0].carry!.pop();
  assert.equal(data.readers[0].carry[0].result, 'alone');
  assert.equal(data.readers[0].carry.length, 400);
  assert.equal(copy.readers[1].carry![0].result, 'help');
  data.readers[0].carry.push(note);
  assert.equal(validateAppData(data), false);
});

test('only the four supported session lengths round-trip as numbers', () => {
  const data = createDefaultData();
  const withMinutes = (minutes: unknown) => ({ ...data, readers: [{ ...data.readers[0], minutes }] });
  for (const minutes of [5, 10, 15, 20]) assert.equal(restore(withMinutes(minutes)).readers[0].minutes, minutes);
  for (const minutes of [0, 4, 6, 10.5, 21, '10', null]) assert.equal(validateAppData(withMinutes(minutes)), false);
});

test('bigwords practice survives saving while unknown activities remain invalid', () => {
  const data = createDefaultData();
  data.practices = [{ id: 'round-1', readerId: 'reader-1', activity: 'bigwords', total: 1, correct: 1,
    attempts: [{ key: 'prototype', right: true }], completedAt: '2026-12-20T18:00:00Z' }];
  assert.deepEqual(restore(JSON.parse(JSON.stringify(copyAppData(data)))), data);
  data.practices[0].activity = 'bigwords-unknown';
  assert.equal(validateAppData(data), false);
});

test('a spelling draft preserves three-letter and split-vowel tiles with the existing box limit', () => {
  const data = createDefaultData();
  const withTiles = (tiles: string[]) => ({ ...data, readers: [{ ...data.readers[0],
    path: { unit: 'sh', form: 0, step: 'spell', help: false, tiles } }] });
  for (const tiles of [['l', 'igh', 't'], ['m', 'a', 'tch'], ['c', 'a_e', 'k']]) {
    assert.deepEqual(restore(withTiles(tiles)).readers[0].path!.tiles, tiles);
  }
  for (const tiles of [['b_e'], ['abcd'], ['sh', 'i', 'p', 's']]) assert.equal(validateAppData(withTiles(tiles)), false);
});

test('a theme-only preference remains partial after saving and restoring', () => {
  const data = createDefaultData();
  data.readers[0].comfort = { theme: 'night' };
  const restored = restore(JSON.parse(JSON.stringify(copyAppData(data))));
  assert.deepEqual(restored.readers[0].comfort, { theme: 'night' });
  const settings = { ...restored.settings, ...restored.readers[0].comfort };
  assert.equal(settings.textSize, 26);
  assert.equal(settings.speechRate, .82);
  assert.equal(settings.theme, 'night');
  assert.ok(Number.isFinite(settings.textSize * (settings.lineSpacing ?? 1.7)));
});

test('undefined preferences are omitted while deliberate zero and false preferences remain', () => {
  const data = createDefaultData();
  data.readers[0].comfort = { font: 'simple', textSize: undefined, speechRate: undefined, letterSpacing: 0, sentenceFocus: false };
  const restored = restore(data);
  assert.deepEqual(restored.readers[0].comfort, { font: 'simple', letterSpacing: 0, sentenceFocus: false });
  assert.equal(Object.hasOwn(restored.readers[0].comfort!, 'textSize'), false);
  assert.equal(Object.hasOwn(restored.readers[0].comfort!, 'speechRate'), false);
});

test('custom-story prose, evidence, questions and options preserve CR/LF/tab whitespace', () => {
  const data = createDefaultData();
  const story = customStory();
  story.paragraphs[0] = story.paragraphs[0].replace('\n', '\r\n\t');
  story.questions[0] = { ...story.questions[0], question: 'What did Maya pack?\r\nChoose one answer.',
    options: ['A small\tbag', 'A red\nbox', 'A blue\rcup'], evidence: 'Maya packed a small bag.\r\n\tShe put a book',
    explanation: 'Look back at this part.\nRead it again.' };
  data.customStories = [story];
  const restored = restore(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(restored.customStories, [story]);
  assert.ok(validateAppData(restored));
});

test('non-whitespace control characters remain invalid in each custom-story prose field', () => {
  const setters: Array<(story: Story, value: string) => void> = [
    (story, value) => { story.paragraphs[0] += value; },
    (story, value) => { story.questions[0].question += value; },
    (story, value) => { story.questions[0].options[0] += value; },
    (story, value) => { story.questions[0].evidence += value; },
    (story, value) => { story.questions[0].explanation += value; },
  ];
  for (const control of ['\u0000', '\u000b', '\u000c', '\u001b', '\u007f', '\u0085']) {
    for (const change of setters) {
      const data = createDefaultData();
      const story = customStory();
      change(story, control);
      data.customStories = [story];
      assert.equal(validateAppData(data), false);
    }
  }
});

test('reader identifiers, nicknames and story labels stay single-line', () => {
  const setters: Array<(data: AppData, value: string) => void> = [
    (data, value) => { data.activeReaderId += value; data.readers[0].id += value; },
    (data, value) => { data.readers[0].name += value; },
    (data, value) => { data.customStories![0].id += value; },
    (data, value) => { data.customStories![0].title += value; },
    (data, value) => { data.customStories![0].subtitle += value; },
    (data, value) => { data.customStories![0].category += value; },
  ];
  for (const whitespace of ['\t', '\n', '\r']) {
    for (const change of setters) {
      const data = createDefaultData();
      data.customStories = [customStory()];
      change(data, whitespace);
      assert.equal(validateAppData(data), false);
    }
  }
});

test('current saves retain PIN protection, reader preferences, custom stories and practice history', () => {
  const data = createDefaultData();
  data.readers[0].comfort = { theme: 'cream', font: 'book', textSize: 34, speechRate: 1, letterSpacing: .8, lineSpacing: 2.1, sentenceFocus: true };
  data.parentLock = { salt: 'a'.repeat(32), hash: 'b'.repeat(64) };
  data.customStories = [customStory()];
  data.bookmarks = [{ readerId: 'reader-1', storyId: 'custom-park', page: 0, seconds: 34 }];
  data.favorites = [{ readerId: 'reader-1', storyId: 'custom-park' }];
  data.practices = [{ id: 'practice-1', readerId: 'reader-1', activity: 'phonics', correct: 3, total: 5, completedAt: '2026-01-10T12:30:00Z' }];
  const restored = restore(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(restored, data);
  restored.readers[0].comfort!.textSize = 22;
  restored.customStories![0].questions[0].options[0] = 'Edited copy';
  assert.equal(data.readers[0].comfort.textSize, 34);
  assert.equal(data.customStories[0].questions[0].options[0], 'A small bag');
});
