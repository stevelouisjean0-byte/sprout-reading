import { coachLines, roundLines } from './coach.ts';
import { quizLine } from './word-bank.ts';
import type { Level, PracticeResult, SavedWord, Session, Story } from './types';

// Each row is an original read-together text. Only the target word is CVC.
// Keep the target in context so a child can check the blend against meaning.
export const littleBooks = [
  [
    'cat',
    'A Soft Bed',
    'A cat sat on my hat. I put out a mat. The cat took my hat to the mat!',
    'fish',
    'A fish swishes its tail.',
    'gato',
  ],
  [
    'map',
    'The X',
    'Sam drew a map. An X sat by the tap. Sam dug there and found a tin of marbles.',
    'sun',
    'The sun is hot.',
    'mapa',
  ],
  [
    'bag',
    'The Big Trip',
    'Dad got a big bag. I put in a snack and a book. We took our trip to the rug.',
    'log',
    'A log can roll.',
    'bolsa',
  ],
  [
    'fan',
    'A Windy Day',
    'Jan made a boat. It sat still in the tub. A wave of her fan sent it off.',
    'rug',
    'A rug goes on the floor.',
    'abanico',
  ],
  [
    'hen',
    'The Little Line',
    'A hen ran past the red shed. Six chicks ran after her. One duck ran after them.',
    'cup',
    'A cup can hold milk.',
    'gallina',
  ],
  [
    'net',
    'A Good Catch',
    'Ben saw a red leaf in the pond. He put in his net. Out came a leaf and a frog!',
    'cap',
    'A cap goes on your head.',
    'red',
  ],
  [
    'pen',
    'The Blue Dot',
    'My pen made a dot. I gave it legs and a tail. Now my dot is a little blue mouse.',
    'box',
    'A box has sides.',
    'bolígrafo',
  ],
  [
    'bed',
    'One More',
    'Ted tucked a bear in bed. Then a dog got in. Ted had to tuck himself in at the foot.',
    'pig',
    'A pig can grunt.',
    'cama',
  ],
  [
    'pig',
    'Cool Mud',
    'The pig stood in the sun. It was hot. Plop! Now the pig has a cool mud coat.',
    'bus',
    'A bus has wheels.',
    'cerdo',
  ],
  [
    'fin',
    'A Tall Tale',
    'A fin cut through the lake. Was it a shark? No, it was a flag on a little toy boat.',
    'hat',
    'A hat can block the sun.',
    'aleta',
  ],
  [
    'lid',
    'The Band',
    'Kim hit a pot with a stick. I tapped a lid. Dad came in and sang along.',
    'dog',
    'A dog can bark.',
    'tapa',
  ],
  [
    'pin',
    'The Race',
    'A pin held my number on my shirt. I ran so fast! My number got to the line just before I did.',
    'jug',
    'A jug can hold water.',
    'alfiler',
  ],
  [
    'dog',
    'A New Trick',
    'Our dog got the ball. Then he got a stick. Now he wants us to fetch them both.',
    'hat',
    'A hat fits on a head.',
    'perro',
  ],
  [
    'pot',
    'My Bean',
    'I put a bean in a pot. I gave it a drink. A green hook came up and opened two leaves.',
    'mug',
    'A mug has a handle.',
    'maceta',
  ],
  [
    'log',
    'A Short Ride',
    'A bug sat on a log. The log slid down the bank. Now the bug has a boat.',
    'bed',
    'A bed is for sleeping.',
    'tronco',
  ],
  [
    'top',
    'Spin',
    'I set my top on the desk. It spun in a ring. When it fell, the room seemed to spin too.',
    'fin',
    'A fin helps a fish swim.',
    'trompo',
  ],
  [
    'sun',
    'The Cold Spot',
    'The sun moved past our wall. A patch of snow hid in the shade. It stayed all day.',
    'cat',
    'A cat can purr.',
    'sol',
  ],
  [
    'bug',
    'Small Guest',
    'A bug came in on my plum. I put the plum back on a leaf. We each got a bite.',
    'net',
    'A net can catch a ball.',
    'insecto',
  ],
  [
    'cup',
    'Rain Watch',
    'We left a cup by the gate. It rained all night. In the morning a bird took a bath in it.',
    'map',
    'A map shows the way.',
    'taza',
  ],
  [
    'bus',
    'The Last Seat',
    'The bus was full. I put my bag on my lap. Now my friend can sit by me.',
    'pen',
    'A pen makes marks.',
    'autobús',
  ],
].map(([word, title, text, contrast, example, spanish]) => ({ word, title, text, contrast, example, spanish }));

export const topics = {
  blend: 'Little books',
  tens: 'Count to 20',
  patterns: 'Number patterns',
  sums: 'Add to 10',
  review: 'My word quiz',
};
export type Topic = keyof typeof topics;
export type Challenge = {
  key: string;
  prompt: string;
  display: string;
  answer: string;
  options: string[];
  clue: string;
  count?: number;
  book?: (typeof littleBooks)[number];
  /** A word the reader chose, practiced in its own sentence. */
  own?: { storyId: string; sentence: string };
};
function options(answer: string, others: string[], random: () => number) {
  const list = [...new Set(others)].filter((o) => o !== answer).slice(0, 2);
  list.splice(Math.floor(random() * (list.length + 1)), 0, answer);
  return list;
}
export function activities(topic: Topic, saved: SavedWord[] = [], random = Math.random): Challenge[] {
  if (topic === 'blend')
    return littleBooks.map((book) => {
      const w = book.word;
      return {
        key: w,
        display: w[0] + ' _ ' + w[2],
        prompt: coachLines.blend,
        answer: w[1],
        options: options(
          w[1],
          ['a', 'e', 'i', 'o', 'u'].sort(
            (a, b) => Math.abs(a.charCodeAt(0) - w.charCodeAt(1)) - Math.abs(b.charCodeAt(0) - w.charCodeAt(1)),
          ),
          random,
        ),
        clue: w + ' has a short ' + w[1] + ' sound. Blend ' + w[0] + ' with ' + w.slice(1) + '.',
        book,
      };
    });
  if (topic === 'review') {
    const unique = [...new Map(saved.map((s) => [s.word.toLowerCase(), s])).values()];
    return unique
      .filter((s) => !s.mastered)
      .map((s) => ({
        key: s.word,
        display: quizLine(s),
        prompt: 'Which saved word fits?',
        answer: s.word,
        options: options(
          s.word,
          unique.filter((x) => quizLine(x) !== quizLine(s)).map((x) => x.word),
          random,
        ),
        clue: s.word + ' — ' + (s.own && s.sentence ? s.sentence : s.hint),
        ...(s.own && s.sentence ? { own: { storyId: s.storyId, sentence: s.sentence } } : {}),
      }))
      .filter((q) => q.options.length > 1);
  }
  return Array.from({ length: 10 }, (_, i) => {
    const jump = [1, 2, 5, 2, 1][i % 5];
    const start = [0, 1, 2, 3, 4, 8, 9, 15, 11, 12][i];
    const delta = i < 5 ? jump : -jump;
    const a = [1, 2, 3, 2, 4, 5, 6, 3, 4, 5][i],
      b = [1, 1, 1, 3, 2, 2, 2, 6, 6, 5][i];
    const answer = topic === 'tens' ? 11 + i : topic === 'sums' ? a + b : start + 3 * delta;
    const display =
      topic === 'tens'
        ? ''
        : topic === 'sums'
          ? a + ' + ' + b + ' = ?'
          : [start, start + delta, start + 2 * delta, '?'].join('   ');
    const prompt =
      topic === 'tens' ? 'How many seeds?' : topic === 'sums' ? 'How many in all?' : 'Which number comes next?';
    const clue =
      topic === 'tens'
        ? 'One full frame is 10. Add ' + (i + 1) + ' more to make ' + answer + '.'
        : topic === 'sums'
          ? 'Start at ' + a + '. Count on ' + b + ' more to reach ' + answer + '.'
          : (delta > 0 ? 'Add ' : 'Take away ') + jump + ' each time. The next number is ' + answer + '.';
    return {
      key: topic + '-' + i,
      prompt,
      display,
      answer: String(answer),
      options: options(
        String(answer),
        [answer - 1, answer + 1, answer + 2, answer - 2].filter((n) => n >= 0 && n <= 20).map(String),
        random,
      ),
      clue,
      count: topic === 'tens' ? answer : undefined,
    };
  });
}

/** Help after one miss. It leaves the answer for the child to find. */
export function firstClue({ book, own, clue, display, prompt }: Challenge) {
  if (book) return display.startsWith('_') ? 'Listen for the first sound.' : 'Listen for the sound in the middle.';
  if (own || prompt === roundLines.review) return 'Read the line again. Try each word in the blank.';
  return clue.replace(/ to (?:make|reach) \d+\.$/u, '.').replace(/ The next number is \d+\.$/u, '');
}

export function selectRound(pool: Challenge[], history: PracticeResult[], topic: Topic, start?: string) {
  const logs = history.filter((h) => h.activity === topic);
  const rank = new Map<string, number>();
  for (const [i, row] of logs.entries())
    for (const a of row.attempts ?? []) if (!rank.has(a.key)) rank.set(a.key, a.right ? 10000 - i : -1 - i);
  const ordered = [...pool].sort((a, b) => (rank.get(a.key) ?? 0) - (rank.get(b.key) ?? 0));
  const first = pool.find((x) => x.key === start);
  const retry = ordered.filter((x) => (rank.get(x.key) ?? 0) < 0);
  const other = ordered.filter((x) => (rank.get(x.key) ?? 0) >= 0);
  return [...new Set([...(first ? [first] : []), ...retry.slice(0, 2), ...other, ...retry])]
    .slice(0, 5)
    .map((q) => {
      if (!q.book || (rank.get(q.key) ?? 0) <= 0) return q;
      const answer = q.key[0];
      return {
        ...q,
        answer,
        display: '_ ' + q.key.slice(1),
        prompt: 'Which letter starts the word?',
        options: options(answer, [q.book.contrast[0], 's', 'm', 'b'], Math.random),
        clue: 'Listen for the first sound in ' + q.key + '. Slide it into ' + q.key.slice(1) + '.',
      };
    });
}
export const checks = [
  {
    passage: 'A red kite is in the tree. Mia gets a long stick. The kite falls into her lap.',
    prompts: [
      ['Where was the kite?', 'In the tree', 'In a box', 'On a boat'],
      ['Why did Mia get a stick?', 'To stir soup', 'To reach the kite', 'To draw a map'],
    ],
    answers: [0, 1],
    practice: [
      'Find a detail. Read “A red kite is in the tree.” Ask “Which words tell us where the kite is?”',
      'Think about a character’s goal. Ask “How could a long stick help Mia get the kite out of the tree?”',
    ],
  },
  {
    passage:
      'Rain drummed on the roof. Jo held the picnic basket and sighed. Then Ana spread a blanket on the kitchen floor. Jo grinned and unpacked the sandwiches.',
    prompts: [
      ['What changed their plan?', 'A missing basket', 'A torn blanket', 'The rain'],
      ['Why did Jo grin?', 'They could still have a picnic', 'The sun came out', 'They found a lost toy'],
    ],
    answers: [2, 0],
    practice: [
      'Look for a cause. Read “Rain drummed on the roof.” Ask “How might that change a picnic plan?”',
      'Look for clues about feelings. Ask “Why might Jo smile when Ana spreads a picnic blanket in the kitchen?”',
    ],
  },
  {
    passage:
      'Every morning, Niko marked the edge of a puddle with chalk. Each afternoon the water lay farther inside the line. When he shaded half the puddle with a board, that side stayed wet longer.',
    prompts: [
      [
        'What did the chalk help Niko track?',
        'The width of the board',
        'How the puddle shrank',
        'The time of sunrise',
      ],
      [
        'What does his observation suggest?',
        'Chalk soaks up water',
        'Boards make rain',
        'Sunlight helps water dry faster',
      ],
    ],
    answers: [1, 2],
    practice: [
      'Track a change. Ask “The water moved inside Niko’s chalk line. What happened to the size of the puddle?”',
      'Use clues to explain why. Ask “The shaded side stayed wet longer. What might sunlight do to the other side?”',
    ],
  },
];
export function suggestedGroup(scores: number[]): Level {
  return scores[0] === 2 && scores[1] === 2 ? (scores[2] === 2 ? 'Stretching' : 'Growing') : 'Starting';
}

/** Finish a passage before suggesting a group. Revisit just the first missed skill. */
export function checkInResult(choices: readonly number[]) {
  const scores: number[] = [];
  for (const [index, check] of checks.entries()) {
    const pair = choices.slice(index * 2, index * 2 + 2);
    if (pair.length < 2) return null;
    const correct = pair.map((choice, step) => choice === check.answers[step]);
    scores.push(correct.filter(Boolean).length);
    const missed = correct.indexOf(false);
    if (missed >= 0) return { scores, group: suggestedGroup(scores), practice: check.practice[missed] };
  }
  return {
    scores, group: suggestedGroup(scores),
    practice: 'Make a prediction. Ask “What might happen if Niko shaded the whole puddle?”',
  };
}

export function skillReport(history: PracticeResult[], stories: Story[]) {
  const labels: Record<string, string> = {
    alphabet: 'ABCs',
    counting: 'Counting',
    sight: 'Sight words',
    builder: 'Vocabulary builder',
    phonics: 'Word families',
    sentences: 'Sentence studio',
    vocabulary: 'Word detective',
    ...topics,
  };
  const rows = new Map<
    string,
    { name: string; correct: number; total: number; prior: number; outOf: number; review: string[] }
  >();
  const seen = new Set<string>();
  const rounds = new Map<string, number>();
  for (const p of history) {
    const n = rounds.get(p.activity) ?? 0;
    rounds.set(p.activity, n + 1);
    const r = rows.get(p.activity) ?? {
      name: labels[p.activity] ?? p.activity,
      correct: 0,
      total: 0,
      prior: 0,
      outOf: 0,
      review: [] as string[],
    };
    rows.set(p.activity, r);
    if (n < 3) {
      r.correct += p.correct;
      r.total += p.total;
    } else if (n < 6) {
      r.prior += p.correct;
      r.outOf += p.total;
    }
    for (const a of p.attempts ?? []) {
      const key = p.activity + ':' + a.key;
      if (seen.has(key)) continue;
      seen.add(key);
      if (!a.right && r.review.length < 4) {
        const [id, i] = a.key.split('.');
        const label =
          p.activity === 'builder'
            ? stories.find((s) => s.id === id)?.vocabulary[Number(i)]?.word
            : ['patterns', 'sums', 'tens'].includes(p.activity)
              ? activities(p.activity as Topic, [], () => 0).find((c) => c.key === a.key)?.clue
              : a.key;
        if (label) r.review.push(label);
      }
    }
  }
  return [...rows.values()];
}
export function garden(sessions: Session[], practices: PracticeResult[], words: SavedWord[], paperSteps = 0) {
  const leaves = sessions.length,
    drops = words.filter((w) => w.mastered).length,
    rounds = practices.length;
  const growth = leaves + rounds + drops + paperSteps;
  return { leaves, rounds, drops, paperSteps, growth, blooms: Math.floor(growth / 3), next: 3 - (growth % 3) };
}
