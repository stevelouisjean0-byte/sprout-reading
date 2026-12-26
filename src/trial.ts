/** What the App Store says about the plan on this device. Times are milliseconds, as in Date. */
export type PlanStatus = {
  on: boolean;
  /** When the free days or the paid period end. For a plan that is off, when it ended. */
  ends?: number;
  /** The free days, before the first payment. */
  trial?: boolean;
  /** Whether Apple will charge at the end. False once a grown-up has canceled. */
  renews?: boolean;
};

const HOUR = 3_600_000, DAY = 24 * HOUR;
/** Up to this long after the free days end, the signpost says so. After that it goes back to its usual words. */
export const ENDED_DAYS = 30;

/** "5 days left", then hours on the last day. A part of a day or an hour counts as a whole one, so it never says zero. */
export function timeLeft(ends: number, now: number): string {
  const left = ends - now;
  if (left <= 0) return 'Ended';
  const [count, unit] = left > DAY ? [Math.ceil(left / DAY), 'day'] : left > HOUR ? [Math.ceil(left / HOUR), 'hour'] : [1, 'hour'];
  return left <= HOUR ? 'Less than 1 hour left' : `${count} ${unit}${count === 1 ? '' : 's'} left`;
}

/**
 * The small timer on Today and in the Library. A child may see it, so it has no price and asks for nothing.
 * It stands out a little more in the last two days.
 */
export function trialTimer(status: PlanStatus | undefined, now: number): { text: string; soon: boolean; ended: boolean } | undefined {
  if (!status?.trial || !status.ends) return;
  if (status.on && status.ends > now) return { text: 'Free trial: ' + timeLeft(status.ends, now), soon: status.ends - now <= 2 * DAY, ended: false };
  return now - status.ends < ENDED_DAYS * DAY ? { text: 'Free trial ended', soon: true, ended: true } : undefined;
}

export const longDate = (time: number, locale?: string) => new Date(time).toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' });
const clock = (time: number, locale?: string) => new Date(time).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' });

/** For a grown-up on the plan page: the day it ends, and exactly what happens then. */
export function trialFacts(status: PlanStatus, price: string | undefined, free: number, now: number, locale?: string): { title: string; text: string } | undefined {
  if (!status.trial || !status.ends) return;
  const when = `${longDate(status.ends, locale)} at ${clock(status.ends, locale)}`;
  if (!status.on || status.ends <= now) return { title: 'Your free trial has ended', text: `${free} stories are still free. The others are locked. Choose a plan below to open them again.` };
  return { title: timeLeft(status.ends, now).replace(/ left$/, '') + ' left in your free trial', text: status.renews === false
    ? `It ends on ${when}. Apple shows that it will not renew, so the stories in the plan lock then. ${free} stay free. You can check this with the button below.`
    : `It ends on ${when}. ${price ? `Apple then charges ${price}` : 'Your plan then begins'}, and the stories stay open. To pay nothing, cancel at least 24 hours before it ends.` };
}

export type Reminder = { at: number; title: string; body: string };
/**
 * Two notices for the grown-up: three days and two days before the end, while there is still time to cancel.
 * They come at the time of day the trial began, which is never the middle of the night for whoever began it.
 */
export function reminders(status: PlanStatus | undefined, now: number, locale?: string): Reminder[] {
  if (!status?.on || !status.trial || !status.ends) return [];
  const ends = status.ends;
  return [3, 2].map(days => ({ at: ends - days * DAY, title: `Your Sprout free trial ends in ${days} days`, body: status.renews === false
    ? `It ends on ${longDate(ends, locale)}. After that, the stories in the plan lock. Open Sprout if you would like to keep them.`
    : `It ends on ${longDate(ends, locale)}, and your plan then begins. To stop it, cancel at least 24 hours before. Open Sprout to see your plan.` })).filter(item => item.at > now + 60_000);
}
