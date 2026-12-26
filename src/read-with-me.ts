import type { Why } from './practice-words.ts';
import { normalize, tokenize } from './reading-engine.ts';
import { soundsLike } from './word-sounds.ts';

/**
 * Follows a child's voice across one page.
 *
 * It keeps places on the page, never what the device heard. A word that was not heard,
 * was heard as another word, or came after a long quiet moment can be offered for practice.
 * Speech recognition makes mistakes, so every rule here gives the reader the benefit of
 * the doubt, and nothing here can reach a score, a star, a level or the next page.
 */

export type Follow = {
  /** The device's best guesses for the current phrase. Used at once and never kept. */
  hear(guesses: string[], final: boolean, now: number): void;
  /** Notices time passing. Returns when to look again, or 0 after a long silence. */
  look(now: number): number;
  /** The microphone opened again. Its first moments can miss a word. */
  resume(now: number, again?: boolean): void;
  /** A phone may end a turn after a quiet moment. True means the microphone opens again by itself and the page stays the same. */
  steady?: boolean;
  /** The child asked to hear this word, so it is not collected for practice. When it is just ahead, they are there now. */
  helped(index: number): void;
  view(): FollowView;
  /** Printed words to practice from this page. */
  practice(): { word: string; why: Why }[];
  /** The words on the page, so the device expects them. They stay on the device. */
  hints: string[];
};
export type FollowView = {
  /** The word to read now, or -1 when the page is finished. */
  at: number;
  /** Every word before this place shows at full strength, heard or not. */
  done: number;
  marked: number[];
  /** Words shown in red: heard as something else, left out, or not recognized. Reading the word again clears it. Nothing here is saved. */
  missed: number[];
  /** True after a long quiet moment in the middle of a sentence. */
  waiting: boolean;
  started: boolean;
  /** The microphone has been open for a while and nothing on this page has been heard. */
  silent: boolean;
};

export const PAUSE_MS = 5_000;
export const QUIET_MS = 40_000;
export const SILENT_MS = 7_000;
const SETTLE_MS = 1_200;
/** A longer gap is a lost line or a lost signal, not a list of hard words. */
const LONGEST_GAP = 3;

// Speech services often drop or swap these, and some home languages do not use them.
const small = new Set('a an the and of to in is it at on as or i'.split(' '));

/** Words the story capitalizes inside a sentence. Devices rarely know a character's name. */
export function storyNames(paragraphs: readonly string[]): Set<string> {
  const names = new Set<string>();
  for (const text of paragraphs) for (const match of text.matchAll(/(?:[\p{L}\p{N},;:]|,["”’'])\s+[“"‘']?(\p{Lu}[\p{L}’'-]*)/gu)) {
    const word = normalize(match[1]);
    if (word !== 'i' && !/^i(m|ll|d|ve)$/.test(word)) names.add(word);
  }
  return names;
}

const ones = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const ordinals: Record<string, string> = { '1st': 'first', '2nd': 'second', '3rd': 'third', '4th': 'fourth', '5th': 'fifth', '6th': 'sixth', '7th': 'seventh', '8th': 'eighth', '9th': 'ninth', '10th': 'tenth' };
/** Devices write "24" for twenty-four. */
export function spoken(word: string): string {
  if (ordinals[word]) return ordinals[word];
  if (!/^\d{1,2}$/.test(word)) return word;
  const value = Number(word);
  return value < 20 ? ones[value] : tens[Math.floor(value / 10)] + (value % 10 ? ones[value % 10] : '');
}

type Match = { one(heard: string): Uint8Array; two(heard: string): Uint8Array };
/**
 * Where one heard word fits on this page. The answers are remembered only until the
 * phrase ends, because phones send the same phrase again with every new word.
 */
function matcher(page: string[]) {
  const ones = new Map<string, Uint8Array>(), twos = new Map<string, Uint8Array>();
  const recall = (memory: Map<string, Uint8Array>, heard: string, fits: (n: number) => boolean) => {
    let row = memory.get(heard);
    if (!row) memory.set(heard, row = Uint8Array.from(page, (_, n) => Number(fits(n))));
    return row;
  };
  return {
    one: (heard: string) => recall(ones, heard, n => soundsLike(page[n], heard)),
    two: (heard: string) => recall(twos, heard, n => heard.length > 3 && n + 1 < page.length && soundsLike(heard, page[n] + page[n + 1])),
    forget() { ones.clear(); twos.clear(); },
  };
}

const HEARD = 2, WEAK = .8, EXTRA = -.3;
const MAX_WORDS = 400, MAX_GUESS = 160;

/**
 * Lay one phrase along the page, starting where the reader is. After a missed word the
 * next words must match too, so one stray word cannot carry the place ahead.
 */
function lay(page: string[], from: number, phrase: string[], match: Match) {
  const words = page.slice(from, from + phrase.length * 2 + 12);
  const single = phrase.map(word => match.one(word));
  const joined = phrase.map((word, j) => j + 1 < phrase.length ? match.one(word + phrase[j + 1]) : undefined);
  const double = phrase.map(word => match.two(word));
  const width = phrase.length + 1;
  const size = (words.length + 1) * width;
  // on: the last printed word was heard. gap: at least one word since then was not.
  const on = new Float64Array(size).fill(-Infinity), gap = new Float64Array(size).fill(-Infinity);
  const onFrom = new Int32Array(size).fill(-1), gapFrom = new Int32Array(size).fill(-1);
  on[0] = 0;
  const toOn = (to: number, score: number, source: number) => { if (score > on[to] + 1e-9) { on[to] = score; onFrom[to] = source; } };
  const toGap = (to: number, score: number, source: number) => { if (score > gap[to] + 1e-9) { gap[to] = score; gapFrom[to] = source; } };
  for (let i = 0; i <= words.length; i++) for (let j = 0; j <= phrase.length; j++) {
    const at = i * width + j;
    for (const inGap of [0, 1]) {
      const score = inGap ? gap[at] : on[at];
      if (score === -Infinity) continue;
      const source = at * 2 + inGap;
      if (j < phrase.length) (inGap ? toGap : toOn)(at + 1, score + EXTRA, source);
      if (i === words.length) continue;
      const word = words[i], tiny = small.has(word);
      // Skip a printed word, or trade it for the word that was said.
      toGap(at + width, score + (tiny ? -.3 : -1) + (inGap ? 0 : tiny ? -.5 : -1.5), source);
      if (j === phrase.length) continue;
      toGap(at + width + 1, score + (tiny ? -.6 : inGap ? -1.3 : -1.6), source);
      const value = inGap && tiny ? WEAK : HEARD;
      if (single[j][from + i]) toOn(at + width + 1, score + value, source);
      // "sun flower" for sunflower, and "sunflower" for sun flower
      if (word.length > 3 && joined[j]?.[from + i]) toOn(at + width + 2, score + value, source);
      if (i + 1 < words.length && double[j][from + i]) toOn(at + 2 * width + 1, score + 2 * HEARD, source);
    }
  }
  let best = 0, bestScore = -Infinity;
  for (let i = 0; i <= words.length; i++) {
    const at = i * width + phrase.length;
    if (on[at] > bestScore + 1e-9) { bestScore = on[at]; best = at * 2; }
  }
  const heard: number[] = [];
  /** Printed words that had another word said in their place. */
  const changed = new Set<number>();
  let extras = 0, tried = -1, missed: number[] = [];
  const close = () => { if (extras) missed.forEach(i => changed.add(i)); extras = 0; missed = []; };
  for (let node = best; node > 1;) {
    const at = node >> 1, inGap = node & 1;
    const source = inGap ? gapFrom[at] : onFrom[at];
    if (source < 0) break;
    const before = source >> 1, first = from + Math.floor(before / width);
    const printedWords = Math.floor(at / width) - Math.floor(before / width), said = at % width - before % width;
    if (!inGap && printedWords && said) {
      if (tried < 0) tried = extras;
      close();
      for (let k = printedWords - 1; k >= 0; k--) heard.push(first + k);
    } else {
      if (printedWords) missed.push(first);
      extras += said;
    }
    node = source;
  }
  const tail = tried < 0 ? extras : tried;
  close();
  return { heard: heard.reverse(), changed, tried: tail };
}

export function readWithMe(passage: string, names: ReadonlySet<string> = new Set()): Follow {
  const printed = tokenize(passage);
  // Skip a token that is only punctuation, such as a dash.
  const places = printed.map((_, i) => i).filter(i => normalize(printed[i]));
  const page = places.map(i => normalize(printed[i])).slice(0, MAX_WORDS);
  const opensSentence = places.map((place, n) => n === 0 || /[.!?…]["'”’)\]]*$/u.test(printed[place - 1] ?? ''));

  const match = matcher(page);
  const heard = new Set<number>();
  const marks = new Map<number, Why>();
  const spared = new Set<number>();
  /** Words from this page heard at least once, so a word read right anywhere is not collected. */
  const known = new Set<string>();
  const gaps = new Map<number, { why: Why; since: number }>();
  /** Names turn red too, but a device rarely knows them, so they are never collected for practice. */
  const off = new Set<number>();
  /** The word the reader is on, once something else was heard in its place. */
  let stuck = -1, triedAt = 0;
  let phraseStart = 0, place = 0, finished = '';
  let opened = Infinity; // the first word heard since the microphone opened
  let lastSpeech = 0, tried = 0, waiting = false, started = false;
  let openedAt = 0, spoke = false, silent = false;

  const mayMark = (n: number) => !small.has(page[n]) && !spared.has(n) && !heard.has(n) && !known.has(page[n]);

  function settle(now: number, final: boolean) {
    for (const [n, gap] of gaps) if (mayMark(n) && (final || now - gap.since >= SETTLE_MS)) {
      if (names.has(page[n])) off.add(n); else marks.set(n, marks.get(n) ?? gap.why);
    }
    for (const n of marks.keys()) if (!mayMark(n)) marks.delete(n);
    for (const n of off) if (!mayMark(n)) off.delete(n);
    // A half-heard word often becomes the right one a moment later, so red waits until the device has settled.
    if (tried && place < page.length && (final || now - triedAt >= SETTLE_MS)) stuck = place;
    else if (stuck !== place) stuck = -1;
  }

  function hear(guesses: string[], final: boolean, now: number) {
    const phrases = guesses.map(guess => tokenize(guess.replace(/[-–—]/gu, ' ')).map(normalize).filter(Boolean).map(spoken).slice(-MAX_GUESS))
      .filter(phrase => phrase.length);
    if (!phrases.length || place >= page.length) return;
    spoke = true;
    silent = false;
    // Some devices send a finished phrase twice.
    const phrase = phrases[0].join(' ');
    if (final && phrase === finished && phraseStart === place) return;
    lastSpeech = now;
    waiting = false;
    const lines = phrases.map(words => lay(page, phraseStart, words, match));
    const line = lines.reduce((best, other) => other.heard.length > best.heard.length ? other : best);
    if (!tried && line.tried) triedAt = now;
    tried = line.tried;
    const before = place;
    place = phraseStart;
    if (line.heard.length) {
      started = true;
      opened = Math.min(opened, line.heard[0]);
      place = line.heard.at(-1)! + 1;
    }
    for (const n of lines.flatMap(other => other.heard)) if (n < place) heard.add(n);
    // Keep a word that an earlier guess had heard, even if the device now changes its mind.
    while (heard.has(place)) place++;
    for (const n of heard) if (n >= place) heard.delete(n);
    if (place !== before) triedAt = now;
    for (const words of phrases) for (const word of words) if (page.includes(word)) known.add(word);

    // Short gaps, with words heard on both sides since the microphone opened.
    const current = new Set<number>();
    for (let n = Math.max(opened, phraseStart - LONGEST_GAP); n < place; n++) {
      if (heard.has(n)) continue;
      let end = n;
      while (!heard.has(end)) end++;
      const missed = Array.from({ length: end - n }, (_, k) => n + k).filter(k => !small.has(page[k]));
      let after = 0;
      for (let k = end; k < place; k++) after += Number(heard.has(k));
      if (after >= 2 && missed.length <= LONGEST_GAP) for (const k of missed) {
        current.add(k);
        const why = line.changed.has(k) ? 'changed' : gaps.get(k)?.why ?? 'skipped';
        gaps.set(k, { why, since: gaps.get(k)?.since ?? now });
      }
      n = end;
    }
    // Another word said at the very start is not a clipped start. It shows red once the reader is two words further on.
    for (const k of line.changed) if (k < opened && !small.has(page[k])) {
      let after = 0;
      for (let n = k + 1; n < place; n++) after += Number(heard.has(n));
      if (after >= 2) off.add(k);
    }
    for (const n of gaps.keys()) if (!current.has(n) && n >= phraseStart) gaps.delete(n);
    settle(now, final || place >= page.length);
    if (final) { phraseStart = place; finished = phrase; match.forget(); }
  }

  function look(now: number) {
    settle(now, false);
    if (now >= lastSpeech + QUIET_MS) return 0;
    if (!spoke && !started && now >= openedAt + SILENT_MS) silent = true;
    const next = [lastSpeech + QUIET_MS, ...(spoke || started ? [] : [openedAt + SILENT_MS]), ...[...gaps].filter(([n]) => mayMark(n) && !marks.has(n)).map(([, gap]) => gap.since + SETTLE_MS), ...(tried && stuck !== place ? [triedAt + SETTLE_MS] : [])];
    // The end of a sentence is a natural breath. A stop after another try is not a pause.
    // The last word on a page may have been read softly before the child looked up.
    if (started && place < page.length - 1 && !opensSentence[place] && !tried) {
      if (now >= lastSpeech + PAUSE_MS) {
        waiting = true;
        const target = small.has(page[place]) && !opensSentence[place + 1] ? place + 1 : place;
        if (mayMark(target) && !names.has(page[target])) marks.set(target, 'paused');
      } else next.push(lastSpeech + PAUSE_MS);
    }
    return Math.min(...next.filter(time => time > now));
  }

  return {
    hear, look,
    hints: [...new Set(page)].filter(word => word.length > 2).slice(0, 100),
    steady: true,
    resume(now, again = false) {
      match.forget(); phraseStart = place; opened = Infinity; finished = ''; tried = 0;
      if (!again) { lastSpeech = openedAt = now; spoke = silent = waiting = false; }
    },
    helped(index) {
      const n = places.indexOf(index);
      // A child who points at each word moves the place along with their finger. A word far ahead is only a question.
      if (n > place && n - place <= LONGEST_GAP) { phraseStart = place = n; finished = ''; tried = 0; waiting = false; }
      // Hearing the word gives a fresh try.
      if (n === place) { stuck = -1; tried = 0; waiting = false; }
      if (n < 0 || marks.get(n) === 'paused') return;
      spared.add(n);
      marks.delete(n);
      off.delete(n);
    },
    view: () => ({
      at: places[place] ?? -1,
      done: places[place] ?? printed.length,
      marked: [...marks.keys()].map(n => places[n]),
      missed: [...new Set([...[...marks.keys()].filter(n => n < place), ...off, ...(place < page.length && (stuck === place || waiting) ? [place] : [])])].sort((a, b) => a - b).map(n => places[n]),
      waiting, started, silent,
    }),
    practice: () => [...marks].sort(([a], [b]) => a - b)
      .map(([n, why]) => {
        const word = printed[places[n]].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
        return { word: names.has(page[n]) || /^I\b/u.test(word) ? word : word.toLocaleLowerCase('en-US'), why };
      }),
  };
}
