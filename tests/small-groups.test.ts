import test from 'node:test';
import assert from 'node:assert/strict';
import { addCarry, carryStatus, type CarryNote, type CarryResult } from '../src/carry-over.ts';
import { smallGroups, type GroupReader } from '../src/small-groups.ts';
import { localDateKey } from '../src/reading-engine.ts';
import { lessons } from '../src/word-path.ts';
import type { PracticeResult } from '../src/types.ts';

const now = new Date(2026, 11, 23, 12);
const day = (ago: number, hour = 10) => new Date(2026, 11, 23 - ago, hour);
const key = (ago: number) => localDateKey(day(ago));
const reader = (id: string, carry?: CarryNote[]): GroupReader => ({ id, name: id.toUpperCase(), level: 'Starting', carry });
const lesson = (readerId: string, unit: string, form: 0 | 1, right: boolean, ago: number, hour = 10): PracticeResult => ({
  id: [readerId, unit, form, ago, hour].join('-'), readerId, activity: 'path', total: 2, correct: right ? 2 : 1,
  attempts: [{ key: `${unit}.${form}.spell`, right }, { key: `${unit}.${form}.meaning`, right: true }],
  completedAt: day(ago, hour).toISOString(),
});
const ready = (id: string, unit = 'sh') => [lesson(id, unit, 0, true, 3), lesson(id, unit, 1, true, 1)];
/** The paper check always saves reading first, then spelling. */
const paper = (read?: CarryResult, spell?: CarryResult, ago = 0, notes?: CarryNote[]) => {
  let all = notes;
  if (read) all = addCarry(all, { unit: 'sh', task: 'read', word: 'dish', result: read }, day(ago));
  if (spell) all = addCarry(all, { unit: 'sh', task: 'spell', word: 'wish', result: spell }, day(ago));
  return all!;
};
const run = (readers: GroupReader[], practices: PracticeResult[] = [], limit?: number) => smallGroups(readers, practices, limit, 5, now);
const names = (out: ReturnType<typeof smallGroups>) => out.groups.map(g => [g.need, g.unit, g.readers.map(r => r.id).join('')]);

test('no readers, one reader and all-new readers never produce a group', () => {
  assert.deepEqual(run([]), { groups: [], noGroup: [], noEvidence: [] });
  assert.deepEqual(run([reader('a')]).noEvidence, [{ id: 'a', name: 'A' }]);
  const eight = [...'abcdefgh'].map(id => reader(id));
  const out = run(eight);
  assert.deepEqual([out.groups, out.noGroup], [[], []]);
  assert.equal(out.noEvidence.length, 8);
});

test('games, stories and unfinished lessons are not evidence, and their readers are never grouped', () => {
  const game: PracticeResult = { id: 'g', readerId: 'a', activity: 'sight', total: 5, correct: 0, completedAt: day(1).toISOString() };
  const odd = (attempts: PracticeResult['attempts']) => ({ ...lesson('a', 'sh', 0, false, 1), attempts });
  const out = run([reader('a'), reader('b')], [game, lesson('b', 'sh', 0, false, 1),
    odd([{ key: 'sh.2.spell', right: false }, { key: 'sh.2.meaning', right: true }]),
    odd([{ key: 'zz.0.spell', right: false }, { key: 'zz.0.meaning', right: true }]),
    odd([{ key: 'sh.0.spell', right: false }, { key: 'ch.0.meaning', right: true }]),
    { ...lesson('a', 'sh', 0, false, 0), completedAt: new Date(2027, 0, 9).toISOString() }]);
  assert.deepEqual(out.noEvidence, [{ id: 'a', name: 'A' }]);
  assert.deepEqual(names(out), [['teach', 'sh', 'b']]);
});

test('results dated in the future by a wrong device clock are ignored until that day', () => {
  const ahead = { ...lesson('a', 'sh', 0, false, 0), id: 'ahead', completedAt: new Date(2026, 11, 30, 10).toISOString() };
  const note: CarryNote = { unit: 'ch', task: 'read', word: 'rich', result: 'not-yet', date: '2026-12-30' };
  const saved = [lesson('a', 'sh', 1, true, 1), ahead];
  const out = run([reader('a', [note])], saved);
  assert.deepEqual([out.groups, out.noGroup.map(r => [r.why, r.date])], [[], [['Spelled the word on the first try', key(1)]]]);
  assert.deepEqual(names(smallGroups([reader('a', [note])], saved, 3, 5, new Date(2026, 11, 31, 12))), [['teach', 'sh', 'a'], ['teach', 'ch', 'a']]);
});

test('every line carries the word, the source and the local date behind it', () => {
  const out = run([reader('a'), reader('b')], [lesson('a', 'sh', 1, false, 2), ...ready('b')]);
  assert.deepEqual(out.groups[0].readers, [{ id: 'a', name: 'A', unit: 'sh', source: 'lesson', words: ['fish'], date: key(2),
    why: 'Needed help to spell the word last time' }]);
  assert.deepEqual(out.groups[1].readers, [{ id: 'b', name: 'B', unit: 'sh', source: 'lesson', words: ['ship', 'fish'], date: key(1),
    why: 'Correct on two days with both word sets' }]);
});

test('large groups split evenly and nobody is dropped', () => {
  for (const [count, sizes] of [[5, [5]], [6, [3, 3]], [7, [4, 3]], [8, [4, 4]]] as const) {
    const ids = [...'abcdefgh'].slice(0, count);
    const out = run(ids.map(id => reader(id)), ids.map(id => lesson(id, 'sh', 0, false, 1)));
    assert.deepEqual(out.groups.map(g => g.readers.length), sizes, count + ' readers');
    assert.deepEqual(out.groups.flatMap(g => g.readers.map(r => r.id)), ids);
    assert.deepEqual(out.groups.map(g => [g.part, g.parts]), sizes.map((_, i) => [i + 1, sizes.length]));
  }
});

test('order is the need, then group size, then lesson order, whatever order the results were saved in', () => {
  const readers = [...'abcd'].map(id => reader(id));
  const saved = [lesson('a', 'ch', 0, false, 1), lesson('b', 'ch', 0, false, 1), lesson('c', 'sl', 0, false, 1), lesson('d', 'a', 0, false, 1), ...ready('a', 'i'), ...ready('b', 'i'), ...ready('c', 'i')];
  const expected = [['teach', 'ch', 'ab'], ['teach', 'a', 'd'], ['teach', 'sl', 'c'], ['check', 'i', 'abc']];
  assert.deepEqual(names(run(readers, saved, Infinity)), expected);
  assert.deepEqual(names(run(readers, [...saved].reverse(), Infinity)), expected);
  // The default is the first three of the same list. Names keep the order of the reader list.
  assert.deepEqual(names(run(readers, saved)), expected.slice(0, 3));
});

test('a paper reading marked not yet counts even though spelling is saved after it', () => {
  const only = (carry: CarryNote[]) => run([reader('a', carry)]).groups.map(g => [g.need, g.readers[0].why, g.readers[0].words.join()]);
  assert.deepEqual(only(paper('not-yet', 'alone')), [['teach', 'Not yet reading a new word on paper', 'dish']]);
  assert.deepEqual(only(paper('alone', 'not-yet')), [['teach', 'Not yet spelling a new word on paper', 'wish']]);
  assert.deepEqual(only(paper('not-yet', 'not-yet')), [['teach', 'Not yet reading or spelling new words on paper', 'dish,wish']]);
  // A later check replaces it.
  assert.deepEqual(only(paper('alone', 'alone', 0, paper('not-yet', 'not-yet', 5))), []);
});

test('help on paper stays on record as help. It does not become independent work or a group', () => {
  const out = run([reader('a', paper('help', 'alone')), reader('b', paper('help', 'help')), reader('c', paper('alone', 'alone')), reader('d', paper('alone'))],
    'abcd'.split('').flatMap(id => id === 'd' ? [] : ready(id)));
  assert.deepEqual(out.groups, []);
  assert.deepEqual(out.noGroup.map(r => r.why), ['Read a new word with help on paper', 'Read and spelled new words with help on paper',
    'Read and spelled new words alone on paper', 'Read a new word alone on paper']);
});

test('independent work on paper replaces an earlier screen miss, and a newer miss counts again', () => {
  const alone = paper('alone', 'alone', 2);
  assert.deepEqual(names(run([reader('a', alone)], [lesson('a', 'sh', 0, false, 5)])), []);
  assert.deepEqual(names(run([reader('a', alone)], [lesson('a', 'sh', 0, false, 2)])), []);
  assert.deepEqual(names(run([reader('a', alone)], [lesson('a', 'sh', 0, false, 1)])), [['teach', 'sh', 'a']]);
  // Reading alone is not enough on its own.
  assert.deepEqual(names(run([reader('a', paper('alone'))], [lesson('a', 'sh', 0, false, 5)])), [['teach', 'sh', 'a']]);
});

test('a half-finished paper check stays ready, and a four-week-old check returns with the older date', () => {
  assert.deepEqual(names(run([reader('a', paper('alone'))], ready('a'))), [['check', 'sh', 'a']]);
  const month = paper('alone', undefined, 1, paper(undefined, 'alone', 28));
  const [group] = run([reader('a', month)], ready('a')).groups;
  assert.deepEqual([group.need, group.readers[0].why, group.readers[0].source, group.readers[0].date, group.readers[0].words],
    ['check', 'Last paper check was four or more weeks ago', 'paper', key(28), ['wish']]);
  assert.deepEqual(run([reader('a', paper('alone', 'alone', 27))], ready('a')).groups, []);
});

test('groups change with the evidence and nothing is written back', () => {
  const freeze = <T,>(value: T): T => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
  const readers = freeze([reader('a', paper('alone', 'not-yet', 4)), reader('b')]);
  const first = freeze([lesson('b', 'sh', 0, false, 3)]);
  assert.deepEqual(names(run(readers, first)), [['teach', 'sh', 'ab']]);
  const later = [...first, lesson('b', 'sh', 1, true, 1)];
  assert.deepEqual(names(run([reader('a', paper('alone', 'alone', 0, readers[0].carry)), readers[1]], later)), []);
  // Same-day practice counts as the newest result, as the reason says.
  assert.deepEqual(names(run([readers[1]], [lesson('b', 'sh', 0, false, 1, 9), lesson('b', 'sh', 1, true, 1, 15)])), []);
  assert.deepEqual(names(run([], later)), []);
});

test('any mix of results places each reader exactly once: in groups, not in a group, or no evidence yet', () => {
  let seed = 42;
  const pick = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const results: CarryResult[] = ['alone', 'help', 'not-yet'];
  for (let trial = 0; trial < 400; trial++) {
    const ids = [...'abcdefgh'].slice(0, 1 + pick(8));
    const readers = ids.map(id => {
      let notes: CarryNote[] | undefined;
      for (let i = pick(5); i > 0; i--) notes = addCarry(notes, { unit: lessons[pick(4)].id, task: pick(2) ? 'read' : 'spell', word: 'zap', result: results[pick(3)] }, day(i * pick(14)));
      return reader(id, notes);
    });
    const practices = ids.flatMap(id => Array.from({ length: pick(7) }, () => lesson(id, lessons[pick(4)].id, pick(2) as 0 | 1, !!pick(2), pick(20), 8 + pick(9))));
    const out = run(readers, practices, Infinity);
    const grouped = new Set(out.groups.flatMap(g => g.readers.map(r => r.id)));
    const alone = out.noGroup.map(r => r.id), none = out.noEvidence.map(r => r.id);
    assert.deepEqual([...grouped, ...alone, ...none].sort(), ids);
    assert.ok(out.groups.every(g => g.readers.length > 0 && g.readers.length <= 5));
    assert.equal(new Set(out.groups.map(g => g.need + g.unit + g.part)).size, out.groups.length);
    for (const row of [...out.groups.flatMap(g => g.readers), ...out.noGroup]) assert.ok(row.why && row.words.length && /^\d{4}-\d\d-\d\d$/.test(row.date) && row.date <= key(0));
    for (const id of none) assert.ok(carryStatus(practices.filter(p => p.readerId === id), readers.find(r => r.id === id)!.carry, 'Starting', now).every(r => r.status === 'new'));
    assert.deepEqual(run(readers, practices), { ...out, groups: out.groups.slice(0, 3) });
  }
});
