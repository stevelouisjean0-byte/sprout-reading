import type { PracticeResult, Reader } from './types.ts';
import { carryStatus, type CarryNote } from './carry-over.ts';
import { lessons } from './word-path.ts';

export type GroupReader = Pick<Reader, 'id' | 'name' | 'level'> & { carry?: CarryNote[] };
export type SmallGroup = { unit: string; title: string; need: 'teach' | 'check'; readers: { id: string; name: string; why: string }[] };

/**
 * Suggest up to `limit` small groups. Every suggestion states the evidence behind it.
 * "teach": the newest first check needed support. "check": screen success is waiting for a paper check.
 * A reader with no evidence is listed separately. Missing data is never reported as a weakness.
 */
export function smallGroups(readers: GroupReader[], practices: PracticeResult[], limit = 3, size = 5, now = new Date()) {
  const buckets = new Map<string, SmallGroup>();
  const noEvidence: { id: string; name: string }[] = [];
  for (const reader of readers) {
    const mine = practices.filter(p => p.readerId === reader.id);
    const rows = carryStatus(mine, reader.carry, reader.level, now);
    if (rows.every(r => r.status === 'new')) { noEvidence.push({ id: reader.id, name: reader.name }); continue; }
    const recent = mine.filter(p => p.activity === 'path' && p.attempts?.length === 2 && Date.parse(p.completedAt) <= now.getTime())
      .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
    const placed = new Set<string>();
    const put = (unit: string, need: SmallGroup['need'], why: string) => {
      if (placed.has(unit)) return;
      placed.add(unit);
      const key = need + ':' + unit;
      const group = buckets.get(key) ?? { unit, title: lessons.find(l => l.id === unit)!.title, need, readers: [] };
      group.readers.push({ id: reader.id, name: reader.name, why });
      buckets.set(key, group);
    };
    for (const row of rows) if (row.latest?.result === 'not-yet') put(row.unit, 'teach', 'Not yet on paper, ' + row.latest.date);
    const judged = new Set<string>();
    for (const p of recent) {
      const unit = p.attempts![0].key.split('.')[0];
      if (judged.has(unit) || !lessons.some(l => l.id === unit)) continue;
      judged.add(unit);
      if (!p.attempts![0].right) put(unit, 'teach', 'Needed help to spell the word last time');
    }
    for (const row of rows) if (row.status === 'ready' || row.status === 'revisit')
      put(row.unit, 'check', row.status === 'ready' ? 'Correct on two days. Ready for a paper check' : 'Last paper check was four or more weeks ago');
  }
  const order = (g: SmallGroup) => lessons.findIndex(l => l.id === g.unit);
  const groups = [...buckets.values()]
    .map(g => ({ ...g, readers: g.readers.slice(0, size) }))
    .sort((a, b) => Number(b.need === 'teach') - Number(a.need === 'teach') || b.readers.length - a.readers.length || order(a) - order(b))
    .slice(0, limit);
  return { groups, noEvidence };
}
