import { isUntaught, type CarryNote } from './carry-over.ts';
import { lessons, spelling } from './word-path.ts';

// Keep the paper check separate from the modeled, guided, independent and
// take-home words. Each row uses the patterns available at that lesson.
export const carryWords: Record<string, { read: string[]; spell: string[] }> = {
  a: {
    read: ['rag', 'ham', 'gap', 'sad', 'ram', 'dab'],
    spell: ['nap', 'pad', 'wag', 'lap', 'mad', 'tan'],
  },
  i: {
    read: ['wig', 'kid', 'fig', 'rim', 'dim', 'jig'],
    spell: ['bib', 'sip', 'bin', 'kit', 'tin', 'rib'],
  },
  o: {
    read: ['pod', 'cob', 'hog', 'sob', 'lot', 'jog'],
    spell: ['dot', 'cot', 'nod', 'rod', 'pop', 'job'],
  },
  u: {
    read: ['gum', 'cub', 'fun', 'hub', 'sub', 'pun'],
    spell: ['tub', 'rub', 'hug', 'hut', 'hum', 'tug'],
  },
  e: {
    read: ['jet', 'hem', 'yet', 'fed', 'men', 'beg'],
    spell: ['peg', 'leg', 'den', 'vet', 'met', 'pep'],
  },
  sh: {
    read: ['dish', 'rush', 'shin', 'mash', 'gush', 'mesh'],
    spell: ['wish', 'dash', 'hush', 'rash', 'cash', 'shot'],
  },
  // The lesson sequence introduces ck, blends and doubled letters after ch.
  // Rotate six short words across tasks. Chub is a freshwater fish.
  ch: {
    read: ['rich', 'chum', 'chub', 'chug', 'chap', 'such'],
    spell: ['chug', 'chap', 'such', 'rich', 'chum', 'chub'],
  },
  ng: {
    read: ['king', 'fang', 'gong', 'tang', 'long', 'pang'],
    spell: ['hang', 'ping', 'lung', 'zing', 'ding', 'sung'],
  },
  ck: {
    read: ['lock', 'deck', 'tick', 'luck', 'puck', 'lick'],
    spell: ['pick', 'neck', 'tuck', 'kick', 'peck', 'sack'],
  },
  st: {
    read: ['test', 'mist', 'best', 'rust', 'stag', 'stock'],
    spell: ['dust', 'list', 'rest', 'stack', 'sting', 'stem'],
  },
  ee: {
    read: ['steel', 'heel', 'weep', 'sheet', 'peek', 'seen'],
    spell: ['feed', 'feel', 'need', 'cheek', 'peep', 'seek'],
  },
  ai: {
    read: ['pail', 'bait', 'hail', 'bail', 'maid', 'nail'],
    spell: ['chain', 'stain', 'paid', 'gain', 'rail', 'laid'],
  },
  oa: {
    read: ['foam', 'loan', 'roam', 'moat', 'toad', 'coast'],
    spell: ['soak', 'toast', 'coach', 'roast', 'goal', 'loaf'],
  },
  oo: {
    read: ['hoot', 'stoop', 'loop', 'mood', 'stool', 'goop'],
    spell: ['zoom', 'boom', 'cool', 'hoop', 'tool', 'toot'],
  },
  sl: {
    read: ['slab', 'slot', 'slush', 'slick', 'sleet', 'slang'],
    spell: ['slug', 'slop', 'slat', 'sling', 'slack', 'slog'],
  },
};

/** Use only this reader's notes. Both tasks count as exposure. addCarry puts
 * newer observations first, so a stable sort preserves the order within a day.
 * Pass the other prompt as avoid when preparing both before either is saved. */
export function pickCarryWord(unit: string, task: CarryNote['task'], notes: CarryNote[] = [], avoid?: string): string {
  const recent = notes.filter(note => note.unit === unit)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(note => note.word);
  let oldest: string | undefined;
  let oldestIndex = -1;
  for (const word of carryWords[unit]?.[task] ?? []) {
    if (word === avoid || !isUntaught(word) || lessons.some(lesson => spelling(lesson.extra) === word)) continue;
    const lastUsed = recent.indexOf(word);
    if (lastUsed < 0) return word;
    if (lastUsed > oldestIndex) {
      oldest = word;
      oldestIndex = lastUsed;
    }
  }
  if (!oldest) throw new RangeError('No paper words available for ' + unit);
  return oldest;
}
