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
