import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import {
  WEB_LISTENING_ENABLED, helpWord, listeningAllowed, listeningAttempt, listeningMessage,
  listeningState, SILENCE_MS, STALL_MS,
} from '../src/listening-state.ts';
import { copyAppData, createDefaultData } from '../src/data-schema.ts';
import { readingStep, storyScore } from '../src/reading-flow.ts';
import { buildLearningPlan, getWeeklySummary } from '../src/learning-plan.ts';
import type { Session, Story } from '../src/types.ts';

const source = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const story: Story = JSON.parse(source('src/stories-starting.json'))[0];

test('browser access is gated before discovery even with an old enabled preference', () => {
  assert.equal(WEB_LISTENING_ENABLED, false);
  assert.equal(listeningAllowed('web'), false);
  assert.equal(listeningAllowed('ios'), true);
  assert.equal(listeningAllowed('android'), true);
  assert.equal(createDefaultData().settings.voiceEnabled, false);
  const hook = source('src/useReadingVoice.ts');
  assert.match(hook, /if \(!listeningAllowed\(Platform.OS\)\) return null;\s+const browser/);
  assert.match(hook, /lang: 'en-US'/);
  assert.match(hook, /recordingOptions: \{ persist: false \}/);
  assert.doesNotMatch(source('public/phone.html'), /allow="[^"]*microphone/);
});

test('an inactive microphone has no prompt and a quiet one stops gently', () => {
  assert.equal(listeningMessage[listeningState({ status: 'off' })], '');
  const attempt = listeningAttempt('Up we go.', 20);
  assert.equal(attempt.snapshot(20 + SILENCE_MS - 1).state, 'off');
  assert.equal(attempt.snapshot(20 + SILENCE_MS).state, 'stopped');
  assert.equal(attempt.snapshot(25, 'ended').state, 'stopped');
  assert.equal(listeningMessage.stopped, 'Listening stopped. You can keep reading.');
});

test('partial speech can recover and repeated callbacks cannot postpone a stall', () => {
  const a = listeningAttempt('We see the sun.', 0);
  a.receive('wee', false, 50);
  assert.equal(a.snapshot(50).state, 'off');
  a.receive('we see', false, 100);
  assert.equal(a.snapshot(100).state, 'following');
  a.receive('we see', false, 4000);
  assert.equal(a.snapshot(100 + STALL_MS - 1).state, 'following');
  assert.equal(a.snapshot(100 + STALL_MS).state, 'unsure');
  a.receive('we see da sun', true, 6000);
  assert.deepEqual(a.snapshot(6000).indices, [0, 1, 3]);
  assert.equal(a.snapshot(6000).state, 'following');
  assert.equal(a.snapshot(6000 + SILENCE_MS).state, 'stopped');
});

test('a few coincidental matches in noise trigger help, with no recognized text returned', () => {
  const a = listeningAttempt('Go to the pond.', 0);
  a.receive('go zyxwibble puddle tree', true, 400);
  assert.deepEqual(a.snapshot(400), { state: 'unsure', indices: [0], next: 400 + SILENCE_MS });
  assert.equal(a.snapshot(401, 'ended').state, 'unsure');
  assert.equal(listeningState({ status: 'stopped' }), 'stopped');
  assert.equal(listeningMessage.unsure, "I'm not sure I heard that. That's on me, not you.");
  assert.deepEqual(listeningAttempt('Go to the pond.', 401).snapshot(401).indices, []);
});

test('an interim guess can change before the device closes, with no final mismatch', () => {
  const a = listeningAttempt('On our way.', 0);
  a.receive('unrelated animal noises', false, 30);
  assert.equal(a.snapshot(30).state, 'unsure');
  assert.equal(a.snapshot(31, 'ended').state, 'stopped');
  a.receive('on our way', true, 80);
  assert.equal(a.snapshot(80 + STALL_MS).state, 'following');
  assert.equal(a.snapshot(80 + STALL_MS).next, 80 + SILENCE_MS);
});

test('separate and cumulative phrases preserve order without duplicating the prefix', () => {
  const a = listeningAttempt('Go go — to the gate.', 0);
  a.receive('go', true, 10);
  a.receive('go', true, 11);
  assert.deepEqual(a.snapshot(11).indices, [0]);
  a.receive('go go', true, 20);
  assert.deepEqual(a.snapshot(20).indices, [0, 1]);
  a.receive('to a the', false, 30);
  assert.deepEqual(a.snapshot(30).indices, [0, 1, 3, 4]);
  a.receive('to the gate', true, 40);
  assert.deepEqual(a.snapshot(40).indices, [0, 1, 3, 4, 5]);
  assert.equal(a.snapshot(40 + STALL_MS).state, 'following');
});

test('word help selects only book text and skips punctuation', () => {
  assert.equal(helpWord('— One … two.', []), 'One');
  assert.equal(helpWord('— One … two.', [1]), 'two.');
  assert.equal(helpWord('— One … two.', [1, 3]), 'One');
  assert.equal(helpWord('…', []), undefined);
});

test('every listening path keeps all pages, quiz scores, next steps and weekly results identical', () => {
  const pages = story.paragraphs.map(p => [p]);
  const answers = story.questions.map((q, i) => i === 1 ? (q.correctIndex + 1) % q.options.length : q.correctIndex);
  const completedAt = '2020-03-10T12:00:00.000Z';
  function finish(path: 'off' | 'denied' | 'error' | 'silence' | 'noise' | 'substitution' | 'repeat' | 'correction') {
    let page = 0;
    for (const [index, passage] of story.paragraphs.entries()) {
      const attempt = listeningAttempt(passage, 0);
      const first = passage.split(' ')[0];
      if (path === 'off' || path === 'denied' || path === 'error') {
        const status = path === 'off' ? 'off' : 'stopped';
        assert.equal(listeningState({ status }), status);
      } else {
        if (path === 'noise') attempt.receive('blorble wizzle zib', true, 10);
        if (path === 'substitution') attempt.receive(['da', ...passage.split(' ').slice(1)].join(' '), true, 10);
        if (path === 'repeat') attempt.receive(first + ' ' + first + ' ' + passage, true, 10);
        if (path === 'correction') attempt.receive('blorble ' + passage, true, 10);
        const { state } = attempt.snapshot(path === 'silence' ? SILENCE_MS : 20);
        assert.equal(state, path === 'noise' ? 'unsure' : path === 'silence' ? 'stopped' : 'following');
      }
      assert.equal(page, index);
      const next = readingStep(pages, page, 0, false, 1);
      assert.equal(next.disabled, false);
      assert.equal(next.quiz, index === pages.length - 1);
      page = next.page;
    }
    const session: Session = {
      id: 'session', readerId: 'reader-1', storyId: story.id, completedAt, seconds: 90, answers,
      correct: storyScore(story.questions, answers), total: story.questions.length,
      usedListening: path !== 'off' && path !== 'denied',
    };
    return {
      stars: session.correct,
      plan: buildLearningPlan([story], story.level, [session], []),
      week: getWeeklySummary([session], 0, new Date(completedAt)),
    };
  }
  const baseline = finish('off');
  assert.equal(baseline.stars, 2);
  for (const path of ['denied', 'error', 'silence', 'noise', 'substitution', 'repeat', 'correction'] as const) {
    assert.deepEqual(finish(path), baseline, path);
  }
});

test('saving discards extra speech fields even when a malformed session contains them', () => {
  const data = createDefaultData();
  const session = {
    id: 'one', storyId: story.id, readerId: 'reader-1', completedAt: '2020-05-01T12:00:00Z',
    seconds: 10, answers: [0], correct: 1, total: 1, usedListening: true,
  };
  const extra = { ...session, transcript: 'zyxwibble', matchedIndices: [1], coverage: .5, heardWords: 1, highlights: [1] };
  data.sessions.push(extra);
  assert.deepEqual(copyAppData(data).sessions, [session]);
});

test('speech stays out of persistence, CSV, scoring, plans, carry-over and groups', () => {
  // Scan the whole app, including carry-over.ts and small-groups.ts when Task 1 is present.
  const files = readdirSync(new URL('../src/', import.meta.url))
    .filter(name => /\.tsx?$/.test(name) && !['reading-engine.ts', 'listening-state.ts', 'useReadingVoice.ts'].includes(name));
  for (const path of ['App.tsx', ...files.map(file => 'src/' + file)]) {
    assert.doesNotMatch(source(path), /\b(matchedIndices|coverage|heardWords|transcript)\b/i, path);
  }
  const reader = source('src/ReaderScreen.tsx');
  assert.doesNotMatch(reader, /What the listener heard/);
  assert.match(reader, /label: 'Keep going', action: \(\) => void move\(nextStep\)/);
  for (const path of ['src/useReadingVoice.ts', 'src/listening-state.ts']) {
    assert.doesNotMatch(source(path), /console\.|AsyncStorage|localStorage|fetch\(/, path);
  }
});
