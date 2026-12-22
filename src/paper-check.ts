import { addCarry, carryStatus, isUntaught, type CarryNote, type CarryResult, type CarryStatus } from './carry-over.ts';
import { carryWords, pickCarryWord } from './carry-words.ts';
import { localDateKey } from './reading-engine.ts';
import { beginLesson, pathPlan } from './word-path.ts';
import type { AppData, PracticeResult, Reader } from './types.ts';

// A review build must explicitly opt in until the wording and word bank are reviewed.
export const paperCheckEnabled = process.env.EXPO_PUBLIC_PAPER_CHECK_PREVIEW === '1';

export const adultStatus: Record<CarryStatus, string> = {
  new: 'Not started', learning: 'Learning', ready: 'Ready for a paper check',
  'carries-over': 'Carries over to paper', revisit: 'Worth another look',
};
export const childStatus: Record<CarryStatus, string> = {
  new: '', learning: 'Growing', ready: 'Ready to show someone',
  'carries-over': 'You can use it anywhere', revisit: "Let's try it again",
};
export const results: Record<CarryResult, string> = { alone: 'Alone', help: 'With help', 'not-yet': 'Not yet' };

function latestFor(reader: Reader, unit: string, now: Date) {
  const today = localDateKey(now);
  // addCarry prepends, so the first observation wins ties on the same day.
  return (reader.carry ?? []).filter(n => n.unit === unit && n.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function unfinishedRead(notes: CarryNote[], now: Date) {
  const read = notes[0];
  if (read?.task !== 'read' || !carryWords[read.unit]?.read.includes(read.word)) return;
  // A month-old observation is due for another look. Start with a fresh pair.
  if (Date.parse(localDateKey(now)) - Date.parse(read.date) >= 28 * 86400000) return;
  return read;
}

export function paperOverview(reader: Reader, practices: PracticeResult[], now = new Date()) {
  const history = practices.filter(row => row.readerId === reader.id);
  const states = carryStatus(history, reader.carry, reader.level, now)
    .filter(row => Object.hasOwn(carryWords, row.unit))
    .map(row => {
      const notes = latestFor(reader, row.unit, now);
      return { ...row, pending: unfinishedRead(notes, now), read: notes.find(n => n.task === 'read'),
        spell: notes.find(n => n.task === 'spell') };
    });
  const carried = states.filter(row => row.status === 'carries-over');
  const { next, items } = pathPlan(history, reader.level, now);
  const lastTried = items.filter(i => i.last).sort((a, b) =>
    Date.parse(b.last!.completedAt) - Date.parse(a.last!.completedAt))[0];
  const suggested = states.find(row => row.pending)
    ?? states.find(row => row.status === 'revisit')
    ?? states.find(row => row.status === 'ready')
    ?? states.find(row => row.unit === reader.path?.unit)
    ?? states.find(row => row.unit === lastTried?.lesson.id && !row.latest)
    ?? states.find(row => row.unit === next.lesson.id && !row.latest)
    ?? states.find(row => !row.latest) ?? states[0];
  return { states, carried, suggested };
}

export type PaperCheck = {
  readerId: string;
  unit: string;
  readWord: string;
  spellWord: string;
  read?: CarryResult;
  spell?: CarryResult;
  step: 'read' | 'record-read' | 'spell' | 'record-spell' | 'next';
};

export function beginCheck(reader: Reader, unit: string, now = new Date()): PaperCheck {
  if (!Object.hasOwn(carryWords, unit)) throw new Error('No paper words for this lesson');
  const notes = latestFor(reader, unit, now);
  const pending = unfinishedRead(notes, now);
  const readWord = pending?.word ?? pickCarryWord(unit, 'read', notes);
  const spellWord = pickCarryWord(unit, 'spell', notes, readWord);
  return { unit, readerId: reader.id, readWord, spellWord, read: pending?.result, step: pending ? 'spell' : 'read' };
}

export function promptShown(check: PaperCheck): PaperCheck {
  if (check.step === 'read') return { ...check, step: 'record-read' };
  if (check.step === 'spell') return { ...check, step: 'record-spell' };
  return check;
}

export function recordAnswer(check: PaperCheck, result: CarryResult) {
  const task = check.step === 'record-read' ? 'read' : check.step === 'record-spell' ? 'spell' : undefined;
  if (!task || check[task] || (task === 'spell' && !check.read)) return;
  const word = task === 'read' ? check.readWord : check.spellWord;
  if (check.readWord === check.spellWord || !carryWords[check.unit]?.[task]?.includes(word) || !isUntaught(word)) return;
  const note: Omit<CarryNote, 'date'> = { unit: check.unit, task, word, result };
  const next: PaperCheck = { ...check, [task]: result, step: task === 'read' ? 'spell' : 'next' };
  return { note, next };
}

export function saveAnswer(data: AppData, readerId: string, note: Omit<CarryNote, 'date'>, now = new Date()): AppData {
  if (data.activeReaderId !== readerId) return data;
  return { ...data, readers: data.readers.map(r => r.id !== readerId ? r : {
    ...r, carry: addCarry(r.carry, note, now),
  }) };
}

export function nextStep(check: PaperCheck) {
  if (check.step !== 'next' || !check.read || !check.spell) return;
  const together = check.read !== 'alone' || check.spell !== 'alone';
  return {
    together,
    text: together ? 'Good to know. Build the word together, then try a new one another day.'
      : "This sound carries over. Look for it in tonight's book.",
  };
}

// Keep an in-progress lesson unless the adult explicitly chooses to switch.
export function practiceAfterCheck(reader: Reader, practices: PracticeResult[], unit: string) {
  const history = practices.filter(row => row.readerId === reader.id);
  const item = pathPlan(history, reader.level).items.find(i => i.lesson.id === unit);
  if (!item) return;
  const current = reader.path;
  return { replace: !!current && current.unit !== unit,
    draft: current?.unit === unit ? current : beginLesson(unit, item.form) };
}
