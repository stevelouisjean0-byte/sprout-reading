import { lineFor } from './practice-words.ts';
import { normalize } from './reading-engine.ts';
import type { SavedWord, Story, Vocabulary } from './types';

/**
 * A reader's own words. Any printed word can be kept with the sentence it was met in.
 * Words the story already explains keep that meaning. The rest are marked `own`, and
 * practice uses their sentence, because Sprout has no reviewed meaning to show for them.
 */
export type BankEntry = Vocabulary & { sentence?: string; own?: true };
/** Shown in place of a meaning. The save requires some text here, and older versions display it. */
export const OWN_MEANING = 'Listen to the word, then try saying it in the sentence.';
export const MAX_WORDS = 5_000;
const LONGEST = 300;

/** The word as printed, without the punctuation around it. */
export const bareWord = (token: string) => token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const same = (a: string, b: string) => normalize(a) === normalize(b);

/** Every word the library prints in lowercase. "Lanterns" at the start of a sentence is "lanterns". A name never appears here. */
export function everydayWords(stories: readonly Pick<Story, 'paragraphs'>[]): ReadonlySet<string> {
  const words = new Set<string>();
  for (const story of stories) for (const text of story.paragraphs) for (const token of text.split(/\s+/u)) {
    const word = bareWord(token);
    if (word && word === word.toLowerCase()) words.add(word);
  }
  return words;
}

/** A family story can have a page without periods. Keep the part around the word. */
function shorten(sentence: string, word: string): string {
  const text = sentence.trim();
  if (text.length <= LONGEST) return text;
  const at = Math.max(0, text.indexOf(word)), start = Math.max(0, at - 120), end = Math.min(text.length, Math.max(at + word.length, start + LONGEST - 20));
  const from = start ? text.indexOf(' ', start) + 1 : 0, cut = end < text.length ? text.lastIndexOf(' ', end) : end;
  return (from ? '… ' : '') + text.slice(Math.min(from, at), Math.max(cut, at + word.length)) + (cut < text.length ? ' …' : '');
}

export function bankEntry(token: string, sentence: string | undefined, story: Pick<Story, 'vocabulary' | 'paragraphs'>, everyday: ReadonlySet<string>): BankEntry | undefined {
  const printed = bareWord(token);
  if (!normalize(printed) || printed.length > 80) return undefined;
  const line = sentence?.trim() || lineFor({ word: printed, page: 0 }, story.paragraphs);
  const kept = line && shorten(line, printed);
  const known = story.vocabulary.find(item => same(item.word, printed));
  if (known) return { word: known.word, definition: known.definition, hint: known.hint, ...(kept ? { sentence: kept } : {}) };
  if (!kept) return undefined;
  const small = printed.toLowerCase();
  return { word: everyday.has(small) && printed !== 'I' ? small : printed, definition: OWN_MEANING, hint: kept, sentence: kept, own: true };
}

/** The same list comes back when nothing changes. A word saved earlier gains its sentence. */
export function keepWord(words: SavedWord[], entry: BankEntry, readerId: string, storyId: string): SavedWord[] {
  const index = words.findIndex(item => item.readerId === readerId && same(item.word, entry.word));
  if (index < 0) return [...words, { ...entry, readerId, storyId, mastered: false }].slice(-MAX_WORDS);
  if (words[index].sentence !== undefined || !entry.sentence || words[index].storyId !== storyId) return words;
  return words.map((item, i) => i === index ? { ...item, sentence: entry.sentence } : item);
}
export const dropWord = (words: SavedWord[], readerId: string, word: string): SavedWord[] =>
  words.filter(item => item.readerId !== readerId || !same(item.word, word));

/** The sentence cut into parts. Every odd part is the word. */
export function splitAtWord(sentence: string, word: string): string[] {
  const target = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), parts: string[] = [];
  let rest = sentence;
  for (;;) {
    const match = new RegExp('(^|[^\\p{L}\\p{N}])(' + target + ')(?=$|[^\\p{L}\\p{N}])', 'iu').exec(rest);
    if (!match) return [...parts, rest];
    const at = match.index + match[1].length;
    parts.push(rest.slice(0, at), rest.slice(at, at + match[2].length));
    rest = rest.slice(at + match[2].length);
  }
}
/** What the quiz shows: the reviewed meaning, or the reader's own sentence with a space for the word. */
export const quizLine = (item: SavedWord) => item.own && item.sentence ? splitAtWord(item.sentence, item.word).map((part, i) => i % 2 ? '____' : part).join('') : item.definition;
