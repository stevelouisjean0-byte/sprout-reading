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

/** A choice rests once it is tried. When the answer is shown it is the only one left to tap, so nobody can guess their way through. */
export const canTry = <T>(tries: Tries<T>, choice: T, answer: T): boolean =>
  !tries.found && !tries.missed.includes(choice) && (helpFor(tries) !== 'show' || choice === answer);

/** The same words everywhere: Try again after a miss, Great job once the answer is found, however many tries it took. */
export const againLines = {
  found: 'Great job!',
  clue: 'Try again. Here is a clue.',
  show: 'Try again. Let’s find it together.',
  tried: 'You tried this one',
  tap: (answer: string) => `Here is the answer: ${answer.replace(/[.!?]+$/u, '')}. Tap it to keep going.`,
};
