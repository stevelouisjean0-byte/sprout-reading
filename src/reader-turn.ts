import type { FollowView } from './read-with-me.ts';

/** After a word is played the microphone waits this long, so a child who taps several words opens it once, not each time. */
export const REOPEN_MS = 650;

/**
 * What a child sees during their own turn, one thing at a time. The microphone closes whenever a word is played and
 * opens again after it. That is Sprout's work, so the page stays the same until it is ready.
 */
export type Moment = 'opening' | 'listening' | 'silent' | 'helping' | 'ready' | 'stopped' | 'done';

export function readerMoment({ view, status, speaking, on, opened, stopped }: {
  view?: FollowView; status: 'idle' | 'requesting' | 'listening'; speaking: boolean;
  /** Reading out loud is on for this page. */
  on: boolean;
  /** The microphone has been open on this page already. */
  opened: boolean; stopped: boolean;
}): Moment {
  if (view && view.at < 0) return 'done';
  if (status === 'listening') return view?.silent ? 'silent' : 'listening';
  // Asked before `speaking`, because Sprout's page can take a moment to go quiet after the child takes over.
  if (status === 'requesting') return opened ? 'helping' : 'opening';
  if (speaking) return 'helping';
  if (stopped) return 'stopped';
  if (on) return opened ? 'helping' : 'opening';
  return 'ready';
}

/** For the grown-up nearby, when this device cannot listen. A child can still read every page. */
export const micHelp = {
  access: 'Grown-ups: to follow along, let Sprout use the microphone and speech recognition in Settings.',
  dictation: 'Grown-ups: to follow along, turn on Dictation in Settings, under General and Keyboard.',
} as const;

/** One calm line for each moment. None of them says a word was missed. */
export function readerHint(moment: Moment, view?: FollowView): string {
  switch (moment) {
    case 'done': return 'That’s the whole page. Turn it when you’re ready.';
    case 'opening': return 'Getting ready…';
    case 'helping': return 'Listen, then keep reading.';
    case 'silent': return 'I can’t hear you. Come closer.';
    case 'stopped': return 'Listening stopped. You can keep reading.';
    case 'ready': return 'Your turn. Tap a word any time to hear it.';
    case 'listening': return view?.missed.includes(view.at) ? 'Try the red word, or tap it.' : view?.started ? 'I’m following along.' : 'Your turn! Read the yellow word.';
  }
}

/**
 * Three ways to read a story page. Sprout reads it, the reader reads it, or Echo: one sentence at a time,
 * Sprout first and then the reader with the same sentence. Echo uses the story's own recording and the
 * same turn-taking as a whole page, so it needs no new sound.
 */
export type Way = 'sprout' | 'reader' | 'echo';
export const ways: readonly { way: Way; label: string; says: string }[] = [
  { way: 'sprout', label: 'Sprout reads', says: 'Sprout reads' },
  { way: 'reader', label: 'I read', says: 'I read' },
  { way: 'echo', label: 'Echo', says: 'Echo. Sprout reads one sentence, then I read it' },
];

/** One calm line for each moment of Echo Reading. None of them says a word was missed. */
export function echoHint(moment: Moment, view?: FollowView, nextLabel = 'Next sentence'): string {
  switch (moment) {
    case 'opening': case 'helping': return 'Listen to the sentence. Then you read it.';
    case 'ready': return 'Your turn. Read the same sentence.';
    case 'done': return `You read the sentence. Tap ${nextLabel}.`;
    default: return readerHint(moment, view);
  }
}

/**
 * Repeated Reading. A finished story can be read again in the same sitting. Only the readings are counted:
 * no speed, no score from listening, and no second star. The questions are asked once, so first answers stay first.
 */
export const firstReading = (reading: number) => reading <= 1;
/** Shown beside the page number from the second reading on. */
export const readingLabel = (reading: number) => firstReading(reading) ? '' : ` · Reading ${reading}`;
/** What the finish screen says after a story is read again. */
export const readAgainLine = (title: string, reading: number) => `You read ${title} ${reading} times today.`;
/** At the last page, a first reading goes to the questions and a later reading goes straight to the finish. */
export const afterLastPage = (reading: number): 'quiz' | 'result' => firstReading(reading) ? 'quiz' : 'result';


export function readingAction(step: { label: string; endsPage: boolean; quiz: boolean }, pass: number, timeUp: boolean) {
  if (step.endsPage && timeUp) return 'Go to paper';
  return step.quiz && afterLastPage(pass) === 'result' ? 'Finish reading' : step.label;
}
