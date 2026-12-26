import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { Offer, Purchase } from './family-plan';
import type { PlanStatus } from './trial';

/** The App Store on this device. See modules/sprout-store. Nothing about a reader is ever passed to it. */
export type Store = {
  offer(id: string): Promise<Offer | null>;
  active(id: string): Promise<PlanStatus | null>;
  buy(id: string): Promise<Purchase>;
  restore(): Promise<void>;
  manage(): Promise<boolean>;
  remind(items: { at: string; title: string; body: string }[], ask: boolean): Promise<boolean>;
  addListener(event: 'change', listener: () => void): { remove(): void };
};

/** Only the iPhone and iPad app sells the plan. In a browser and on Android nothing is for sale, and every story is open. */
export const store: Store | null = Platform.OS === 'ios' ? requireOptionalNativeModule<Store>('SproutStore') : null;
