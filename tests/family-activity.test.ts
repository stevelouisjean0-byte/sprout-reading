import assert from 'node:assert/strict';
import { test } from 'node:test';
import { familyActivity } from '../src/family-activity.ts';
import { buildLearningPlan } from '../src/learning-plan.ts';
import type { Session, Story } from '../src/types.ts';

const story: Story = {
  id: 'park', title: 'At the park', level: 'Starting', subtitle: '', category: '', themeColor: '',
  paragraphs: ['I like swings.', '“Swing!” she says.', 'We play.'], wordCount: 8, readingMinutes: 1,
  vocabulary: ['play', 'swing'].map(word => ({ word, definition: '', hint: '' })), questions: [],
};

test('first read points to a whole word on its actual page, ignoring case and punctuation', () => {
  const plan = buildLearningPlan([story], 'Starting', [], []);
  const activity = familyActivity(story, plan.focus);
  assert.match(activity.practice, /“swing” on page 2/);
  assert.match(activity.question, /read again\?$/);
});

test('completed word practice leads to different conversations about the same story', () => {
  function prompt(activity: string) {
    const plan = buildLearningPlan([story], 'Starting', [], [
      { activity, correct: 1, total: 3, completedAt: '2020-01-02T10:00:00Z' },
    ]);
    return familyActivity(story, plan.focus).question;
  }
  assert.match(prompt('phonics'), /same sound/);
  assert.match(prompt('vocabulary'), /sentence about our day/);
});

test('a supported reread uses the same prompt with or without listening', () => {
  function reread(usedListening: boolean) {
    const session: Session = {
      id: '1', readerId: 'reader', storyId: story.id, completedAt: '2020-01-02T10:00:00Z',
      seconds: 35, correct: 0, total: 1, answers: [1], usedListening,
    };
    return familyActivity(story, buildLearningPlan([story], 'Starting', [session], []).focus);
  }
  assert.match(reread(false).question, /show me the words/);
  assert.deepEqual(reread(true), reread(false));
});

test('a family story without vocabulary lets the reader choose a word', () => {
  const custom = { ...story, vocabulary: [] };
  assert.match(familyActivity(custom, 'vocabulary').practice, /pick a word on the first page/);
});
