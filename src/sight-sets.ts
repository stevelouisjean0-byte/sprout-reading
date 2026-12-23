import type { Level } from './types';

/**
 * Finished sets of sight words. A set records which words were practiced and when.
 * It has no score, because a device that could not hear a word says nothing about the reader.
 */
export type SightSet = { words: string[]; completedAt: string };

export const SET_SIZE = 5;
export const MAX_SIGHT_SETS = 400;

export function validSightSets(value: unknown): value is SightSet[] {
  return Array.isArray(value) && value.length <= MAX_SIGHT_SETS && value.every(set => !!set && typeof set === 'object'
    && Array.isArray(set.words) && set.words.length >= 1 && set.words.length <= SET_SIZE
    && set.words.every((word: unknown) => typeof word === 'string' && /^[a-z]{1,20}$/.test(word))
    && typeof set.completedAt === 'string' && set.completedAt.length <= 48 && Number.isFinite(Date.parse(set.completedAt)));
}
export const copySightSets = (sets: SightSet[]): SightSet[] => sets.map(({ words, completedAt }) => ({ words: [...words], completedAt }));

const list = (words: string) => words.split(' ');
/** Common words for each reading group, five to a set. Every one has a recording. The first six sets match the Sight words game. */
export const sightWords: Record<Level, string[]> = {
  Starting: list('i can the to is my you go and it in see like on for have they was she he here are with up out where what said there will'
    + ' a we me look big not come down play run one two three red blue help find make little away this that at be but all get do yes no'),
  Growing: list('did new now our so too came into ride saw say soon under want well who white please brown four after again any ask by could every from had has'
    + ' her him his how just know let may old once open over put round some stop take thank them then think walk were when been best both call cold does'),
  Stretching: list('always around because before buy fast first five found gave green its made many off or pull read right sing sit sleep tell their these those us use very wash'
    + ' which why work would write your about better bring carry cut done draw drink fall far full got grow hold if keep kind laugh light much never only own today'
    + ' hot long pick show small start ten together try warm'),
};
export const everySightWord: ReadonlySet<string> = new Set(Object.values(sightWords).flat());
/** Stored in lowercase. "I" is the one word that is always a capital. */
export const printed = (word: string) => word === 'i' ? 'I' : word;

const setsFor = (level: Level) => Array.from({ length: Math.ceil(sightWords[level].length / SET_SIZE) }, (_, i) => sightWords[level].slice(i * SET_SIZE, (i + 1) * SET_SIZE));

/** The first set this reader has not finished in their group, then the one finished longest ago. */
export function nextSightSet(level: Level, finished: readonly SightSet[] | undefined): string[] {
  const last = new Map<string, number>();
  for (const { words, completedAt } of finished ?? []) last.set(words.join(' '), Math.max(last.get(words.join(' ')) ?? 0, Date.parse(completedAt)));
  const sets = setsFor(level), when = (set: string[]) => last.get(set.join(' ')) ?? -1;
  return sets.reduce((next, set) => when(set) < when(next) ? set : next);
}

/** Newest first. A finished set keeps its words and its time, and nothing about how they were heard. */
export const addSightSet = (sets: SightSet[] | undefined, words: string[], now = new Date()): SightSet[] =>
  [{ words: [...words], completedAt: now.toISOString() }, ...sets ?? []].slice(0, MAX_SIGHT_SETS);
