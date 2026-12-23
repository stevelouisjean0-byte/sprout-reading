import type { Reader } from './types';

/**
 * Reading out loud is on from a reader's first story, and no PIN is asked. A grown-up can turn it off for one
 * reader in Family settings. The phone or tablet still asks its own question about the microphone once.
 */
export const readsAloud = (reader: Pick<Reader, 'readWithMe'>): boolean => reader.readWithMe !== false;

/**
 * A few older devices can only recognize speech by sending it to the internet. That is the one case that waits
 * for a grown-up, because a child's voice would leave the device.
 */
export const onlineIntro = {
  title: 'Want to read aloud?',
  text: 'You can keep reading without a microphone. To let Sprout listen while you read, hand this device to a grown-up.',
  stay: 'Keep reading',
};
export const onlineApproval = {
  title: 'Turn on the microphone for reading?',
  description: 'Sprout can light up words as your child reads out loud. This device’s speech service may process speech online. Sprout saves no recordings or speech text. You can turn it off any time in Family settings.',
  label: 'Turn on the microphone',
  cancel: 'Back to reading',
};
