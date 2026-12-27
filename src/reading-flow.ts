/** Device sentence segmentation when available; fallback preserves source wording. */
export function readingSentences(text: string): string[] {
  try {
    const Segmenter = (Intl as unknown as { Segmenter?: new (locale: string, options: { granularity: string }) => { segment: (text: string) => Iterable<{ segment: string }> } }).Segmenter;
    if (Segmenter) {
      const segments = [...new Segmenter('en', { granularity: 'sentence' }).segment(text)].map(s => s.segment.trim()).filter(Boolean);
      return segments.length ? segments : [text.trim()];
    }
  } catch { /* Older native engines can use the punctuation fallback below. */ }
  const sentences: string[] = [];
  let start = 0;
  for (const match of text.matchAll(/[.!?]+["'”’)\]]*(?:\s+|$)/gu)) {
    const end = (match.index ?? 0) + match[0].length;
    const sentence = text.slice(start, end).trim();
    if (sentence) sentences.push(sentence);
    start = end;
  }
  const tail = text.slice(start).trim();
  if (tail) sentences.push(tail);
  return sentences.length ? sentences : [text.trim()];
}


// Only a forward step past the final sentence can end a page for daily reading.
export function readingStep(pages: string[][], page: number, sentence: number, focus: boolean, direction: -1 | 1) {
  const count = pages[page].length;
  const current = Math.max(0, Math.min(sentence, count - 1));
  const next = current + direction;
  if (focus && next >= 0 && next < count) {
    return { page, sentence: next, label: direction === 1 ? 'Next sentence' : 'Previous sentence', disabled: false, quiz: false, endsPage: false };
  }
  const dest = page + direction;
  const quiz = dest === pages.length;
  return {
    page: quiz || dest < 0 ? page : dest,
    sentence: quiz ? current : focus && direction < 0 && dest >= 0 ? pages[dest].length - 1 : 0,
    label: quiz ? 'Story questions' : direction === 1 ? 'Next page' : 'Previous page',
    disabled: dest < 0,
    quiz,
    endsPage: direction === 1,
  };
}

export function pagePosition(page:number, pages:number, index:number, count:number, focus:boolean) {
  return (page + (focus ? (index + 1) / count : 1)) / pages;
}

export function formatMinutes(seconds: number) {
  if (seconds <= 0) return '0';
  if (seconds < 60) return '<1';
  return String(Math.floor(seconds / 60));
}

// Use the exact word position so a repeated word gets its own sentence.
export function sentenceAt(text: string, sentences: string[], position: number) {
  let cursor = 0;
  for (const sentence of sentences) {
    const start = text.indexOf(sentence, cursor);
    if (start < 0) break;
    cursor = start + sentence.length;
    if (position >= start && position < cursor) return sentence;
  }
  return text;
}

export function readingTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return [minutes && minutes + ' min', (rest || !minutes) && rest + ' sec'].filter(Boolean).join(' ');
}

type ClockState = {
  paused: boolean;
  comfortOpen: boolean;
  takingBreak: boolean;
  active: boolean;
  anySpeaking: boolean;
  busy: boolean;
  requesting: boolean;
};

export function readingClockRuns(mode: 'reading' | 'quiz' | 'result', state: ClockState) {
  return mode === 'reading' && state.active && !state.paused && !state.comfortOpen &&
    !state.takingBreak && !state.anySpeaking && !state.busy && !state.requesting;
}

/** A spoken character can light one word. Spaces never inherit its background. */
export function currentWordIndex(words: {start: number; end: number}[], char: number | null) {
  if (char === null) return -1;
  return words.findIndex(w => w.start <= char && char < w.end);
}

/** Every story picture is drawn at this shape and shown whole. */
export const PICTURE_SHAPE = 3 / 2;
/** Header, progress bar, padding, the hint row under the words and the controls under a story page. */
const AROUND_THE_PAGE = 384;
/**
 * The picture for every page of a story. It gives way to the words: a story with long pages gets a smaller
 * picture, never a stretched or cropped one.
 */
export function pictureSize({ width, height, lines, lineHeight, above = 0 }: { width: number; height: number; lines: number; lineHeight: number;
  /** Points the page needs besides its words, such as the labels over a story's first page. */ above?: number }) {
  const room = Math.max(180, height - AROUND_THE_PAGE);
  const largest = Math.min(width / PICTURE_SHAPE, room * .56);
  // On a phone a long page keeps a small picture and still fits. A tablet has the room for a larger one.
  const smallest = Math.min(largest, room < 500 ? 80 : Math.max(88, room * .3));
  const tall = Math.round(Math.max(smallest, Math.min(largest, room - Math.ceil(lines) * lineHeight - above)));
  return { width: Math.round(tall * PICTURE_SHAPE), height: tall };
}

/** The stars on screen and the saved result use the same first answers. */
export function storyScore(questions: { correctIndex: number }[], answers: number[]) {
  return questions.reduce((sum, question, i) => sum + Number(answers[i] === question.correctIndex), 0);
}
