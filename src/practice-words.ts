import { localDateKey, normalize, tokenize } from './reading-engine.ts';
import { readingSentences } from './reading-flow.ts';

/**
 * Printed words a reader may want to visit again. Each one names a word on a page and why
 * it was offered. What the device heard is never part of this record.
 */
export type Why = 'skipped' | 'changed' | 'paused';
export type PracticeWord = {
  word: string; storyId: string; page: number; why: Why;
  /** The latest local day it was offered, and how many readings offered it. */
  date: string; times: number;
  /** The reader says they can read it now. */
  known?: boolean;
};

export const MAX_PRACTICE_WORDS = 200;
const reasons = ['skipped', 'changed', 'paused'];

export function isDay(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}
const label = (value: unknown, max: number) => typeof value === 'string' && value.trim().length > 0 && value.length <= max
  && !/[\u0000-\u001f\u007f-\u009f]/u.test(value);

export function validPracticeWords(value: unknown): value is PracticeWord[] {
  return Array.isArray(value) && value.length <= MAX_PRACTICE_WORDS && value.every(item => !!item && typeof item === 'object'
    && label(item.word, 80) && label(item.storyId, 100) && Number.isInteger(item.page) && item.page >= 0 && item.page <= 500
    && reasons.includes(item.why) && isDay(item.date) && Number.isInteger(item.times) && item.times >= 1 && item.times <= 10_000
    && (item.known === undefined || typeof item.known === 'boolean'));
}
export const copyPracticeWords = (words: PracticeWord[]): PracticeWord[] =>
  words.map(({ word, storyId, page, why, date, times, known }) => ({ word, storyId, page, why, date, times, ...(known !== undefined ? { known } : {}) }));

const same = (a: string, b: string) => normalize(a) === normalize(b);

/**
 * Add the words from one page, newest first. A word is listed once, with a count.
 * A word the reader had marked as known comes back when it is offered again.
 */
export function collectWords(list: PracticeWord[] | undefined, found: readonly { word: string; why: Why }[],
  place: { storyId: string; page: number }, now = new Date()): PracticeWord[] {
  let words = list ?? [];
  for (const { word, why } of found) {
    const earlier = words.find(item => same(item.word, word));
    words = [{ word, ...place, why, date: localDateKey(now), times: Math.min(10_000, (earlier?.times ?? 0) + 1) }, ...words.filter(item => item !== earlier)];
  }
  return words.slice(0, MAX_PRACTICE_WORDS);
}
export const markWord = (list: PracticeWord[] | undefined, word: string, known: boolean): PracticeWord[] =>
  (list ?? []).map(item => same(item.word, word) ? { ...item, known } : item);
export const removeWord = (list: PracticeWord[] | undefined, word: string): PracticeWord[] =>
  (list ?? []).filter(item => !same(item.word, word));

/** Words the reader has marked as ones they can read. */
export const knownWords = (list: PracticeWord[] | undefined) => (list ?? []).filter(item => item.known);
/** Words still to practice. */
export const toPractice = (list: PracticeWord[] | undefined) => (list ?? []).filter(item => !item.known);

/** The line in the story that holds the word, so it is practiced in context. */
export function lineFor({ word, page }: Pick<PracticeWord, 'word' | 'page'>, paragraphs: readonly string[] | undefined): string | undefined {
  const holds = (text: string) => tokenize(text.replace(/[-–—]/gu, ' ')).concat(tokenize(text)).some(token => same(token, word));
  const text = [paragraphs?.[page], ...(paragraphs ?? [])].find(paragraph => paragraph && holds(paragraph));
  return text && readingSentences(text).find(holds);
}

/** For the grown-up report. It says what the device noticed and claims nothing about the reader. */
export const reasonText: Record<Why, string> = {
  skipped: 'Not heard',
  changed: 'Heard as another word',
  paused: 'A long pause here',
};
