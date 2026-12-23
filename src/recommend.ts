import type { Level, Story } from './types';

export type Recommendation<T> = { story: T; reason: string; again: boolean };
type Book = Pick<Story, 'id' | 'level'>;

/**
 * The next book for one reader: something they have not finished in the group a grown-up
 * chose. Scores never decide it. The reason states only what the saved records show. `whole` is false
 * when some stories in the library wait for the family plan.
 */
export function recommendBook<T extends Book>(stories: readonly T[], level: Level, finished: readonly { storyId: string; completedAt: string }[],
  favorites: ReadonlySet<string> = new Set(), skip?: string, whole = true): Recommendation<T> | undefined {
  const group = stories.filter(story => story.level === level);
  const last = new Map<string, number>();
  for (const { storyId, completedAt } of finished) last.set(storyId, Math.max(last.get(storyId) ?? 0, Date.parse(completedAt) || 0));
  const waiting = group.filter(story => !last.has(story.id) && story.id !== skip);
  const saved = waiting.find(story => favorites.has(story.id));
  if (saved) return { story: saved, again: false, reason: 'You saved it with a heart, and you have not finished it yet.' };
  if (waiting.length) return { story: waiting[0], again: false, reason: `It is in your ${level} group, and you have not finished it yet.` };
  // Every other story in the group is finished. Offer the one that has waited longest.
  const [oldest] = group.filter(story => last.has(story.id) && story.id !== skip).sort((a, b) => last.get(a.id)! - last.get(b.id)!);
  if (!oldest) return undefined;
  const all = group.every(story => last.has(story.id));
  return { story: oldest, again: true, reason: (all ? `You have finished every ${whole ? '' : 'open '}${level} story.` : 'You have finished the others in your group.') + ' This one has waited the longest to be read again.' };
}
