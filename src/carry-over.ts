import { lessons, pathPlan, spelling } from './word-path.ts';
import { localDateKey } from './reading-engine.ts';
import type { Level, PracticeResult } from './types.ts';

/**
 * The carry-over check. A sound pattern "carries over" only when a grown-up has
 * seen the child use it on paper, in a word the lessons did not teach.
 * Screen success alone never sets this status. It is an observation, not a grade.
 */
export type CarryResult = 'alone' | 'help' | 'not-yet';
export type CarryNote = { unit: string; task: 'read' | 'spell'; word: string; result: CarryResult; date: string };
export type CarryStatus = 'new' | 'learning' | 'ready' | 'carries-over' | 'revisit';

const MAX_NOTES = 400;
const RECHECK_DAYS = 28;
const day = /^\d{4}-\d\d-\d\d$/;

export function isCarryNote(v: unknown): v is CarryNote {
  if (!v || typeof v !== 'object') return false;
  const n = v as CarryNote;
  return typeof n.unit === 'string' && lessons.some(l => l.id === n.unit)
    && (n.task === 'read' || n.task === 'spell')
    && typeof n.word === 'string' && /^[a-z]{2,16}$/.test(n.word)
    && ['alone', 'help', 'not-yet'].includes(n.result)
    && typeof n.date === 'string' && day.test(n.date) && Number.isFinite(Date.parse(n.date))
    && new Date(n.date).toISOString().slice(0, 10) === n.date;
}
export const validCarry = (v: unknown): v is CarryNote[] => Array.isArray(v) && v.length <= MAX_NOTES && v.every(isCarryNote);
export const copyCarry = (notes: CarryNote[]): CarryNote[] =>
  notes.map(({ unit, task, word, result, date }) => ({ unit, task, word, result, date }));

export function addCarry(notes: CarryNote[] | undefined, note: Omit<CarryNote, 'date'>, now = new Date()): CarryNote[] {
  return [{ ...note, date: localDateKey(now) }, ...(notes ?? [])].slice(0, MAX_NOTES);
}

/** Words that already appear as lesson targets cannot prove transfer. */
export function isUntaught(word: string): boolean {
  return !lessons.some(l => [l.model, l.guide, l.forms[0].target, l.forms[1].target].some(w => spelling(w) === word));
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function carryStatus(history: PracticeResult[], notes: CarryNote[] | undefined, level: Level, now = new Date()) {
  const today = localDateKey(now);
  return pathPlan(history, level, now).items.map(item => {
    const seen = (notes ?? []).filter(n => n.unit === item.lesson.id && n.date <= today)
      .sort((a, b) => b.date.localeCompare(a.date));
    const latest = seen[0];
    const read = seen.find(n => n.task === 'read'), spell = seen.find(n => n.task === 'spell');
    // Preserve prior observations even if a later lesson teaches that word.
    // Only independent evidence on untaught words can establish transfer.
    const both = read?.result === 'alone' && spell?.result === 'alone' && isUntaught(read.word) && isUntaught(spell.word);
    const oldest = both ? [read!.date, spell!.date].sort()[0] : '';
    const status: CarryStatus = both ? (daysBetween(oldest, today) >= RECHECK_DAYS ? 'revisit' : 'carries-over')
      : [read, spell].some(n => n && n.result !== 'alone') ? 'learning'
      : item.repeated ? 'ready'
      : item.last || latest ? 'learning' : 'new';
    return { unit: item.lesson.id, title: item.lesson.title, status, latest, onScreen: item.repeated };
  });
}
