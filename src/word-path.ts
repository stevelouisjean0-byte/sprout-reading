import type { PracticeResult, Level } from './types.ts';
import { localDateKey } from './reading-engine.ts';
import { isTile, spellUnits } from './spelling-units.ts';

// Mark the spelling for each sound explicitly. Do not split a digraph into two boxes.
export type Scene = {
  target: string;
  clue: string;
  passage: string;
  question: string;
  choices: string[];
  why: string;
};
function scene(
  target: string,
  clue: string,
  passage: string,
  question: string,
  right: string,
  a: string,
  b: string,
  why: string,
): Scene {
  return { target, clue, passage, question, choices: [right, a, b], why };
}
export type Lesson = {
  id: string;
  title: string;
  focus: string;
  model: string;
  guide: string;
  tip: string;
  extra: string;
  forms: [Scene, Scene];
};
function unit(
  id: string,
  title: string,
  focus: string,
  model: string,
  guide: string,
  tip: string,
  extra: string,
  one: Scene,
  two: Scene,
): Lesson {
  return { id, title, focus, model, guide, tip, extra, forms: [one, two] };
}
export const lessons = [
  unit(
    'a',
    'Short a',
    'a',
    'm.a.t',
    's.a.t',
    'Open your mouth wide for the middle sound in mat. Keep that sound and change the first one.',
    't.a.p',
    scene(
      'c.a.p',
      'A hat with a brim.',
      'Sam set a cap on a mat. A cat sat in it. Sam got a new hat.',
      'Why did Sam need a new hat?',
      'The cat was in his cap.',
      'He lost the mat.',
      'His cap got wet.',
      'Look at where the cat sat. It took over the cap.',
    ),
    scene(
      'b.a.g',
      'You can carry things in it.',
      'Pam had a bag. A rip let a red pen slip out. Pam ran back for it.',
      'Why did Pam run back?',
      'Her pen fell out.',
      'She saw a cat.',
      'She was late.',
      'A rip is a hole. The pen slipped through it.',
    ),
  ),
  unit(
    'i',
    'Short i',
    'i',
    's.i.t',
    'f.i.t',
    'Use a relaxed, quick middle sound, as in sit. Keep the ending and switch the first sound.',
    'p.i.n',
    scene(
      'p.i.g',
      'An animal that can grunt.',
      'The pig dug a pit. Rain fell in it. Now the pig can sit in mud.',
      'What filled the pit first?',
      'Rain',
      'Sand',
      'Fur',
      'Water mixed with dirt in the pit to make mud.',
    ),
    scene(
      'l.i.d',
      'The top of a pot.',
      'Kim hit a lid with a stick. Tim got a pot. Tap, tap! They had a band.',
      'What did Kim and Tim make?',
      'Music',
      'Soup',
      'A box',
      'They used kitchen tools as drums.',
    ),
  ),
  unit(
    'o',
    'Short o',
    'o',
    'h.o.t',
    'p.o.t',
    'Listen to the middle of hot. Hold that vowel steady as you blend it into the last sound.',
    'm.o.p',
    scene(
      'l.o.g',
      'A piece of a tree trunk.',
      'A log fell in the pond. A frog got on top. It had a raft!',
      'What kept the frog up?',
      'The log',
      'A net',
      'A leaf',
      'The log floated like a raft.',
    ),
    scene(
      't.o.p',
      'A toy you spin.',
      'Tom spun a top. It slid off the desk. The rug made it stop.',
      'Where did the toy stop?',
      'On the rug',
      'On the desk',
      'In a box',
      'Read the last line. The rug slowed it down.',
    ),
  ),
  unit(
    'u',
    'Short u',
    'u',
    'r.u.n',
    's.u.n',
    'Relax your mouth for the middle of run. Say the new first sound and blend through the end.',
    'b.u.n',
    scene(
      'c.u.p',
      'A small container for a drink.',
      'The cup had a crack. Gus put soil in it. A bud came up.',
      'What is the cup used for now?',
      'Growing a plant',
      'Holding milk',
      'Making soup',
      'Soil and a bud are clues that the cup became a plant pot.',
    ),
    scene(
      'b.u.g',
      'A little insect.',
      'A bug sat on a plum. I set the plum on a leaf. The bug kept its snack.',
      'What was the snack?',
      'The plum',
      'A nut',
      'A bun',
      'The insect stayed with the fruit.',
    ),
  ),
  unit(
    'e',
    'Short e',
    'e',
    'p.e.t',
    'n.e.t',
    'Listen for the sound in the middle of pet. Keep the last two sounds as you swap the first.',
    'w.e.b',
    scene(
      'b.e.d',
      'You sleep in it.',
      'Meg put a red quilt on the bed. Her pup hid under it. The quilt had a tail!',
      'Why did the quilt look like it had a tail?',
      'The pup was hiding.',
      'Meg drew a tail.',
      'The quilt was torn.',
      'The tail belonged to the pup under the quilt.',
    ),
    scene(
      'h.e.n',
      'A bird that lays eggs.',
      'A hen ran to the shed. Ten chicks ran in. The rain did not get them wet.',
      'Why was the shed useful?',
      'It kept the birds dry.',
      'It made food.',
      'It had a pond.',
      'The roof kept the rain off the birds.',
    ),
  ),
  unit(
    'sh',
    'The sh sound',
    'sh',
    'sh.o.p',
    'sh.u.t',
    'The two letters sh share one box. Put a finger to your lips for the quiet sound at the start.',
    'sh.e.d',
    scene(
      'sh.i.p',
      'A big boat.',
      'A ship sat in the fog. Its horn rang out. On land, we heard it but could not see it.',
      'What hid the ship?',
      'The fog',
      'The horn',
      'A big wave',
      'Fog makes it hard to see, but sound can still travel.',
    ),
    scene(
      'f.i.sh',
      'An animal with fins.',
      'A fish hid by a rock. A big fin went past. Then the fish swam out.',
      'When did the fish leave its spot?',
      'After the fin passed',
      'Before the fin came',
      'It stayed there.',
      'The word then tells us the order.',
    ),
  ),
  unit(
    'ch',
    'The ch sound',
    'ch',
    'ch.a.t',
    'ch.i.n',
    'Start with the sound at the front of chat. The letters ch work as one sound here.',
    'ch.o.p',
    scene(
      'ch.i.p',
      'A thin, crisp snack.',
      'Ben bit a chip. Crunch! The pup woke up and ran to Ben.',
      'What woke the pup?',
      'A crunchy bite',
      'A bell',
      'A splash',
      'The sound came just as Ben bit his snack.',
    ),
    scene(
      'm.u.ch',
      'The last word in “Thank you very …”',
      'Too much mud stuck to my boots. I left them by the door. The rug stayed clean.',
      'What kept the rug clean?',
      'Taking off the boots',
      'Washing the rug',
      'Adding more mud',
      'The muddy boots stayed by the door.',
    ),
  ),
  unit(
    'ng',
    'The ng sound',
    'ng',
    's.i.ng',
    'r.i.ng',
    'Keep the back of your tongue up at the end of sing. The letters ng share one box.',
    'b.a.ng',
    scene(
      'w.i.ng',
      'A bird flaps it.',
      'A moth had a wet wing. It sat in the sun. Soon it flew off.',
      'How did the sun help?',
      'It dried the wing.',
      'It made rain.',
      'It hid the moth.',
      'The wing was wet before the moth rested in the sun.',
    ),
    scene(
      's.o.ng',
      'Music with words you can sing.',
      'Dad sang a soft song. The baby shut her eyes. Dad sang the last bit in a whisper.',
      'Why did Dad get quieter?',
      'The baby was falling asleep.',
      'He was at a game.',
      'The baby wanted to dance.',
      'Closed eyes and a whisper suggest that it was time to sleep.',
    ),
  ),
  unit(
    'ck',
    'The ck ending',
    'ck',
    'b.a.ck',
    'p.a.ck',
    'Listen for one last sound. At the end of these short-vowel words, ck spells that sound together.',
    's.o.ck',
    scene(
      'd.u.ck',
      'A bird that quacks.',
      'A duck ran to the pond. One tiny ball of fluff ran after it. Both swam off.',
      'How many went for a swim?',
      'Two',
      'One',
      'Three',
      'Both means the duck and the little ball of fluff.',
    ),
    scene(
      'r.o.ck',
      'A small stone.',
      'I set a rock on my map. A gust blew my hat away. The map did not move.',
      'Why did the map stay still?',
      'The rock held it down.',
      'There was no wind.',
      'I hid it in a bag.',
      'The hat blew off, but the heavy stone kept the map in place.',
    ),
  ),
  unit(
    'st',
    'Blend s and t',
    's.t',
    's.t.o.p',
    's.t.e.p',
    'Stretch the first sound and slide into the next. Unlike sh, s and t each need a box.',
    's.t.i.ck',
    scene(
      'n.e.s.t',
      'A bird builds this home.',
      'A wren put bits of yarn in a nest. The eggs sat on a soft bed.',
      'What made the nest soft?',
      'The yarn',
      'The eggs',
      'The wind',
      'Yarn is soft. The bird used it as a lining.',
    ),
    scene(
      'v.e.s.t',
      'A jacket with no sleeves.',
      'The sun was warm, but the wind was cold. I put on a vest. My arms still felt the wind.',
      'Why were my arms still cold?',
      'The vest had no sleeves.',
      'The sun went down.',
      'My arms were wet.',
      'A vest covers the middle of the body and leaves the arms out.',
    ),
  ),
  unit(
    'ee',
    'Long e with ee',
    'ee',
    'f.ee.t',
    'm.ee.t',
    'Smile gently and hold the vowel in feet. Two letters make one long vowel sound.',
    'p.ee.l',
    scene(
      's.ee.d',
      'A plant can grow from it.',
      'I put a seed in a pot. I gave it water. A green tip popped up.',
      'What was the green tip?',
      'A new plant',
      'A bug',
      'A pencil',
      'The seed had begun to grow.',
    ),
    scene(
      'sh.ee.p',
      'An animal with wool.',
      'A sheep got a trim. Nan spun the wool. Soon I had a warm red hat.',
      'Where did the wool come from?',
      'The sheep',
      'A tree',
      'A shop window',
      'The sheep was trimmed before Nan spun the wool.',
    ),
  ),
  unit(
    'ai',
    'Long a with ai',
    'ai',
    'r.ai.n',
    'p.ai.n',
    'Listen for the vowel in rain. The middle pair ai spells the name of the letter A here.',
    'w.ai.t',
    scene(
      't.ai.l',
      'A dog can wag it.',
      'We saw a tail stick out of a box. It wagged when I called Pip. I knew where my pup was!',
      'Which clue gave Pip away?',
      'A wagging tail',
      'A wet paw print',
      'A loud bark',
      'Pip moved his tail when he heard his name.',
    ),
    scene(
      's.ai.l',
      'A sheet of cloth that catches wind on a boat.',
      'The sail hung still. A gust filled it. Our boat sped past the dock.',
      'What made the boat speed up?',
      'The wind',
      'A rope',
      'A motor',
      'A gust is a quick rush of wind.',
    ),
  ),
  unit(
    'oa',
    'Long o with oa',
    'oa',
    'b.oa.t',
    'g.oa.t',
    'Round your lips for the long vowel in boat. Keep oa in a single box.',
    's.oa.p',
    scene(
      'c.oa.t',
      'You wear it over your clothes.',
      'I hung my coat on a hook. A wet patch grew on the mat below. It had been a rainy walk.',
      'Where did the water come from?',
      'The dripping coat',
      'A spilled cup',
      'A leaking sink',
      'The coat was wet from the walk in the rain.',
    ),
    scene(
      'r.oa.d',
      'Cars travel on it.',
      'A line of ducks crossed the road. The bus stopped. When the last duck was safe, the bus moved on.',
      'Why did the bus wait?',
      'To let the ducks cross',
      'To get fuel',
      'To pick up a bag',
      'It moved only after every duck was safe.',
    ),
  ),
  unit(
    'oo',
    'Long oo',
    'oo',
    'm.oo.n',
    's.oo.n',
    'Round your lips for the long sound in moon. The same letters can sound different in book.',
    'p.oo.l',
    scene(
      'b.oo.t',
      'A tall shoe.',
      'Rain got in one boot. With each step I heard a squish. My other foot was dry.',
      'Why did only one foot get wet?',
      'Water got into just one boot.',
      'I stood on one leg.',
      'It did not rain.',
      'The story tells us only one boot took in rain.',
    ),
    scene(
      'f.oo.d',
      'What you eat when hungry.',
      'We put food on the bird tray. By noon the tray was bare. A flock chirped in the tree.',
      'What probably happened to the food?',
      'Birds ate it.',
      'We put it in a bag.',
      'The tray broke.',
      'An empty tray and nearby birds are two clues.',
    ),
  ),
  unit(
    'sl',
    'Blend s and l',
    's.l',
    's.l.a.m',
    's.l.i.p',
    'Slide from the hiss into the next sound. Keep s and l in separate boxes as you blend.',
    's.l.i.m',
    scene(
      's.l.e.d',
      'You ride this down a snowy hill.',
      'We tugged the sled up the hill. On the way down, it took us!',
      'What changed on the way down?',
      'We rode instead of pulling.',
      'The snow melted.',
      'We went home on foot.',
      'At first we pulled. Then the sled carried us.',
    ),
    scene(
      's.l.ee.p',
      'What you do when you are very tired.',
      'The clock ticked. I could not sleep. Dad moved it to the hall. Soon I was dreaming.',
      'Why did Dad move the clock?',
      'The ticking kept me awake.',
      'He needed the time.',
      'It was broken.',
      'The reader fell asleep once the sound was farther away.',
    ),
  ),
];
export const spelling = spellUnits;
export type Draft = {
  unit: string;
  form: 0 | 1;
  step: 'model' | 'build' | 'spell' | 'read';
  help: boolean;
  first?: boolean;
  tiles: string[];
};
export function isDraft(v: unknown): v is Draft {
  if (!v || typeof v !== 'object') return false;
  const d = v as Draft,
    lesson = lessons.find((l) => l.id === d.unit);
  if (
    !lesson ||
    !(d.form === 0 || d.form === 1) ||
    !['model', 'build', 'spell', 'read'].includes(d.step) ||
    typeof d.help !== 'boolean'
  )
    return false;
  if (d.step === 'read' ? typeof d.first !== 'boolean' : d.first !== undefined) return false;
  const target = d.step === 'build' ? lesson.guide : d.step === 'spell' ? lesson.forms[d.form].target : '';
  return (
    Array.isArray(d.tiles) &&
    d.tiles.length <= (target ? target.split('.').length : 0) &&
    d.tiles.every(isTile)
  );
}
export const copyDraft = ({ unit, form, step, help, first, tiles }: Draft): Draft => ({
  unit,
  form,
  step,
  help,
  ...(first === undefined ? {} : { first }),
  tiles: [...tiles],
});
export function beginLesson(unit: string, form: 0 | 1): Draft {
  return { unit, form, step: 'model', help: false, tiles: [] };
}
export function shuffle<T>(values: T[], random = Math.random) {
  const shuffled = [...values];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
export function trayFor(word: string, random = Math.random) {
  const tiles = word.split('.');
  const extras = shuffle(
    ['a', 'i', 'o', 'u', 'e', 'ee', 'ai', 'oa', 'oo'].filter((v) => !tiles.includes(v)),
    random,
  );
  const consonants = shuffle(
    ['b', 'd', 'p', 's', 't', 'm', 'ch', 'sh', 'n', 'f', 'ck', 'ng'].filter((v) => !tiles.includes(v)),
    random,
  );
  return shuffle([...tiles, extras[0], consonants[0], consonants[1]], random);
}
/** Reads the boxes from left to right. `keep` counts the tiles that fit before the first one that does not. */
export function checkTiles(word: string, tiles: string[]) {
  const parts = word.split('.');
  const wrong = parts.findIndex((p, i) => p !== tiles[i]);
  const ok = wrong === -1 && tiles.length === parts.length;
  return { ok, keep: ok ? parts.length : Math.max(wrong, 0) };
}
/** What Milo says after a check. Each line has a recording, and the word always follows it. */
export const buildLines = {
  right: 'Great job!',
  first: 'Try again. Which sound comes first?',
  next: 'Try again. Which sound comes next?',
  again: 'Try again. Let’s build it together.',
  /** The child asked to be shown, so nothing was missed. */
  together: 'Let’s build it together.',
} as const;
/** The first miss asks for one sound. The second shows the letters, and the child still puts every tile in place. */
export const afterCheck = ({ ok, keep }: { ok: boolean; keep: number }, misses: number): keyof typeof buildLines =>
  ok ? 'right' : misses > 1 ? 'again' : keep ? 'next' : 'first';
export function score(d: Draft, choice: number, when = new Date()): Omit<PracticeResult, 'id' | 'readerId'> {
  if (d.step !== 'read' || !isDraft(d) || ![0, 1, 2].includes(choice)) throw new Error('Finish the lesson first');
  const key = d.unit + '.' + d.form + '.';
  const attempts = [
    { key: key + 'spell', right: !!d.first },
    { key: key + (choice === 0 && d.help ? 'heard' : 'meaning'), right: choice === 0 && !d.help },
  ];
  return {
    activity: 'path',
    attempts,
    total: 2,
    correct: attempts.filter((x) => x.right).length,
    completedAt: when.toISOString(),
  };
}
// Treat same-day repeats as practice. They cannot erase the first check or advance the review interval.
function plusDays(date: Date, days: number) {
  return localDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12));
}
export function pathPlan(history: PracticeResult[], level: Level, now = new Date()) {
  const today = localDateKey(now);
  const byUnit = new Map<string, Map<string, PracticeResult>>();
  for (const row of history) {
    if (row.activity !== 'path' || row.attempts?.length !== 2) continue;
    const [id, form, part] = row.attempts[0].key.split('.');
    if (
      !['0', '1'].includes(form) ||
      part !== 'spell' ||
      ![id + '.' + form + '.meaning', id + '.' + form + '.heard'].includes(row.attempts[1].key)
    )
      continue;
    const date = new Date(row.completedAt);
    if (!Number.isFinite(+date) || date > now) continue;
    const days = byUnit.get(id) ?? new Map<string, PracticeResult>();
    const day = localDateKey(date);
    if (!days.has(day) || date <= new Date(days.get(day)!.completedAt)) days.set(day, row);
    byUnit.set(id, days);
  }
  const items = lessons.map((lesson, index) => {
    const days = [...(byUnit.get(lesson.id) ?? [])].sort(([a], [b]) => b.localeCompare(a));
    const last = days[0]?.[1] as PracticeResult | undefined;
    const lastForm = last?.attempts?.[0].key.split('.')[1];
    const form: 0 | 1 = lastForm === '0' ? 1 : 0;
    let streak = 0;
    const forms = new Set<string>();
    for (const [, r] of days) {
      if (r.attempts!.some((a) => !a.right)) break;
      streak++;
      forms.add(r.attempts![0].key);
    }
    const repeated = streak >= 2 && forms.size >= 2;
    const interval = streak === 0 ? 1 : !repeated ? 1 : streak === 2 ? 3 : streak === 3 ? 7 : 14;
    const due = last ? plusDays(new Date(last.completedAt), interval) : null;
    return { lesson, index, last, form, repeated, due, ready: due !== null && due <= today, days: days.length };
  });
  const start = level === 'Starting' ? 0 : level === 'Growing' ? 5 : 10;
  const order = items.slice(start).concat(items.slice(0, start));
  const due = order.filter((i) => i.ready).sort((a, b) => a.due!.localeCompare(b.due!));
  // Give a reader a different sound after two difficult days on the same one.
  const fresh = order.find((i) => !i.last);
  const lead = due[0];
  const lastTwo = lead
    ? [...(byUnit.get(lead.lesson.id)?.values() ?? [])]
        .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
        .slice(0, 2)
    : [];
  const vary = lastTwo.length === 2 && lastTwo.every((x) => x.correct < 2) && lead.due === today;
  const next =
    (vary ? (due[1] ?? fresh) : undefined) ??
    lead ??
    fresh ??
    [...order].sort((a, b) => a.due!.localeCompare(b.due!))[0];
  return { items, next, waiting: !next.ready && !!next.last, reviewCount: due.length };
}

// A grown-up's latest observation is separate from app scores and earned rewards.
export type PaperNote = { unit: string; independent: boolean; date: string };
export function validNotes(value: unknown): value is PaperNote[] {
  return (
    Array.isArray(value) &&
    value.length <= lessons.length &&
    value.every(
      (n) =>
        n &&
        lessons.some((l) => l.id === n.unit) &&
        typeof n.independent === 'boolean' &&
        typeof n.date === 'string' &&
        /^\d{4}-\d\d-\d\d$/.test(n.date) &&
        Number.isFinite(Date.parse(n.date)),
    ) &&
    new Set(value.map((n) => n.unit)).size === value.length
  );
}
export function setNote(notes: PaperNote[] | undefined, unit: string, independent?: boolean, now = new Date()) {
  const others = (notes ?? []).filter((n) => n.unit !== unit);
  return independent === undefined ? others : [{ unit, independent, date: localDateKey(now) }, ...others];
}
