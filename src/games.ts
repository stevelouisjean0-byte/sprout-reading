import { vocabularyChoices } from './vocabulary-choices.ts';
import type { Level, PracticeResult, Story } from './types';

export const games = {
  alphabet: {
    title: 'ABCs',
    mark: 'Aa',
    hint: 'Match big and little letters.',
    color: '#DDF3E5',
    ink: '#145A3D',
  },
  counting: {
    title: 'Counting',
    mark: '123',
    hint: 'Tap and count the stars.',
    color: '#FFF0C7',
    ink: '#5C3D00',
  },
  sight: {
    title: 'Sight words',
    mark: 'the',
    hint: 'Find a word in a sentence.',
    color: '#DFEEFB',
    ink: '#1F4F85',
  },
  builder: {
    title: 'Vocabulary builder',
    mark: 'ABC',
    hint: 'Learn words from your stories.',
    color: '#FDE4DA',
    ink: '#96391B',
  },
};
export type Game = keyof typeof games;
export type Lesson = {
  key: string;
  word: string;
  example: string;
  hint: string;
  source?: string;
  number?: number;
  contrasts?: readonly string[];
};
const pictures = [
  'apple', 'ball', 'cat', 'dog', 'elephant', 'fish', 'grapes', 'house', 'insect',
  'jellyfish', 'kite', 'lion', 'moon', 'nest', 'octopus', 'pear', 'queen', 'rabbit',
  'sun', 'turtle', 'umbrella', 'violin', 'water', 'xylophone', 'yarn', 'zebra',
];
const soundPairs = [
  'apple, ant','ball, bed','cat, cup','dog, door','elephant, egg','fish, fan','grapes, goat',
  'house, hen','igloo, insect','jellyfish, jam','kite, key','lion, leaf','moon, map','nest, net',
  'octopus, otter','pear, pen','queen, quick','rabbit, red','sun, sock','turtle, top','umbrella, up',
  'violin, van','water, web','box, fox','yarn, yes','zebra, zip'
];
export const soundTip=(letter:string)=> (letter==='X'?'X sounds like Z in xylophone. Hear X at the end of ':'Hear the start of ')+soundPairs[letter.charCodeAt(0)-65]+'.';
const numbers = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const sightLines = [
  'I see a kite.',
  'We can play.',
  'Look at the moon.',
  'I like to sing.',
  'It is sunny.',
  'Here is my dog.',
  'Can you jump?',
  'We go home.',
  'Mom and I wave.',
  'It is big.',
  'We run in the park.',
  'I see a bird.',
  'I like this book.',
  'The cup is on the desk.',
  'This is for Dad.',
  'I have two cats.',
  'They sing a song.',
  'The bus was late.',
  'She can swim.',
  'He runs fast.',
  'Come here, Sam.',
  'We are friends.',
  'The dog ran with me.',
  'A bird flew up.',
  'We went out.',
  'Where is the sun?',
  'What a day!',
  'I said hello.',
  'There is a rainbow.',
  'We will help.',
];
const sightTargets =
  'I can the to is my you go and it in see like on for have they was she he here are with up out where what said there will'.split(
    ' ',
  );

export function lessons(game: Game, stories: Story[], level: Level): Lesson[] {
  if (game === 'alphabet')
    return pictures.map((example, i) => {
      const word = String.fromCharCode(65 + i);
      return { key: word, word, example, hint: word + ' is for ' + example + '.' };
    });
  if (game === 'counting')
    return numbers.map((example, i) => ({
      key: example,
      number: i + 1,
      word: String(i + 1),
      example,
      hint: example + (i ? ' stars' : ' star'),
    }));
  if (game === 'sight')
    return sightTargets.map((word, i) => ({
      key: word,
      word,
      example: sightLines[i],
      hint: 'Look for “' + word + '”.',
    }));
  return stories
    .filter((s) => s.level === level)
    .flatMap((story) =>
      story.vocabulary.map((v, i) => {
        const match = new RegExp(
          '(?:^|[^a-z])' + v.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:[^a-z]|$)',
          'i',
        );
        const sentence = story.paragraphs
          .flatMap((page) => page.match(/[^.!?]+[.!?]+[”’]?|[^.!?]+$/g) ?? [page])
          .find((line) => match.test(line));
        return {
          key: story.id + '.' + i,
          word: v.word,
          example: sentence?.trim() ?? v.hint,
          hint: v.definition,
          source: story.title,
          contrasts: vocabularyChoices[level].get(v.word),
        };
      }),
    );
}

export type Attempt = { key: string; right: boolean };
export function progress(history: PracticeResult[], game: Game) {
  const scores = new Map<string, number>();
  let stars = 0;
  for (const row of [...history].reverse()) {
    if (row.activity !== game || !row.attempts) continue;
    for (const { key, right } of row.attempts) {
      if (right) stars++;
      scores.set(key, right ? Math.min(2, (scores.get(key) ?? 0) + 1) : 0);
    }
  }
  return { scores, stars };
}

export function nextRound(pool: Lesson[], history: PracticeResult[], game: Game, random = Math.random) {
  const { scores } = progress(history, game);
  // Reserve room for new material even when many words need a second look.
  const missed = pool.filter((x) => scores.get(x.key) === 0);
  const recent = new Set(history.find((r) => r.activity === game)?.attempts?.map((a) => a.key));
  missed.sort((a, b) => Number(recent.has(a.key)) - Number(recent.has(b.key)));
  const fresh = pool.filter((x) => !scores.has(x.key));
  const seen = pool
    .filter((x) => scores.has(x.key) && scores.get(x.key)! > 0)
    .map((x) => ({ x, tie: random() }))
    .sort((a, b) => scores.get(a.x.key)! - scores.get(b.x.key)! || a.tie - b.tie)
    .map((a) => a.x);
  const order = [
    ...missed.slice(0, 2),
    ...fresh.slice(0, 3),
    ...seen.filter((x) => scores.get(x.key) === 1).slice(0, 2),
    ...fresh.slice(3),
    ...missed.slice(2),
    ...seen,
  ];
  const batch: Lesson[] = [];
  for (const item of order)
    if (!batch.some((x) => x.word === item.word)) {
      batch.push(item);
      if (batch.length === 5) break;
    }
  return batch.map((item) => {
    const harder = (scores.get(item.key) ?? 0) > 0;
    const display = (x: Lesson) =>
      game === 'alphabet'
        ? harder
          ? x.word
          : x.word.toLowerCase()
        : game === 'builder' && !harder
          ? x.hint
          : x.word;
    const answer = display(item);
    const alternatives = pool
      .filter((x) => x.word !== item.word && x.hint !== item.hint &&
        (game !== 'builder' || item.contrasts?.includes(x.word)))
      .filter((x, i, list) => list.findIndex(a => a.word === x.word) === i)
      .map((x) => ({ value: display(x), tie: random() }))
      .sort((a, b) => a.tie - b.tie);
    const choices = [...new Set(alternatives.map((x) => x.value))].filter((x) => x !== answer).slice(0, 2);
    choices.splice(Math.floor(random() * (choices.length + 1)), 0, answer);
    const prompt =
      game === 'alphabet'
        ? harder
          ? 'Find the big letter.'
          : 'Find the little letter.'
        : game === 'counting'
          ? 'How many stars?'
          : game === 'sight'
            ? 'Which word is missing?'
            : harder
              ? 'Which word fits this meaning?'
              : 'What does this word mean?';
    return { item, harder, prompt, choices, answer };
  });
}
export function gap(lesson: Lesson) {
  return lesson.example.replace(new RegExp('\\b' + lesson.word + '\\b', 'i'), '____');
}

/**
 * A game card's spoken name: its printed words in their order, then the stars.
 * Someone using voice control can say what they see, and a screen reader hears the grade line too.
 */
export const cardName = ({ title, hint }: { title: string; hint: string }, line: string, stars: number) =>
  `${title}. ${hint} ${line}. Play. ${stars} ${stars === 1 ? 'star' : 'stars'}.`;
