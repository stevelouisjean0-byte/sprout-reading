/** The three coaches. Milo builds words, Luna reads them in sentences, and Bibi counts and looks for clues. */
export type Coach = 'Milo' | 'Luna' | 'Bibi';
export const coachFor = {
  alphabet: 'Milo', phonics: 'Milo', blend: 'Milo', path: 'Milo',
  sight: 'Luna', builder: 'Luna', sentences: 'Luna', review: 'Luna', words: 'Luna',
  counting: 'Bibi', tens: 'Bibi', patterns: 'Bibi', sums: 'Bibi', vocabulary: 'Bibi', paper: 'Bibi',
} as const satisfies Record<string, Coach>;

/**
 * Longer directions. A bubble finds its recording by its exact text, so its speaker appears
 * once the line is recorded. `docs/COACH-LINES.md` lists the lines still waiting for one.
 */
export const coachLines = {
  blendStart: 'Listen for a sound, complete a word and read its little story together.',
  blend: 'Which vowel completes the word?',
  phonicsStart: 'Read or listen to the word. Choose the group with the same ending sounds and letters. You can hear each group before you choose.',
  phonics: 'Which word family does this word belong to?',
  sentences: 'Tap words to build a sentence that matches the clue. There is one extra word. Tap a word in your sentence to put it back.',
  vocabulary: 'Read or listen to the whole sentence. Find the clues, then choose the meaning that fits.',
  words: 'These words are from your stories. Hear one, read its line out loud, then tell Sprout when you can read it.',
  paper: 'Find a grown-up or a reading partner.',
  aloud: 'Tap the microphone. Then read the word.',
  aloudQuiet: 'Read the word out loud.',
  aloudAgain: 'I didn’t catch that one. What would you like to do?',
};

/** What the coach shows and says at the start of a number or word round. */
export const roundLines = { tens: 'How many seeds?', patterns: 'Which number comes next?', sums: 'How many in all?', review: 'Which saved word fits?' };

type Card = { word: string; hint: string; example: string };
/**
 * One practice-game card. `text` is in the bubble and `spoken` is what the speaker plays,
 * always the same direction with its word or sentence added.
 */
export function gameLine(game: 'alphabet' | 'counting' | 'sight' | 'builder', { word, hint, example }: Card, prompt: string, turn: 'learn' | 'try', harder = false):
{ text: string; spoken: string | string[]; mark?: string } {
  if (turn === 'try') return {
    text: prompt,
    spoken: game === 'alphabet' ? [prompt, word + ' as in ' + example + '.'] : game === 'sight' ? [prompt, example]
      : game === 'counting' ? prompt + ' Tap each star once.' : [prompt, harder ? hint : word],
  };
  if (game === 'alphabet') return { text: hint, spoken: hint };
  if (game === 'counting') return { text: 'Tap the stars to count.', spoken: 'Tap the stars to count. ' + hint + '.' };
  if (game === 'sight') return { text: example, spoken: word + '. ' + example, mark: word };
  return { text: hint, spoken: [word, hint, example] };
}
