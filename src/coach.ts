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
  aloudAgain: 'Try again. I didn’t catch that one. What would you like to do?',
};

/** One line for every right answer and one for every try that misses, in every story, lesson and game. */
export const right = 'Great job!';
export const tryAgain = 'Try again.';

/** Why a choice does not fit. It never names the answer. Each line has a recording, and a clue follows it. */
export const why = {
  story: 'That answer doesn’t fit this part of the story.',
  phonics: 'Those words end with a different sound.',
  sentences: 'The words are not in the right order yet. One word does not belong.',
  vocabulary: 'That meaning doesn’t fit the sentence.',
  alphabet: 'That is a different letter.',
  counting: 'That number doesn’t match the stars.',
  sight: 'That word doesn’t fit the sentence.',
  builder: 'That one has a different meaning.',
  blend: 'That vowel makes a different word.',
  tens: 'That number doesn’t match the seeds.',
  patterns: 'That number doesn’t follow the pattern.',
  sums: 'That is not how many there are in all.',
  review: 'That word doesn’t fit the sentence.',
} as const;

/** What to do on a game card, step by step, for a child working alone. */
export const steps = {
  alphabet: { learn: 'Look at the letters. Then tap Try it.', try: 'Look at the letters below. Tap the one that matches.', harder: 'Look at the letters below. Tap the one that matches.' },
  counting: { learn: 'Count every star. Then tap Try it.', try: 'Count the stars. Then tap the number below.', harder: 'Count the stars. Then tap the number below.' },
  sight: { learn: 'Read the word in its sentence. Then tap Try it.', try: 'Tap the word that belongs in the blank.', harder: 'Tap the word that belongs in the blank.' },
  builder: { learn: 'Listen to the word and what it means. Then tap Try it.', try: 'Listen to each answer. Tap the one that tells what the word means.', harder: 'Listen to the meaning. Tap the word that matches it.' },
} as const;

/** What to do, for a child who cannot read the directions yet. */
export const guide = {
  home: 'Tap the yellow button to start reading.',
  page: 'Listen to the page first. Then it will be your turn to read.',
  turn: 'Your turn! Read out loud. If a word turns red, tap it to hear it.',
} as const;

/** Shown and said out loud when something is finished or earned. */
export const praise = {
  star: 'You earned a star!', story: 'A story well read.', round: 'Round complete!',
  finished: 'You finished the round!', set: 'You finished the set!',
} as const;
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

/**
 * After one miss the coach helps without giving the answer away. `spoken` is always a line that already has a
 * recording, so a card never goes quiet when a child needs help.
 */
export function clueLine(game: 'alphabet' | 'counting' | 'sight' | 'builder', { word, hint, example }: Card, harder = false):
{ text: string; spoken: string | string[] } {
  if (game === 'counting') return { text: 'Try again. ' + why.counting + ' Tap each star once.', spoken: [tryAgain, why.counting, 'How many stars? Tap each star once.'] };
  if (game === 'alphabet') return { text: 'Try again. ' + why.alphabet + ' ' + hint, spoken: [tryAgain, why.alphabet, hint] };
  if (game === 'sight') return { text: 'Try again. ' + why.sight + ' Listen for the missing word.', spoken: [tryAgain, why.sight, example] };
  if (!harder) return { text: 'Try again. ' + why.builder + ' Listen to the word in its story.', spoken: [tryAgain, why.builder, word, example] };
  const blank = example.replace(new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'iu'), '____');
  return { text: 'Try again. ' + why.builder + ' ' + (blank === example ? 'Listen to the meaning.' : blank), spoken: [tryAgain, why.builder, hint] };
}
