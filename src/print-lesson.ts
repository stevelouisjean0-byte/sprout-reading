import { Asset } from 'expo-asset';
import { requireOptionalNativeModule } from 'expo';
import { paperPage } from './daily-reading';

// One local page per lesson. Opening a native print dialog with the entire
// family pack could accidentally select all 18 pages.
const pages = [
  require('../assets/paper/lesson-1.pdf'),
  require('../assets/paper/lesson-2.pdf'),
  require('../assets/paper/lesson-3.pdf'),
  require('../assets/paper/lesson-4.pdf'),
  require('../assets/paper/lesson-5.pdf'),
  require('../assets/paper/lesson-6.pdf'),
  require('../assets/paper/lesson-7.pdf'),
  require('../assets/paper/lesson-8.pdf'),
  require('../assets/paper/lesson-9.pdf'),
  require('../assets/paper/lesson-10.pdf'),
  require('../assets/paper/lesson-11.pdf'),
  require('../assets/paper/lesson-12.pdf'),
  require('../assets/paper/lesson-13.pdf'),
  require('../assets/paper/lesson-14.pdf'),
  require('../assets/paper/lesson-15.pdf'),
];

export async function printLesson(unit: string) {
  const number = paperPage(unit);
  if (!number || !requireOptionalNativeModule('ExpoPrint')) return false;
  const page = pages[number - 1];
  const file = await Asset.fromModule(page).downloadAsync();
  if (!file.localUri) return false;
  const { printAsync } = await import('expo-print');
  await printAsync({ uri: file.localUri });
  return true;
}
