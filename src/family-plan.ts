import type { Level } from './types';

export type PlanKind = 'yearly' | 'monthly';
/** The two subscriptions exactly as App Store Connect knows them. They open the same things. Apple never lets a product ID be changed or used again. */
export const FAMILY_PLAN = { name: 'Sprout Family', ids: {
  yearly: 'com.stevenlouisjean.sproutreading.family.yearly',
  monthly: 'com.stevenlouisjean.sproutreading.family.monthly',
} } as const satisfies { name: string; ids: Record<PlanKind, string> };
export const planKinds: readonly PlanKind[] = ['yearly', 'monthly'];
export const planLabel: Record<PlanKind, string> = { yearly: 'Yearly', monthly: 'Monthly' };

/** Four stories in each reading group are free for everyone, with no time limit. Word lessons, games and reports are free too. */
export const freeStories: Record<Level, readonly string[]> = {
  Starting: ['light-on-the-path', 'the-red-kite', 'tiny-seeds-big-change', 'water-for-the-little-plant'],
  Growing: ['the-garden-sign', 'a-better-route', 'a-bridge-for-beetles', 'how-butterflies-grow'],
  Stretching: ['the-silent-rehearsal', 'what-the-rain-revealed', 'the-baobabs-long-story', 'the-invention-club'],
};
const free = new Set(Object.values(freeStories).flat());
export const freeCount = free.size;

/** `active` stays undefined until the App Store on this device has answered. */
export type Access = { selling: boolean; active: boolean | undefined };

/**
 * A story waits for the plan only where the plan is sold, and only after the App Store has said it is not active. A story
 * the family wrote is never locked, and neither is one a reader has already started.
 */
export const isLocked = ({ selling, active }: Access, id: string, library: ReadonlySet<string>, started?: string): boolean =>
  selling && active === false && library.has(id) && !free.has(id) && id !== started;

type Unit = 'day' | 'week' | 'month' | 'year';
/** What the App Store shows for this family's country. Sprout never writes a price of its own. */
export type Offer = { price: string; unit: Unit; count: number; freeUnit?: Unit; freeCount?: number };
const several = (count: number, unit: Unit) => `${count} ${unit}${count === 1 ? '' : 's'}`;
export const priceLine = ({ price, unit, count }: Offer) => `${price} ${count === 1 ? 'a ' + unit : 'every ' + several(count, unit)}`;
export const trialLine = ({ freeUnit, freeCount }: Offer) => freeUnit && freeCount ? several(freeCount, freeUnit) + ' free' : undefined;

/** Both prices in one line for the grown-up area, or nothing until the App Store has answered. */
export const bothPrices = (offers: Partial<Record<PlanKind, Offer>>): string =>
  (['monthly', 'yearly'] as const).flatMap(kind => { const offer = offers[kind]; return offer ? [priceLine(offer)] : []; }).join(' or ');

/** Apple asks for these facts beside the button: the length, the price, the renewal and how to stop it. */
export function terms(offer: Offer): string {
  const trial = trialLine(offer);
  return `${FAMILY_PLAN.name} is a subscription that lasts ${several(offer.count, offer.unit)} at a time.${trial ? ` It starts with ${trial}.` : ''} `
    + `${trial ? 'After that, ' : ''}${priceLine(offer)} is charged to your Apple Account${trial ? '' : ' when you confirm'}, and it renews by itself until you cancel. `
    + `To avoid the next charge, cancel at least 24 hours before the ${trial ? 'free time or the ' : ''}current period ends. You can cancel on this page, or in Settings under your name and Subscriptions.`;
}

/** Apple takes the payment, and it accepts more than Apple Pay. These are the ways it lists for the United States, where the plan is sold. */
export const waysToPay = ['Credit or debit card', 'PayPal', 'Apple Pay', 'Apple gift card', 'Apple Cash'] as const;
/** Apple's own page on adding a payment method to an Apple Account. */
export const PAYMENT_HELP = 'https://support.apple.com/118429';

/** Apple's standard agreement for apps. It covers this app until it has terms of its own. */
export const APPLE_TERMS = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

export type Purchase = 'bought' | 'pending' | 'cancelled' | 'unverified' | 'unavailable' | 'restricted';
/** What a grown-up reads after trying to buy. A cancelled purchase needs no comment. */
export const purchaseNote: Record<Purchase | 'failed', string> = {
  bought: 'Thank you. Every story is open.',
  pending: 'This is waiting for approval. The stories open by themselves once it is approved.',
  cancelled: '',
  unverified: 'The App Store could not confirm this purchase, so nothing changed yet. Tap Restore purchases in a moment.',
  unavailable: 'The plan is not available from the App Store right now. Please try again later.',
  restricted: 'Purchases are turned off on this device. You can allow them in Settings, under Screen Time.',
  failed: 'The App Store did not finish. Please check your connection and try again.',
};
