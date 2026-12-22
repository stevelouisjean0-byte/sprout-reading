import { paperLink } from './daily-reading';

export async function printLesson(unit: string) {
  const page = paperLink(unit);
  if (!page) return false;
  window.open(page, '_blank', 'noopener,noreferrer');
  return true;
}
