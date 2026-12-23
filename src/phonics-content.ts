import { coachLines } from './coach.ts';
import type { Level } from './types';

export type PracticeActivity = 'phonics' | 'sentences' | 'vocabulary';
export type PracticeResult = { activity: string; correct: number; total: number; completedAt: string };
type PracticeBase = { id: string; level: Level; prompt: string; explanation: string };
export type PhonicsQuestion = PracticeBase & {
  kind: 'phonics'; word: string;
  families: { ending: string; examples: [string, string] }[];
  correctIndex: number;
};
export type SentenceQuestion = PracticeBase & {
  kind: 'sentences'; words: string[]; answer: string; wordCount: number;
};
export type VocabularyQuestion = PracticeBase & {
  kind: 'vocabulary'; word: string; context: string; options: string[]; correctIndex: number;
};
export type PracticeQuestion = PhonicsQuestion | SentenceQuestion | VocabularyQuestion;

export const practiceActivities: {
  id: PracticeActivity; title: string; subtitle: string; icon: string; color: string; tint: string;
}[] = [
  { id: 'phonics', title: 'Word families', subtitle: 'Listen for endings. Find the family.', icon: 'leaf', color: '#2D6E57', tint: '#E3F1E8' },
  { id: 'sentences', title: 'Sentence studio', subtitle: 'Put words together to tell an idea.', icon: 'book', color: '#906134', tint: '#FAEBD7' },
  { id: 'vocabulary', title: 'Word detective', subtitle: 'Use a sentence to uncover a meaning.', icon: 'search', color: '#57649A', tint: '#E9EDFA' },
];

const families = {
  at: { ending: '-at', examples: ['cat', 'hat'] }, an: { ending: '-an', examples: ['fan', 'man'] },
  ap: { ending: '-ap', examples: ['cap', 'tap'] }, ig: { ending: '-ig', examples: ['pig', 'dig'] },
  ug: { ending: '-ug', examples: ['bug', 'mug'] }, in: { ending: '-in', examples: ['pin', 'win'] },
  it: { ending: '-it', examples: ['sit', 'hit'] }, un: { ending: '-un', examples: ['sun', 'run'] },
  ut: { ending: '-ut', examples: ['cut', 'nut'] }, op: { ending: '-op', examples: ['hop', 'top'] },
  ot: { ending: '-ot', examples: ['hot', 'pot'] }, ip: { ending: '-ip', examples: ['lip', 'dip'] },
  ag: { ending: '-ag', examples: ['bag', 'tag'] }, ate: { ending: '-ate', examples: ['gate', 'late'] },
  ake: { ending: '-ake', examples: ['cake', 'lake'] }, ine: { ending: '-ine', examples: ['line', 'fine'] },
  ide: { ending: '-ide', examples: ['ride', 'side'] }, ain: { ending: '-ain', examples: ['rain', 'main'] },
  ail: { ending: '-ail', examples: ['sail', 'mail'] }, oat: { ending: '-oat', examples: ['boat', 'coat'] },
  oad: { ending: '-oad', examples: ['road', 'load'] }, eep: { ending: '-eep', examples: ['keep', 'deep'] },
  eet: { ending: '-eet', examples: ['feet', 'meet'] },
} satisfies Record<string, { ending: string; examples: [string, string] }>;

function phonics(id: string, level: Level, word: string, endings: (keyof typeof families)[], correctIndex: number, explanation: string): PhonicsQuestion {
  return { id, level, kind: 'phonics', word, prompt: coachLines.phonics,
    families: endings.map((key) => families[key]), correctIndex, explanation };
}

function sentence(id: string, level: Level, prompt: string, answer: string, extraWord: string, explanation: string): SentenceQuestion {
  const ordered = answer.split(' ');
  const bank = [...ordered, extraWord];
  // A stable word bank keeps grading and spoken help predictable. Repeated
  // words remain separate tokens and are compared by their resulting text.
  const words = [...bank.filter((_, i) => i % 2 === 1).reverse(), ...bank.filter((_, i) => i % 2 === 0)];
  return { id, level, kind: 'sentences', prompt, answer, words, wordCount: ordered.length, explanation };
}

function vocabulary(id: string, level: Level, word: string, context: string, options: string[], correctIndex: number, explanation: string): VocabularyQuestion {
  return { id, level, kind: 'vocabulary', word, context, options, correctIndex,
    prompt: `What does “${word}” mean in this sentence?`, explanation };
}

/** Original practice items. Bands are adult-selected groupings, not grade or diagnostic scores. */
export const practiceQuestions: PracticeQuestion[] = [
  phonics('p-start-1', 'Starting', 'bat', ['an', 'at', 'ap'], 1, 'Bat, cat, and hat share the ending -at. Change the first sound and keep the ending the same.'),
  phonics('p-start-2', 'Starting', 'pan', ['ig', 'ug', 'an'], 2, 'Pan, fan, and man share the ending -an. Listen to the ending as you say each word.'),
  phonics('p-start-3', 'Starting', 'map', ['ap', 'at', 'an'], 0, 'Map, cap, and tap share the ending -ap. The first sound changes, but the ending stays the same.'),
  phonics('p-start-4', 'Starting', 'big', ['in', 'ig', 'it'], 1, 'Big, pig, and dig share the ending -ig. Keep the short i sound and the final g sound together.'),
  phonics('p-start-5', 'Starting', 'rug', ['ug', 'un', 'ut'], 0, 'Rug, bug, and mug share the ending -ug. Listen to rug, bug, mug. Their endings sound alike.'),
  phonics('p-grow-1', 'Growing', 'clap', ['ag', 'ap', 'at'], 1, 'Clap begins with the blend cl. After that blend, the ending -ap is the same as in cap and tap.'),
  phonics('p-grow-2', 'Growing', 'stop', ['op', 'ot', 'ug'], 0, 'Stop starts with the blend st. Stop, hop, and top share the ending -op.'),
  phonics('p-grow-3', 'Growing', 'grin', ['ig', 'it', 'in'], 2, 'Grin starts with the blend gr. Its ending -in is the same as in pin and win.'),
  phonics('p-grow-4', 'Growing', 'slip', ['it', 'ip', 'ig'], 1, 'Sl has two consonant sounds at the start of slip. Slip, lip, and dip share the ending -ip.'),
  phonics('p-grow-5', 'Growing', 'plug', ['un', 'ut', 'ug'], 2, 'Plug starts with the blend pl. Plug, bug, and mug share the ending -ug.'),
  phonics('p-stretch-1', 'Stretching', 'plate', ['at', 'ake', 'ate'], 2, 'Plate, gate, and late share -ate. In these words, the final e is silent and a has its long sound.'),
  phonics('p-stretch-2', 'Stretching', 'shine', ['ine', 'in', 'ide'], 0, 'Shine, line, and fine share -ine. In these words, the final e is silent and i has its long sound.'),
  phonics('p-stretch-3', 'Stretching', 'train', ['an', 'ain', 'ail'], 1, 'Train, rain, and main share -ain. In these words, a and i work together to make the long a sound.'),
  phonics('p-stretch-4', 'Stretching', 'float', ['oat', 'ot', 'oad'], 0, 'Float, boat, and coat share -oat. In these words, o and a work together to make the long o sound.'),
  phonics('p-stretch-5', 'Stretching', 'sleep', ['ip', 'eet', 'eep'], 2, 'Sleep, keep, and deep share -eep. The two e letters work together to make the long e sound.'),

  sentence('s-start-1', 'Starting', 'Say that the cat can take a nap. Start with The.', 'The cat can nap.', 'run', 'The tells us which animal. Can nap tells what the cat is able to do. A capital letter begins the sentence and a period ends it.'),
  sentence('s-start-2', 'Starting', 'Tell about a dog with a red hat. Start with A.', 'A dog has a red hat.', 'blue', 'A dog tells who the sentence is about. Red belongs before hat because it describes the hat.'),
  sentence('s-start-3', 'Starting', 'Say that you see a big bug. Start with I.', 'I see a big bug.', 'small', 'I tells who is looking. See is the action. Big goes before bug to describe it.'),
  sentence('s-start-4', 'Starting', 'Tell how Sam can hop using one leg. Start with Sam.', 'Sam can hop on one leg.', 'two', 'Sam tells who. Can hop tells the action. On one leg tells how Sam hops.'),
  sentence('s-start-5', 'Starting', 'Tell that the sun feels hot. Start with The.', 'The sun is hot.', 'cold', 'The sun is who or what we are talking about. Is hot tells something about the sun.'),
  sentence('s-grow-1', 'Growing', 'Say that a small bird made a nest. Start with The.', 'The small bird built a nest.', 'found', 'Small describes the bird. Built is the past-tense action that means the bird made the nest.'),
  sentence('s-grow-2', 'Growing', 'Tell that we gave some lunch to our friend. Start with We.', 'We shared lunch with our friend.', 'hid', 'Shared is the action. Lunch tells what we shared, and with our friend tells who shared it with us.'),
  sentence('s-grow-3', 'Growing', 'Tell how Maya carried a bag toward the top of a hill. Start with Maya.', 'Maya carried the bag up the hill.', 'down', 'Carried tells the action. Up the hill matches the clue that Maya is moving toward the top.'),
  sentence('s-grow-4', 'Growing', 'Say that story time happened after lunch. Start with After.', 'After lunch, we read a story.', 'Before', 'After lunch tells when. The comma separates that opening phrase from the rest of the sentence.'),
  sentence('s-grow-5', 'Growing', 'Tell that a kite went higher than the trees. Start with The.', 'The kite rose above the trees.', 'below', 'Rose tells that the kite moved up. Above the trees tells where it went.'),
  sentence('s-stretch-1', 'Stretching', 'Explain that rain made the game move inside. Start with Because.', 'Because it rained, the game moved inside.', 'outside', 'Because introduces the reason. The comma separates that reason from what happened: the game moved inside.'),
  sentence('s-stretch-2', 'Stretching', 'Tell that Ava did not give up on a difficult task. Start with Although.', 'Although the task was hard, Ava kept trying.', 'stopped', 'Although introduces a difficulty. Kept trying shows that Ava continued even with that difficulty.'),
  sentence('s-stretch-3', 'Stretching', 'Explain that loosening the soil happened first, and planting happened next. Start with Before.', 'Before we planted seeds, we loosened the soil.', 'After', 'Before tells the order of events. We loosened the soil first, then we planted seeds.'),
  sentence('s-stretch-4', 'Stretching', 'Tell how fixing the bridge allowed people to cross. Start with The.', 'The bridge was repaired so everyone could cross.', 'blocked', 'Was repaired tells what happened to the bridge. So connects that change to its purpose: letting people cross.'),
  sentence('s-stretch-5', 'Stretching', 'Describe sunlight filling the garden after clouds moved away. Start with When.', 'When the clouds cleared, sunlight filled the garden.', 'covered', 'When connects two events in time. The clouds cleared, and sunlight could then fill the garden.'),

  vocabulary('v-start-1', 'Starting', 'tiny', 'The tiny seed fits on the tip of my finger.', ['Very loud', 'Very small', 'Very heavy', 'Very bright'], 1, 'The seed fits on a fingertip, so tiny means very small.'),
  vocabulary('v-start-2', 'Starting', 'damp', 'The damp towel still feels a little wet.', ['Completely dry', 'Covered in sand', 'A little wet', 'Very hot'], 2, 'The sentence tells us that the towel is a little wet. That is what damp means.'),
  vocabulary('v-start-3', 'Starting', 'brave', 'Lena felt afraid but stayed brave and asked for help.', ['Willing to act even when afraid', 'Unable to hear', 'Always laughing', 'Ready to sleep'], 0, 'Lena acts even though she feels afraid. Being brave can mean doing something helpful while feeling scared.'),
  vocabulary('v-start-4', 'Starting', 'quick', 'The quick rabbit reached the gate before the slow turtle.', ['Quiet', 'Small', 'Sleepy', 'Fast'], 3, 'The rabbit arrives before the slow turtle. Quick means fast in this sentence.'),
  vocabulary('v-start-5', 'Starting', 'soft', 'The soft pillow feels comfortable under my head.', ['Hard and sharp', 'Easy to press, not hard', 'Wet and cold', 'Too loud'], 1, 'A soft pillow gives way when you press it. That helps it feel comfortable.'),
  vocabulary('v-grow-1', 'Growing', 'repair', 'We will repair the broken wheel so the cart can roll again.', ['Paint a picture of', 'Hide from view', 'Fix something broken', 'Make something heavier'], 2, 'The wheel is broken, and the cart needs to roll again. To repair the wheel means to fix it.'),
  vocabulary('v-grow-2', 'Growing', 'notice', 'I notice a small crack when I look closely at the cup.', ['See or become aware of', 'Carry very carefully', 'Make a loud sound', 'Forget about'], 0, 'Looking closely helps the speaker see the crack. Notice means to become aware of something.'),
  vocabulary('v-grow-3', 'Growing', 'steady', 'Hold the camera steady so it does not shake.', ['Upside down', 'Far away', 'Under water', 'Still and not shaking'], 3, 'The words does not shake explain steady. Holding it still can help make a clearer picture.'),
  vocabulary('v-grow-4', 'Growing', 'gather', 'Let us gather the scattered crayons into one box.', ['Break into pieces', 'Bring together', 'Color over', 'Throw away'], 1, 'The crayons are scattered. Gathering them means bringing them together in one place.'),
  vocabulary('v-grow-5', 'Growing', 'predict', 'Dark clouds are coming, so I predict that rain may fall soon.', ['Describe only the past', 'Promise it cannot happen', 'Say what you think will happen', 'Ask someone to stop'], 2, 'The clouds are a clue. Predict means to say what you think may happen, using what you know.'),
  vocabulary('v-stretch-1', 'Stretching', 'observe', 'To observe the ants, we watched their movements carefully.', ['Watch carefully', 'Move quickly', 'Make a guess without looking', 'Change the subject'], 0, 'The sentence describes careful watching. That is one way to observe something.'),
  vocabulary('v-stretch-2', 'Stretching', 'compare', 'Compare the two leaves by finding how their shapes are alike and different.', ['Put both out of sight', 'Choose only the bigger one', 'Make them look identical', 'Look for similarities and differences'], 3, 'Comparing means looking at how things are alike and how they differ. Leaf shapes are the feature being compared here.'),
  vocabulary('v-stretch-3', 'Stretching', 'patient', 'Noor stayed patient while she waited calmly for her turn.', ['Eager to interrupt', 'Able to wait calmly', 'Certain of every answer', 'Too tired to move'], 1, 'The clue is waited calmly. Here, patient describes someone who can wait without becoming upset.'),
  vocabulary('v-stretch-4', 'Stretching', 'evidence', 'The wet footprints were evidence that someone had just walked through the puddle.', ['A plan for tomorrow', 'A wild guess', 'Information that supports an idea', 'A reason to stop looking'], 2, 'The footprints support the idea that someone crossed the puddle. Evidence is information that helps support an explanation.'),
  vocabulary('v-stretch-5', 'Stretching', 'flexible', 'Our plan was flexible, so we changed the picnic time when rain began.', ['Able to change when needed', 'Impossible to understand', 'Always exactly the same', 'Ready before anyone else'], 0, 'The group can change its plan when the weather changes. Flexible means able to change or adjust in this sentence.'),
];

export function getPracticeQuestions(activity: PracticeActivity, level: Level): PracticeQuestion[] {
  return practiceQuestions.filter((question) => question.kind === activity && question.level === level).slice(0, 5);
}

export function sentenceAnswerMatches(question: SentenceQuestion, selected: number[]): boolean {
  if (selected.length !== question.wordCount || new Set(selected).size !== selected.length) return false;
  if (selected.some((index) => !Number.isInteger(index) || index < 0 || index >= question.words.length)) return false;
  return selected.map((index) => question.words[index]).join(' ') === question.answer;
}

export function practiceModel(activity: PracticeActivity, level: Level): { title: string; example: string; explanation: string } {
  if (activity === 'phonics') {
    if (level === 'Starting') return { title: 'Same ending. New word.', example: 'cat · mat → -at', explanation: 'Cat and mat begin differently, but end with the same sounds and letters. They belong to the same word family.' };
    if (level === 'Growing') return { title: 'Find the ending after the blend.', example: 'drip · lip → -ip', explanation: 'Drip starts with two consonant sounds. Its ending still matches lip. Both belong to the -ip family.' };
    return { title: 'Notice the vowel pattern.', example: 'stone · cone → -one', explanation: 'Stone and cone share the ending -one. In both words, the final e is silent and o has its long sound.' };
  }
  if (activity === 'sentences') {
    if (level === 'Starting') return { title: 'Words tell an idea together.', example: 'I see a cat.', explanation: 'Start with a capital letter. Put the words in an order that makes sense. Finish with the word that has a period.' };
    if (level === 'Growing') return { title: 'Who? What happened? Where?', example: 'The dog ran across the yard.', explanation: 'The dog tells who. Ran tells the action. Across the yard tells where. Put each part in an order that matches the clue.' };
    return { title: 'Connect the ideas.', example: 'When the bell rang, we went inside.', explanation: 'When the bell rang tells when. The comma separates the opening part from the rest of the sentence.' };
  }
  return { title: 'The sentence gives you clues.', example: 'The lamp is bright, so I can see the whole room.', explanation: 'The room is easy to see. That helps us work out that bright means giving a lot of light. Look for clues around the word.' };
}
