import assert from 'node:assert/strict';
import { test } from 'node:test';
import { instructionalProfile, patternOf } from '../src/instructional-profile.ts';
import type { PracticeWord } from '../src/practice-words.ts';
import type { PracticeResult, Reader, SavedWord, Session, Story } from '../src/types.ts';

const now = new Date(2026, 11, 26, 12);
const reader: Reader = { id: 'r1', name: 'Ada', level: 'Starting', goal: 10, avatar: 'sprout' };
const story: Story = {
  id: 'pond', title: 'The Pond', subtitle: 'A walk', level: 'Starting', category: 'Nature', readingMinutes: 2, themeColor: '#fff', wordCount: 40,
  paragraphs: ['A duck swam.'], vocabulary: [],
  questions: ['Who swam?', 'Where?', 'Why?'].map(question => ({ question, options: ['a', 'b', 'c'], correctIndex: 0, evidence: 'A duck swam.', explanation: 'The duck.' })),
};
const heard = (word: string, times = 1, extra: Partial<PracticeWord> = {}): PracticeWord => ({ word, storyId: 'pond', page: 0, why: 'skipped', date: '2026-12-20', times, ...extra });
const read = (n: number, answers: number[], readerId = 'r1'): Session => ({ id: 's' + n + readerId, readerId, storyId: 'pond', completedAt: new Date(2026, 11, n, 9).toISOString(),
  seconds: 60, correct: answers.filter(a => a === 0).length, total: 3, answers, usedListening: false });
const round = (n: number, correct: number): PracticeResult => ({ id: 'p' + n, readerId: 'r1', activity: 'sight', correct, total: 5, completedAt: new Date(2026, 11, n, 10).toISOString() });
const profile = (patch: Partial<Reader> = {}, sessions: Session[] = [], practices: PracticeResult[] = [], words: SavedWord[] = []) =>
  instructionalProfile({ ...reader, ...patch }, sessions, practices, words, [story], now);

test('a printed word is matched to the word lesson that teaches its pattern', () => {
  const cases: [string, string | undefined][] = [['ship', 'sh'], ['Rain', 'ai'], ['cat', 'a'], ['hand', 'a'], ['stop', 'st'], ['sleep', 'ee'], ['duck', 'ck'],
    ['cake', undefined], ['the', undefined], ['garden', undefined], ['I', undefined]];
  for (const [word, unit] of cases) assert.equal(patternOf(word), unit, word);
});

test('a reader with no saved work gets a first step and no findings', () => {
  const p = profile();
  assert.equal(p.next.from, 'start');
  assert.deepEqual([p.heard, p.patterns, p.skills, p.questions.missed, p.vocabulary.practicing], [[], [], [], [], []]);
  assert.deepEqual(p.questions, { correct: 0, total: 0, stories: 0, missed: [] });
});

test('words heard across sessions are grouped by pattern, and a word marked known leaves', () => {
  const p = profile({ practiceWords: [heard('ship', 3), heard('wish', 1), heard('rain', 2), heard('shell', 4, { known: true }), heard('meadow', 1)] });
  assert.deepEqual(p.heard.map(w => w.word), ['ship', 'rain', 'meadow', 'wish']);
  assert.deepEqual(p.patterns, [{ unit: 'sh', title: 'The sh sound', words: ['ship', 'wish'], times: 4 }]);
  assert.equal(p.next.from, 'pattern');
  assert.match(p.next.text, /The sh sound/);
  assert.match(p.next.because, /ship and wish/);
  assert.match(p.next.because, /can mishear/);
  assert.doesNotMatch(JSON.stringify(p), /mistake[^s]|wrong|error|mispronounc/i);
});

test('what a grown-up saw on paper and first answers come before words from listening', () => {
  const listening = { practiceWords: [heard('ship', 3), heard('wish', 2)] };
  const paper = profile({ ...listening, carry: [{ unit: 'a', task: 'read', word: 'jam', result: 'help', date: '2026-12-20' }] });
  assert.equal(paper.next.from, 'paper');
  assert.match(paper.next.text, /Short a/);
  assert.deepEqual(paper.lessons.learning, ['Short a']);
  const answers = profile(listening, [read(20, [1, 1, 0]), read(21, [2, 0, 1])]);
  assert.equal(answers.next.from, 'questions');
  assert.match(answers.next.because, /2 of 6 first answers/);
  const rounds = profile(listening, [], [round(20, 2), round(21, 3)]);
  assert.equal(rounds.next.from, 'skill');
  assert.match(rounds.next.text, /Sight words/);
  assert.equal(profile(listening).next.from, 'pattern');
});

test('story questions compare the latest stories with the ones before, for this reader only', () => {
  const sessions = [...[10, 11, 12, 13, 14].map(n => read(n, [0, 1, 1])), ...[20, 21, 22, 23, 24].map(n => read(n, [0, 0, 0])), read(25, [1, 1, 1], 'r2')];
  const p = profile({}, sessions);
  assert.deepEqual(p.questions, { correct: 15, total: 15, stories: 5, earlier: { correct: 5, total: 15 }, missed: [] });
  assert.equal(p.next.from, 'steady');
  const low = profile({}, [read(20, [1, 0, 2])]);
  assert.deepEqual(low.questions.missed, [{ title: 'The Pond', question: 'Who swam?' }, { title: 'The Pond', question: 'Why?' }]);
  assert.equal(low.next.from, 'steady', 'Three answers are too few to say anything.');
});

test('saved words split into practicing and known, and the profile changes nothing it reads', () => {
  const word = (text: string, mastered: boolean): SavedWord => ({ readerId: 'r1', storyId: 'pond', word: text, definition: 'A thing.', hint: 'Look.', mastered });
  const words = [...['gust', 'brim', 'pond', 'reed', 'drift'].map(w => word(w, false)), word('duck', true)];
  const input = { patch: { practiceWords: [heard('ship', 2)] }, sessions: [read(20, [0, 0, 0])], practices: [round(20, 5)], words };
  const copy = structuredClone(input);
  const p = profile(input.patch, input.sessions, input.practices, input.words);
  assert.deepEqual(input, copy);
  assert.deepEqual(p.vocabulary, { practicing: ['gust', 'brim', 'pond', 'reed', 'drift'], known: 1 });
  assert.equal(p.next.from, 'vocabulary');
  assert.deepEqual(Object.keys(p).sort(), ['heard', 'lessons', 'next', 'patterns', 'questions', 'skills', 'vocabulary']);
});
