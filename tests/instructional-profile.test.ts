import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carryStatus } from '../src/carry-over.ts';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { garden } from '../src/growth.ts';
import { instructionalProfile, patternOf } from '../src/instructional-profile.ts';
import { buildLearningPlan } from '../src/learning-plan.ts';
import { collectStars } from '../src/stars.ts';
import { pathPlan } from '../src/word-path.ts';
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
  assert.equal(p.next.from, 'start', 'Words the device heard are listed. They never choose the next step.');
  assert.doesNotMatch(JSON.stringify(p), /mistake|wrong|error|mispronounc|accura|percent|per minute/i);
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


test('whatever the device heard, the next step and every other finding stay the same', () => {
  // A small fixed generator, so the same 300 cases run every time.
  let seed = 20261226;
  const pick = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const pool = ['ship', 'wish', 'rain', 'cat', 'hand', 'stop', 'sleep', 'duck', 'meadow', 'garden', 'boat', 'moon', 'chin', 'ring', 'slip', 'red', 'sun', 'pig', 'hop'];
  const whys = ['skipped', 'changed', 'paused'] as const;
  const histories: [Partial<Reader>, Session[], PracticeResult[], SavedWord[]][] = [
    [{}, [], [], []],
    [{ carry: [{ unit: 'a', task: 'read', word: 'jam', result: 'help', date: '2026-12-20' }] }, [], [], []],
    [{}, [read(20, [1, 1, 0]), read(21, [2, 0, 1])], [], []],
    [{}, [read(20, [0, 0, 0])], [round(20, 2), round(21, 3)], []],
    [{}, [read(20, [0, 0, 0])], [round(20, 5)], ['gust', 'brim', 'pond', 'reed', 'drift'].map(w => ({ readerId: 'r1', storyId: 'pond', word: w, definition: 'A thing.', hint: 'Look.', mastered: false }))],
  ];
  for (const [patch, sessions, practices, words] of histories) {
    const quiet = profile(patch, sessions, practices, words);
    for (let n = 0; n < 60; n++) {
      const practiceWords = Array.from({ length: pick(40) }, () => heard(pool[pick(pool.length)], 1 + pick(9), { why: whys[pick(3)], ...(pick(4) ? {} : { known: true }) }));
      const loud = profile({ ...patch, practiceWords }, sessions, practices, words);
      for (const part of ['next', 'questions', 'skills', 'lessons', 'vocabulary'] as const) assert.deepEqual(loud[part], quiet[part], `${part} changed after listening case ${n}`);
    }
  }
});

test('in English and in Spanish, words the device was unsure of change no score, mastery, placement or next lesson', () => {
  const unsure = {
    en: [heard('ship', 4), heard('wish', 3, { why: 'changed' }), heard('rain', 2, { why: 'paused' }), heard('chin', 5)],
    es: [heard('chico', 4), heard('niño', 3, { why: 'changed' }), heard('árbol', 2, { why: 'paused' }), heard('lluvia', 5)],
  };
  const verified = {
    sessions: [read(20, [0, 1, 0]), read(21, [0, 0, 0])],
    practices: [round(20, 4), { id: 'p9', readerId: 'r1', activity: 'path', correct: 2, total: 2, completedAt: new Date(2026, 11, 22, 9).toISOString(),
      attempts: [{ key: 'a.0.spell', right: true }, { key: 'a.0.meaning', right: true }] } as PracticeResult],
    words: [{ readerId: 'r1', storyId: 'pond', word: 'gust', definition: 'A quick wind.', hint: 'A gust.', mastered: true } as SavedWord],
    carry: [{ unit: 'a', task: 'read' as const, word: 'jam', result: 'alone' as const, date: '2026-12-21' }],
  };
  for (const language of ['en', 'es'] as const) for (const evidence of [false, true]) for (const spanishHelp of [false, true]) {
    const base: Reader = { ...reader, level: 'Growing', spanish: spanishHelp, ...(evidence ? { carry: verified.carry } : {}) };
    const sessions = evidence ? verified.sessions : [], practices = evidence ? verified.practices : [], words = evidence ? verified.words : [];
    const save = (r: Reader) => ({ ...createDefaultData(), activeReaderId: 'r1', readers: [r], sessions, practices, words });
    const before = save(base), after = save({ ...base, practiceWords: unsure[language] });
    const label = `${language}, ${evidence ? 'with' : 'without'} other saved work`;
    assert.ok(validateAppData(after), label);

    // Score: first answers, stars and the garden.
    assert.deepEqual(after.sessions, before.sessions, label);
    assert.deepEqual(collectStars(after).readers[0].stars, collectStars(before).readers[0].stars, label);
    assert.deepEqual(garden(after.sessions, after.practices, after.words), garden(before.sessions, before.practices, before.words), label);
    // Mastery: word lessons on paper, practice skills and words marked known.
    assert.deepEqual(carryStatus(after.practices, after.readers[0].carry, 'Growing', now), carryStatus(before.practices, before.readers[0].carry, 'Growing', now), label);
    // Placement: the reading group a grown-up chose.
    assert.equal(copyAppData(after).readers[0].level, 'Growing', label);
    // The next lesson, the learning plan and the profile's next step.
    assert.equal(pathPlan(after.practices, 'Growing', now).next.lesson.id, pathPlan(before.practices, 'Growing', now).next.lesson.id, label);
    assert.equal(JSON.stringify(buildLearningPlan([story], 'Growing', after.sessions, after.practices)), JSON.stringify(buildLearningPlan([story], 'Growing', before.sessions, before.practices)), label);
    const quiet = instructionalProfile(before.readers[0], sessions, practices, words, [story], now, language);
    const loud = instructionalProfile(after.readers[0], sessions, practices, words, [story], now, language);
    for (const part of ['next', 'questions', 'skills', 'lessons', 'vocabulary'] as const) assert.deepEqual(loud[part], quiet[part], `${label}: ${part}`);
    if (!evidence) assert.equal(loud.next.from, 'start', label + ': heard words alone are not evidence');
    // The words stay as optional practice. A heard word has no language tag yet, so it counts as English:
    // it is listed for English reading only, never sorted into a lesson for Spanish, and always stays saved.
    assert.equal(loud.heard.length, language === 'en' ? 4 : 0, label);
    assert.equal(loud.patterns.length > 0, language === 'en', label);
    assert.equal(after.readers[0].practiceWords?.length, 4, label);
    // Verified work is kept exactly.
    const kept = copyAppData(after);
    assert.deepEqual([kept.sessions, kept.practices, kept.words, kept.readers[0].carry], [after.sessions, after.practices, after.words, after.readers[0].carry], label);
  }
});

test('one child has separate English and Spanish evidence, including legacy English work', () => {
  const word = (text: string) => ({ readerId: 'r1', storyId: 'pond', word: text, definition: 'Example', hint: 'Look', mastered: false });
  const sessions = [read(1, [0,0,0]), { ...read(2, [1,1,1]), language: 'es' as const }];
  const words = [word('pond'), { ...word('lago'), language: 'es' as const }];
  const practices = [{ ...round(1, 0), language: 'es' as const }];
  const profile = (lang: string) => instructionalProfile(reader, sessions, practices, words, [story], now, lang);
  const en = profile('en'), es = profile('es');
  const bilingual = { ...reader, languages: { reading: 'es', screen: 'en', report: 'en' } as const };
  const directionsOnly = { ...reader, spanish: true, languages: { screen: 'es', report: 'es' } as const };
  assert.deepEqual(instructionalProfile(bilingual, sessions, practices, words, [story]), es);
  assert.deepEqual(instructionalProfile(directionsOnly, sessions, practices, words, [story]), en);
  assert.deepEqual(en.vocabulary.practicing, ['pond']);
  assert.deepEqual(es.vocabulary.practicing, ['lago']);
  assert.equal(en.questions.stories, 1);
  assert.equal(es.questions.stories, 1);
  assert.equal(en.questions.correct, 3);
  assert.equal(es.questions.correct, 0);
  assert.deepEqual(en.skills, []);
  assert.ok(es.skills.length > 0);
  assert.equal(instructionalProfile(reader, sessions.slice(0,1), [], [], [story], now, 'es').next.from, 'start');
});

test('English heard words are not listed in a Spanish profile, and they return with English', () => {
  const practiceWords = [heard('ship', 3), heard('wish', 2), heard('meadow', 1)];
  const english = instructionalProfile({ ...reader, practiceWords, languages: { reading: 'en' } }, [], [], [], [story], now);
  const spanish = instructionalProfile({ ...reader, practiceWords, languages: { reading: 'es' } }, [], [], [], [story], now);
  assert.deepEqual(english.heard.map(w => w.word), ['ship', 'wish', 'meadow']);
  assert.equal(english.patterns.length, 1);
  assert.deepEqual([spanish.heard, spanish.patterns], [[], []]);
  // Spanish directions alone do not hide them: the reading language decides.
  assert.equal(instructionalProfile({ ...reader, practiceWords, spanish: true }, [], [], [], [story], now).heard.length, 3);
  // Nothing is removed from the save by looking at another language.
  assert.equal(practiceWords.length, 3);
  for (const part of ['next', 'questions', 'skills', 'lessons', 'vocabulary'] as const) assert.deepEqual(spanish[part], instructionalProfile({ ...reader, languages: { reading: 'es' } }, [], [], [], [story], now)[part], part);
});

