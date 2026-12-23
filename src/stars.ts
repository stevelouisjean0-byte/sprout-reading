/**
 * Stars a reader has earned. The counts only grow. Nothing in the app costs a star,
 * takes one away or needs a certain number to open.
 */
export type Stars = {
  /** One for each finished story and each finished daily session. */
  stories: number; sessions: number;
  /** One for each different word the reader has learned. */
  words: string[];
};

export const MAX_STAR_WORDS = 2_500;
const count = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 1_000_000;

export function validStars(value: unknown): value is Stars {
  if (!value || typeof value !== 'object') return false;
  const { stories, sessions, words } = value as Stars;
  return count(stories) && count(sessions) && Array.isArray(words) && words.length <= MAX_STAR_WORDS
    && words.every(word => typeof word === 'string' && word.length <= 80 && /^[\p{L}\p{N}]+$/u.test(word)) && new Set(words).size === words.length;
}
export const copyStars = ({ stories, sessions, words }: Stars): Stars => ({ stories, sessions, words: [...words] });
