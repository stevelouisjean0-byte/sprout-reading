import { beginSession, sessionStep, type SessionPlan, type SessionStep } from './ten-minutes.ts';
import { beginLesson, lessons, pathPlan, type Draft } from './word-path.ts';
import { localDateKey } from './reading-engine.ts';
import type { AppData, PracticeResult, Reader } from './types';

export type DailyReading = {
  plan: SessionPlan;
  step: SessionStep;
  seconds: number;
  draft: Draft;
  storyId: string;
};

export function currentLimit(plan: SessionPlan, reader: Reader) {
  const limitMinutes = reader.minutes ?? 10;
  return plan.limitMinutes === limitMinutes ? plan : { ...plan, limitMinutes };
}

/** The word and its matching paper page stay paired even after the lesson
 * score changes the next recommendation. A bookmark wins over a new story. */
export function dailyReading(reader: Reader, history: PracticeResult[], storyId: string,
  paused?: DailyReading, now = new Date()): DailyReading {
  if (paused && localDateKey(new Date(paused.plan.startedAt)) === localDateKey(now)) {
    if (paused.step === 'done' || paused.step === 'paper') return paused;
    const plan = currentLimit(paused.plan, reader);
    const draft = paused.step === 'word' && reader.path ? reader.path : paused.draft;
    return { ...paused, plan, draft, storyId };
  }
  const { next } = pathPlan(history, reader.level, now);
  const plan = beginSession(reader.minutes ?? 10, now.getTime());
  return {
    plan, step: sessionStep(plan, 0).step, seconds: 0, storyId,
    draft: reader.path ?? beginLesson(next.lesson.id, next.form),
  };
}

type Boundary = 'pause' | 'word' | 'story' | 'limit' | 'paper';

/** Only a user action may advance the routine. Pausing in the middle of an
 * overdue page must still let the reader finish it on their return. */
export function dailyBoundary(run: DailyReading, action: Boundary, seconds: number): DailyReading {
  if (action === 'pause') return { ...run, seconds };
  if (run.step === 'done' || (action !== 'limit' && run.step !== action)) return run;
  const plan = { ...run.plan };
  if (action === 'word') plan.wordDone = true;
  if (action === 'story') plan.storyDone = true;
  if (action === 'paper') plan.paperDone = true;
  return { ...run, seconds, plan, step: sessionStep(plan, seconds).step };
}

/** The remaining pages in the pack are guides, not lessons. */
export function paperPage(unit: string) {
  const index = lessons.findIndex(lesson => lesson.id === unit);
  return index >= 0 && index < 15 ? index + 1 : undefined;
}

export function paperLink(unit: string) {
  const page = paperPage(unit);
  return page ? `/Sprout-Reading-at-home.pdf#page=${page}` : undefined;
}

/** A paper step is a garden activity, independent of scores and observations.
 * The count belongs to the reader, so it follows any future ID change. */
export function addPaperStep(data: AppData, readerId: string): AppData {
  return {
    ...data,
    readers: data.readers.map(reader => reader.id !== readerId ? reader : {
      ...reader, paperSteps: Math.min(Number.MAX_SAFE_INTEGER, (reader.paperSteps ?? 0) + 1),
    }),
  };
}
