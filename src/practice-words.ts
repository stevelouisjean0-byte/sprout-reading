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
