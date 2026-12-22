import type { AppData, PracticeResult, Session } from './types.ts';

/**
 * Finished stories and practice rounds never change, so two devices merge by keeping
 * every record once. Readers are matched by id. Give each reader a permanent unique id
 * BEFORE the first upload: every new install starts with the same id, "reader-1".
 */
export function withUniqueReaders(data: AppData, newId: () => string): AppData {
  const map = new Map(data.readers.map(r => [r.id, /^[0-9a-f-]{36}$/.test(r.id) ? r.id : newId()]));
  const to = (id: string) => map.get(id)!;
  return {
    ...data,
    activeReaderId: to(data.activeReaderId),
    readers: data.readers.map(r => ({ ...r, id: to(r.id) })),
    sessions: data.sessions.map(x => ({ ...x, readerId: to(x.readerId) })),
    words: data.words.map(x => ({ ...x, readerId: to(x.readerId) })),
    bookmarks: data.bookmarks.map(x => ({ ...x, readerId: to(x.readerId) })),
    practices: (data.practices ?? []).map(x => ({ ...x, readerId: to(x.readerId) })),
    favorites: (data.favorites ?? []).map(x => ({ ...x, readerId: to(x.readerId) })),
  };
}

export function mergeRecords<T extends Session | PracticeResult>(local: T[], cloud: T[], max = 5000): T[] {
  const all = new Map<string, T>();
  for (const row of [...cloud, ...local]) if (!all.has(row.id)) all.set(row.id, row);
  return [...all.values()].sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)).slice(0, max);
}
