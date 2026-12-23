import { normalize } from './reading-engine.ts';
import { knownWords } from './practice-words.ts';
import type { AppData, Reader } from './types';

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

export const balance = (stars: Stars | undefined) => stars ? stars.stories + stars.sessions + stars.words.length : 0;
const wordKey = (word: string) => normalize(word).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 80);

/** What the reader's own records show, added to what was already earned. Every part can only grow. */
function earned(reader: Reader, { sessions, words }: Pick<AppData, 'sessions' | 'words'>): Stars {
  const before = reader.stars, learned = new Set(before?.words);
  const known = [...knownWords(reader.practiceWords), ...words.filter(item => item.readerId === reader.id && item.mastered)].map(item => item.word);
  // Finishing a set earns the star for each of its words, whether or not the device heard them.
  known.push(...(reader.sightSets ?? []).flatMap(set => set.words));
  for (const word of known) if (wordKey(word) && learned.size < MAX_STAR_WORDS) learned.add(wordKey(word));
  return {
    stories: Math.max(before?.stories ?? 0, sessions.filter(session => session.readerId === reader.id).length),
    // A daily session ends with its paper step.
    sessions: Math.max(before?.sessions ?? 0, Math.min(1_000_000, reader.paperSteps ?? 0)),
    words: [...learned],
  };
}

/** Safe after every change: with nothing new to add it returns the same object. */
export function collectStars(data: AppData): AppData {
  const readers = data.readers.map(reader => {
    const stars = earned(reader, data);
    return balance(stars) === balance(reader.stars) ? reader : { ...reader, stars };
  });
  return readers.some((reader, i) => reader !== data.readers[i]) ? { ...data, readers } : data;
}
