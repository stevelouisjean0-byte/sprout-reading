/** How long a grown-up can switch back without the PIN after returning to the reader's view. */
export const SWITCH_MINUTES = 10;
const LIMIT = SWITCH_MINUTES * 60_000;

/**
 * `inside`: the grown-up area is on screen. `pin` is true when the PIN opened it this time.
 * `open`: the reader's view is on screen, and one tap returns to the grown-up area.
 * Nothing here is saved, so a restart always asks for the PIN.
 */
export type GrownUpSession = { state: 'locked' } | { state: 'inside'; pin: boolean } | { state: 'open'; since: number };
export type SessionEvent = 'pin' | 'to-reader' | 'to-grown-up' | 'lock' | 'away';
export const locked: GrownUpSession = { state: 'locked' };

/** A device clock that was moved back also ends the session. */
export const canSwitch = (session: GrownUpSession, now: number) =>
  session.state === 'open' && now >= session.since && now < session.since + LIMIT;
export const timeLeft = (session: GrownUpSession, now: number) =>
  session.state === 'open' && canSwitch(session, now) ? session.since + LIMIT - now : 0;

export function nextSession(session: GrownUpSession, event: SessionEvent, now: number): GrownUpSession {
  if (event === 'pin') return { state: 'inside', pin: true };
  if (event === 'lock') return locked;
  if (event === 'to-reader') return session.state === 'inside' ? { state: 'open', since: now } : session;
  if (event === 'to-grown-up') return canSwitch(session, now) ? { state: 'inside', pin: false } : session.state === 'inside' ? session : locked;
  // Sprout left the screen. An unlocked reader's view must not wait there for whoever comes back.
  return session.state === 'open' ? locked : session;
}
