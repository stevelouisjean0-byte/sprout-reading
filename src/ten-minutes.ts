/**
 * One session: a word lesson, a story, then a page away from the screen.
 * The clock guides the plan. It never closes a story in the middle of a page.
 */
export type SessionStep = 'word' | 'story' | 'paper' | 'done';
export type SessionPlan = { startedAt: number; limitMinutes: number; wordDone: boolean; storyDone: boolean; paperDone: boolean };
export const LIMITS = [5, 10, 15, 20] as const;

export const beginSession = (limitMinutes: number, now = Date.now()): SessionPlan =>
  ({ startedAt: now, limitMinutes, wordDone: false, storyDone: false, paperDone: false });

/** Count active seconds only. Pass the sum the reader and lesson clocks already keep. */
export function sessionStep(plan: SessionPlan, activeSeconds: number): { step: SessionStep; timeUp: boolean } {
  const timeUp = activeSeconds >= plan.limitMinutes * 60;
  if (plan.paperDone) return { step: 'done', timeUp };
  if (timeUp || (plan.wordDone && plan.storyDone)) return { step: 'paper', timeUp };
  return { step: plan.wordDone ? 'story' : 'word', timeUp };
}
