import { carryStatus } from './carry-over.ts';
import { skillReport } from './growth.ts';
import { toPractice, type Why } from './practice-words.ts';
import { lessons } from './word-path.ts';
import type { PracticeResult, Reader, SavedWord, Session, Story } from './types';

/**
 * One picture of a reader, joined from the work already saved on this device across every session.
 * Nothing new is saved and nothing here changes a score, a star, the plan or what a child sees.
 * It describes practice for a grown-up. It is not a reading level, a grade or a diagnosis.
 *
 * Words from reading out loud come from the device's hearing, which can be wrong. They are kept apart,
 * called words to visit again, and they shape the next step only when no other saved work points anywhere.
 */
export const PATTERN_WORDS = 2;   // a pattern is named when it holds this many words to visit again
export const RECENT_STORIES = 5;  // first answers are read from this many finished stories
export const ENOUGH_TRIES = 5;    // fewer tries than this say nothing yet
export const NEEDS_PRACTICE = .7; // below this share of right first tries, a skill is offered for practice
// These four numbers are starting choices to adjust with real readers. They are not research claims.

const teams = ['ee', 'ai', 'oa', 'oo', 'sh', 'ch', 'ng', 'ck', 'st', 'sl'] as const;
/** The word lesson whose spelling pattern a printed word shows, by its letters alone. */
export function patternOf(word: string): string | undefined {
  const letters = word.toLowerCase().replace(/[^a-z]/g, '');
  const team = teams.find(t => letters.includes(t));
  if (team) return team;
  const vowels = letters.match(/[aeiou]/g) ?? [];
  // One vowel letter closed by a consonant, as in cat and hand.
  return vowels.length === 1 && /[^aeiouyw]$/.test(letters) ? vowels[0] : undefined;
}

type Tally = { correct: number; total: number };
export type Profile = {
  heard: { word: string; times: number; why: Why }[];
  patterns: { unit: string; title: string; words: string[]; times: number }[];
  lessons: { carried: string[]; learning: string[]; revisit: string[] };
  skills: { name: string; correct: number; total: number; review: string[] }[];
  questions: Tally & { stories: number; earlier?: Tally; missed: { title: string; question: string }[] };
  vocabulary: { practicing: string[]; known: number };
  next: { from: 'paper' | 'revisit' | 'questions' | 'skill' | 'pattern' | 'heard' | 'vocabulary' | 'start' | 'steady'; text: string; because: string };
};

const share = ({ correct, total }: Tally) => total ? correct / total : 1;
const list = (items: readonly string[]) => items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];

export function instructionalProfile(reader: Reader, sessions: readonly Session[], practices: readonly PracticeResult[],
  words: readonly SavedWord[], stories: readonly Story[], now = new Date()): Profile {
  const mine = <T extends { readerId: string }>(rows: readonly T[]) => rows.filter(row => row.readerId === reader.id);
  const history = mine(practices), saved = mine(words);
  const finished = mine(sessions).filter(s => Date.parse(s.completedAt) <= now.getTime())
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  // Reading out loud: words still on the list, most often first.
  const heard = toPractice(reader.practiceWords).map(({ word, times, why }) => ({ word, times, why }))
    .sort((a, b) => b.times - a.times || a.word.localeCompare(b.word));
  const byUnit = new Map<string, { words: string[]; times: number }>();
  for (const { word, times } of heard) {
    const unit = patternOf(word);
    if (!unit) continue;
    const row = byUnit.get(unit) ?? { words: [], times: 0 };
    if (!row.words.includes(word.toLowerCase())) row.words.push(word.toLowerCase());
    row.times += times;
    byUnit.set(unit, row);
  }
  const patterns = lessons.filter(l => (byUnit.get(l.id)?.words.length ?? 0) >= PATTERN_WORDS)
    .map(l => ({ unit: l.id, title: l.title, ...byUnit.get(l.id)! })).sort((a, b) => b.times - a.times);

  // Word lessons: what a grown-up saw on paper.
  const carry = carryStatus(history, reader.carry, reader.level, now);
  const titles = (status: string) => carry.filter(row => row.status === status).map(row => row.title);
  const helped = carry.find(row => row.latest && row.latest.result !== 'alone');
  const due = carry.find(row => row.status === 'revisit');

  // Practice rounds: the latest three rounds of each skill, first tries only.
  const skills = skillReport(history, stories as Story[])
    .filter(row => row.total >= ENOUGH_TRIES && share(row) < NEEDS_PRACTICE)
    .map(({ name, correct, total, review }) => ({ name, correct, total, review }))
    .sort((a, b) => share(a) - share(b));

  // Story questions: first answers in the latest stories, beside the stories before them.
  const tally = (rows: readonly Session[]): Tally => ({ correct: rows.reduce((n, s) => n + s.correct, 0), total: rows.reduce((n, s) => n + s.total, 0) });
  const recent = finished.slice(0, RECENT_STORIES), before = finished.slice(RECENT_STORIES, 2 * RECENT_STORIES);
  const missed = recent.flatMap(s => {
    const story = stories.find(item => item.id === s.storyId);
    return story ? s.answers.flatMap((answer, i) => story.questions[i] && answer !== story.questions[i].correctIndex
      ? [{ title: story.title, question: story.questions[i].question }] : []) : [];
  }).slice(0, 6);
  const questions = { ...tally(recent), stories: recent.length, ...(before.length ? { earlier: tally(before) } : {}), missed };

  const vocabulary = { practicing: saved.filter(w => !w.mastered).map(w => w.word), known: saved.filter(w => w.mastered).length };

  const quiet = !finished.length && !history.length && !heard.length && !saved.length && !(reader.carry ?? []).length;
  const next: Profile['next'] = helped
    ? { from: 'paper', text: `Try the ${helped.title} lesson on paper again.`, because: `On paper, “${helped.latest!.word}” was not yet read or spelled alone.` }
    : due
      ? { from: 'revisit', text: `Check ${due.title} on paper once more.`, because: 'It carried over on paper four or more weeks ago. A fresh check shows whether it has stayed.' }
      : questions.total >= ENOUGH_TRIES && share(questions) < NEEDS_PRACTICE
        ? { from: 'questions', text: 'Look back in the story together before choosing an answer.', because: `${questions.correct} of ${questions.total} first answers were right in the last ${questions.stories} ${questions.stories === 1 ? 'story' : 'stories'}.` }
        : skills.length
          ? { from: 'skill', text: `Play a round of ${skills[0].name}.`, because: `${skills[0].correct} of ${skills[0].total} first tries were right in the latest rounds.` }
          : patterns.length
            ? { from: 'pattern', text: `Open the ${patterns[0].title} word lesson.`, because: `${list(patterns[0].words.slice(0, 4))} share this pattern and came up when reading out loud. The device can mishear, so these are words to try again, not mistakes.` }
            : heard.length >= 3
              ? { from: 'heard', text: 'Visit the words to visit again in Practice.', because: `${heard.length} words are waiting there. The device can mishear, so these are words to try again, not mistakes.` }
              : vocabulary.practicing.length >= ENOUGH_TRIES
                ? { from: 'vocabulary', text: 'Take the saved word quiz.', because: `${vocabulary.practicing.length} saved words are still marked for practice.` }
                : quiet
                  ? { from: 'start', text: 'Read a first story together.', because: 'No finished work is saved for this reader yet.' }
                  : { from: 'steady', text: 'Keep the daily reading going.', because: 'The saved work shows no difficulty that repeats.' };

  return { heard: heard.slice(0, 12), patterns, lessons: { carried: titles('carries-over'), learning: titles('learning'), revisit: titles('revisit') }, skills, questions, vocabulary, next };
}
