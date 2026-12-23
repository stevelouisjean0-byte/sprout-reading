/**
 * A question stays open until the child chooses the right answer. Every try is welcome, and only the first one
 * is kept as a first try. Nothing about the others is saved.
 */
export type Tries<T> = { first?: T; missed: T[]; found: boolean };
export const noTries = <T>(): Tries<T> => ({ missed: [], found: false });

export function tryAnswer<T>(tries: Tries<T>, choice: T, answer: T): Tries<T> {
  if (tries.found || tries.missed.includes(choice)) return tries;
  const first = tries.missed.length ? tries.first : choice;
  return choice === answer ? { first, missed: tries.missed, found: true } : { first, missed: [...tries.missed, choice], found: false };
}

/**
 * What helps next. One miss brings a clue and never the answer. Two misses show the answer, and the child
 * still chooses it to go on.
 */
export const helpFor = ({ found, missed }: Tries<unknown>): 'ask' | 'clue' | 'show' | 'found' =>
  found ? 'found' : missed.length > 1 ? 'show' : missed.length ? 'clue' : 'ask';

/** Shown beside every question that is being tried again. */
export const againLines = {
  clue: 'Try again. Here is a clue.',
  show: 'Let’s find it together.',
  tried: 'You tried this one',
  tap: (answer: string) => `Here is the answer: ${answer.replace(/[.!?]+$/u, '')}. Tap it to keep going.`,
};
