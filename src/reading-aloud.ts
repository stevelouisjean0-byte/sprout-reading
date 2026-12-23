import type { Reader, Settings } from './types';

/**
 * Reading out loud stays off until a grown-up turns it on. The choice made for one reader comes first.
 * A family that already turned on listening for the whole device has said yes for readers without a choice of their own.
 */
export const readsAloud = (reader: Pick<Reader, 'readWithMe'>, settings: Pick<Settings, 'voiceEnabled'>): boolean =>
  reader.readWithMe ?? settings.voiceEnabled;

/** What a grown-up reads before turning the microphone on. A device that sends speech online says so. */
export const approval = (name: string, onDevice: boolean) => ({
  title: `Turn on the microphone for ${onDevice ? name : 'reading'}?`,
  description: onDevice
    ? `Sprout follows along while ${name} reads out loud and lights up each word. Speech is recognized on this device only. Sprout never records, saves or sends it. You can turn it off any time in Family settings.`
    : 'Sprout can light up words as your child reads out loud. This device’s speech service may process speech online. Sprout saves no recordings or speech text. You can turn it off any time in Family settings.',
  label: 'Turn on the microphone',
  cancel: 'Back to reading',
});
