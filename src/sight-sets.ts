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
