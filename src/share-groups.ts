import { Share } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { printStyles } from './group-plan.ts';

export const copyLabel = 'Copy or share';
export const copied = '';
export const copyHelp = 'The groups could not be shared. Try again, or choose Print.';
export const printHelp = 'Nothing was printed. Try again, or choose Copy or share.';

/** The browser keeps a print page ready. A phone or tablet builds one when Print is pressed. */
export function preparePrint(_html: string | null) {}

/** The share sheet offers Copy. Closing it is a choice, not an error. */
export async function copyGroups(text: string) {
  await Share.share({ title: 'Groups for today', message: text });
}

/** iOS also reports a closed print window here. Older app builds do not include printing. */
export async function printGroups(html: string) {
  if (!requireOptionalNativeModule('ExpoPrint')) throw new Error('Printing needs a newer app build');
  const { printAsync } = await import('expo-print');
  await printAsync({ html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Groups for today</title><style>@page{margin:15mm}${
    printStyles('body')}</style></head><body>${html}</body></html>` });
}
