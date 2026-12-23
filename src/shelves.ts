/** The library shelves. A story is read once its questions are finished, and a new reading never makes it unread. */
export type Shelf = 'All' | 'Read' | 'Unread' | 'Favorites';
export const shelves: Shelf[] = ['All', 'Read', 'Unread', 'Favorites'];

/** Pass one reader's finished stories, newest first, as they are saved. */
export function shelfStories<T extends { id: string }>(stories: readonly T[], shelf: Shelf,
  finished: readonly { storyId: string }[], favorites: ReadonlySet<string>): T[] {
  if (shelf === 'All') return [...stories];
  if (shelf === 'Favorites') return stories.filter(story => favorites.has(story.id));
  const order = new Map<string, number>();
  for (const { storyId } of finished) if (!order.has(storyId)) order.set(storyId, order.size);
  if (shelf === 'Unread') return stories.filter(story => !order.has(story.id));
  return stories.filter(story => order.has(story.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
}

export const emptyShelf: Record<Shelf, { title: string; text: string }> = {
  All: { title: 'No stories match.', text: 'Try a different search or clear a filter.' },
  Read: { title: 'Your first finished story goes here.', text: 'Finish a story and its questions, and it will wait here to be read again.' },
  Unread: { title: 'You have read them all.', text: 'Pick a favorite to read again, or ask a grown-up to add a family story.' },
  Favorites: { title: 'No stories on this shelf yet.', text: 'Save a story with the heart to keep it here.' },
};
