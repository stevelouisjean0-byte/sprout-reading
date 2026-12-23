import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { Offer, Purchase } from './family-plan';

/** The App Store on this device. See modules/sprout-store. Nothing about a reader is ever passed to it. */
export type Store = {
  offer(id: string): Promise<Offer | null>;
  active(id: string): Promise<boolean>;
  buy(id: string): Promise<Purchase>;
  restore(): Promise<void>;
  manage(): Promise<boolean>;
  addListener(event: 'change', listener: () => void): { remove(): void };
};

/** Only the iPhone and iPad app sells the plan. In a browser and on Android nothing is for sale, and every story is open. */
export const store: Store | null = Platform.OS === 'ios' ? requireOptionalNativeModule<Store>('SproutStore') : null;
