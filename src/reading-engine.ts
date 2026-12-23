/**
 * Small, deterministic helpers shared by the native app and its web preview.
 *
 * A speech recognizer supplies a best-guess transcript, not a reading assessment.
 * These matches are only a visual place-keeping aid. Missing words, low confidence,
 * dialect, a self-correction, or an unavailable recognizer must never be described
 * as a child's pronunciation error, disability, grade level, or accuracy score.
 */

export type ReadingAlignment = {
  /** Zero-based indices in tokenize(expectedText); only exact normalized matches. */
  matchedIndices: number[];
  /** Position after the last matched display token, or zero if nothing matched. */
  nextIndex: number;
  /** All recognized lexical tokens, including repetitions and inserted words. */
  heardWords: number;
  /** Matched expected words / expected lexical words. This is NOT accuracy. */
  coverage: number;
};

/** Preserve punctuation and spelling for display, while splitting on whitespace. */
export function tokenize(text: string): string[] {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/u) : [];
}

/** Compare spelling without case, accent marks, apostrophes, or punctuation. */
export function normalize(word: string): string {
  return word
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("en-US")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

// Lessons use short pages. Bound work even if a platform unexpectedly returns a
// very large transcript: at most 512 × 1,024 small integer DP cells per update.
const MAX_EXPECTED_WORDS = 512;
const MAX_HEARD_WORDS = 1_024;

/**
 * Find an order-preserving sequence of exact word matches. Omissions do not shift
 * every following word; extra/repeated recognized words receive no extra credit.
 * Ties prefer earlier expected words, making an unfinished sentence stay near
 * its beginning instead of jumping to a later repetition of the same word.
 *
 * The full expected word count remains the denominator when bounds are reached.
 * An empty expected page or transcript always returns zero coverage.
 */
export function alignReading(expectedText: string, transcript: string): ReadingAlignment {
  const expectedAll = tokenize(expectedText)
    .map((word, index) => ({ word: normalize(word), index }))
    .filter(({ word }) => word.length > 0);
  const heardAll = tokenize(transcript).map(normalize).filter(Boolean);
  const empty: ReadingAlignment = {
    matchedIndices: [],
    nextIndex: 0,
    heardWords: heardAll.length,
    coverage: 0,
  };
  if (expectedAll.length === 0 || heardAll.length === 0) return empty;

  const expected = expectedAll.slice(0, MAX_EXPECTED_WORDS);
  const heard = heardAll.slice(0, MAX_HEARD_WORDS);
  const width = heard.length + 1;
  const scores = new Uint16Array((expected.length + 1) * width);

  // Longest common subsequence, with deterministic earliest-word tie handling.
  for (let i = expected.length - 1; i >= 0; i -= 1) {
    for (let j = heard.length - 1; j >= 0; j -= 1) {
      const match = expected[i].word === heard[j]
        ? 1 + scores[(i + 1) * width + j + 1]
        : 0;
      scores[i * width + j] = Math.max(
        match,
        scores[(i + 1) * width + j],
        scores[i * width + j + 1],
      );
    }
  }

  const matchedIndices: number[] = [];
  let i = 0;
  let j = 0;
  while (i < expected.length && j < heard.length) {
    if (
      expected[i].word === heard[j]
      && scores[i * width + j] === 1 + scores[(i + 1) * width + j + 1]
    ) {
      matchedIndices.push(expected[i].index);
      i += 1;
      j += 1;
    } else if (scores[i * width + j + 1] >= scores[(i + 1) * width + j]) {
      // Ignore an insertion first when either route has the same match count.
      j += 1;
    } else {
      i += 1;
    }
  }

  return {
    matchedIndices,
    nextIndex: matchedIndices.length > 0 ? matchedIndices[matchedIndices.length - 1] + 1 : 0,
    heardWords: heardAll.length,
    coverage: matchedIndices.length / expectedAll.length,
  };
}

/** Calendar key in the reader's device timezone, never a UTC date slice. */
export function localDateKey(date: Date = new Date()): string {
  if (!Number.isFinite(date.getTime())) return "";
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

/**
 * Count consecutive local calendar days with a completed lesson. A streak can
 * begin today or yesterday. Invalid timestamps and future completions are ignored.
 * Calendar arithmetic, rather than subtracting 24 hours, handles DST boundaries.
 */
/** Saves one finished story. Its bookmark goes with it, so the story is never offered as unfinished. */
export function addStory<T extends Pick<import('./types').AppData, 'sessions' | 'bookmarks'>>(data: T, session: import('./types').Session): T {
  return { ...data, sessions: [session, ...data.sessions].slice(0, 5000),
    bookmarks: data.bookmarks.filter(mark => mark.readerId !== session.readerId || mark.storyId !== session.storyId) };
}

export function computeStreak(
  sessions: ReadonlyArray<{ completedAt: string }>,
  now: Date = new Date(),
): number {
  if (!Number.isFinite(now.getTime())) return 0;
  const completedDays = new Set<string>();
  for (const session of sessions) {
    const completion = new Date(session.completedAt);
    if (Number.isFinite(completion.getTime()) && completion.getTime() <= now.getTime()) {
      completedDays.add(localDateKey(completion));
    }
  }
  // Noon avoids exceptional local midnight transitions in some timezones.
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  if (!completedDays.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (completedDays.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * Start with an unread story in the selected practice band. Once all are read,
 * choose the least-practiced story, with catalog order breaking ties. This makes
 * a stable, balanced rereading cycle without assuming a session sort order.
 *
 * Bands are adult-selected practice groupings, not validated reading levels.
 * If a band has no stories, use the full catalog. An empty catalog returns undefined.
 */
export function readingRecommendation<T extends { id: string; level: string }>(
  stories: ReadonlyArray<T>,
  level: string,
  sessions: ReadonlyArray<{ storyId: string }>,
): T | undefined {
  const matching = stories.filter(story => story.level === level);
  const pool = matching.length > 0 ? matching : stories;
  const counts = new Map<string, number>();
  for (const session of sessions) {
    counts.set(session.storyId, (counts.get(session.storyId) ?? 0) + 1);
  }
  let recommendation: T | undefined;
  let leastCount = Number.POSITIVE_INFINITY;
  for (const story of pool) {
    const count = counts.get(story.id) ?? 0;
    if (count < leastCount) {
      recommendation = story;
      leastCount = count;
    }
  }
  return recommendation;
}

// Search within individual words, including place names from the catalog metadata.
export function storyMatches(story: import('./types').Story, query: string) {
  const terms = tokenize(query).map(normalize).filter(Boolean);
  if (!terms.length) return true;
  const words = [story.title, story.subtitle, story.category, story.setting, story.region,
    story.genre, ...story.paragraphs].join(' ').split(/\s+/u).map(normalize);
  return terms.every(term => words.some(word => word.startsWith(term)));
}
