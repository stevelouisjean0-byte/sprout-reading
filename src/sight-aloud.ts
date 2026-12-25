import { spoken, type Follow } from './read-with-me.ts';
import { normalize, tokenize } from './reading-engine.ts';
import { everySightWord } from './sight-sets.ts';
import { sameSound, soundsLike } from './word-sounds.ts';

/** How long to wait for a first sound, and how long after the last one. */
export const FIRST_MS = 7_000, AFTER_MS = 1_800;

/**
 * Family and community pronunciations count, so "wif" is "with" and "tree" is "three".
 * Another word from the list does not, because "was" on the card may have been read as "were".
 * That is not a wrong answer. It only means Sprout cannot say "Great job!"
 */
export const saidWord = (card: string, heard: string) => sameSound(card, heard) || (!everySightWord.has(heard) && soundsLike(card, heard));

/**
 * Listens for one word on a card. It can only ever say "heard" or nothing at all.
 * What the device returns is compared at once and never kept.
 */
export function listenForWord(card: string, set: readonly string[] = [card]): Follow {
  const word = normalize(card);
  let found = false, opened = 0, last = 0;
  return {
    hear(guesses, _final, now) {
      last = now;
      // Only the end of a phrase, so a long conversation nearby is not searched for the word.
      found ||= guesses.some(guess => {
        const said = tokenize(guess.replace(/[-–—]/gu, ' ')).map(normalize).filter(Boolean).map(spoken).slice(-4);
        return said.some((one, i) => saidWord(word, one) || (i > 0 && said[i - 1] + one === word));
      });
    },
    look(now) {
      const end = last ? last + AFTER_MS : opened + FIRST_MS;
      return now >= end ? 0 : end;
    },
    resume(now) { opened = now; last = 0; },
    helped() { /* Hearing a word first is part of the game. */ },
    view: () => ({ at: found ? -1 : 0, done: found ? 1 : 0, marked: [], missed: [], waiting: false, silent: false, started: last > 0 }),
    practice: () => [],
    // The whole set, so the device does not lean toward the word on the card.
    hints: [...set],
  };
}
