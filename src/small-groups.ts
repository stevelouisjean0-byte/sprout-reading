import type { PracticeResult, Reader } from './types.ts';
import { carryStatus, type CarryNote, type CarryStatus } from './carry-over.ts';
import { localDateKey } from './reading-engine.ts';
import { lessons, spelling } from './word-path.ts';

export type GroupReader = Pick<Reader, 'id' | 'name' | 'level'> & { carry?: CarryNote[] };
/** The saved record behind a line, so a grown-up can see where it came from. */
export type Fact = { unit: string; why: string; source: 'lesson' | 'paper'; words: string[]; date: string };
export type FactFor = { id: string; name: string } & Fact;
export type SmallGroup = { unit: string; title: string; need: 'teach' | 'check'; readers: FactFor[]; part: number; parts: number };

type Round = { unit: string; word: string; right: boolean; date: string };

/** Newest first. Accepts the same finished word lessons as pathPlan and ignores everything else. */
function finishedRounds(practices: PracticeResult[], now: Date): Round[] {
  return practices
    .filter(p => p.activity === 'path' && p.attempts?.length === 2 && Date.parse(p.completedAt) <= now.getTime())
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))
    .flatMap(p => {
      const [first, second] = p.attempts!;
      const [unit, form, part] = first.key.split('.');
      const lesson = lessons.find(l => l.id === unit);
      const start = unit + '.' + form + '.';
      if (!lesson || (form !== '0' && form !== '1') || part !== 'spell'
        || (second.key !== start + 'meaning' && second.key !== start + 'heard')) return [];
      return [{ unit, word: spelling(lesson.forms[form === '0' ? 0 : 1].target), right: first.right,
        date: localDateKey(new Date(p.completedAt)) }];
    });
}

const paperFact = (why: string, notes: CarryNote[]): Fact => ({
  unit: notes[0].unit, why, source: 'paper', words: [...new Set(notes.map(n => n.word))],
  date: notes.map(n => n.date).sort().at(-1)!,
});
const lessonFact = (why: string, round: Round, words = [round.word]): Fact =>
  ({ unit: round.unit, why, source: 'lesson', words, date: round.date });
const NEEDED_HELP = 'Needed help to spell the word last time';

/** The newest reading note and the newest spelling note. A paper check saves one of each. */
const pairOf = (notes: CarryNote[]) => (['read', 'spell'] as const)
  .flatMap(task => notes.find(n => n.task === task) ?? []);

function suggest(status: CarryStatus, round: Round | undefined, notes: CarryNote[]): [SmallGroup['need'], Fact] | undefined {
  const pair = pairOf(notes);
  const notYet = pair.filter(n => n.result === 'not-yet');
  if (notYet.length) return ['teach', paperFact(notYet.length === 2 ? 'Not yet reading or spelling new words on paper'
    : notYet[0].task === 'read' ? 'Not yet reading a new word on paper' : 'Not yet spelling a new word on paper', notYet)];
  // Reading and spelling alone on paper replaces a spelling miss from that day or earlier.
  const shown = status === 'carries-over' || status === 'revisit';
  if (round && !round.right && !(shown && round.date <= pair.find(n => n.task === 'spell')!.date))
    return ['teach', lessonFact(NEEDED_HELP, round)];
  if (status === 'ready' && round) return ['check', lessonFact('Correct on two days with both word sets', round,
    lessons.find(l => l.id === round.unit)!.forms.map(f => spelling(f.target)))];
  if (status === 'revisit') {
    // The older of the two observations is the one that is due.
    const older = [...pair].sort((a, b) => a.date.localeCompare(b.date))[0];
    return ['check', paperFact('Last paper check was four or more weeks ago', [older])];
  }
}

/** For a reader with practice but no suggestion, state the newest thing on record. */
function newestFact(rounds: Round[], notes: CarryNote[]): Fact {
  const [round] = rounds, [note] = notes;
  if (round && (!note || note.date < round.date))
    return lessonFact(round.right ? 'Spelled the word on the first try' : NEEDED_HELP, round);
  const pair = pairOf(notes.filter(n => n.unit === note.unit));
  const helped = pair.filter(n => n.result === 'help');
  const [use, how] = helped.length ? [helped, 'with help'] : [pair, 'alone'];
  return paperFact(use.length === 2 ? `Read and spelled new words ${how} on paper`
    : `${use[0].task === 'read' ? 'Read' : 'Spelled'} a new word ${how} on paper`, use);
}

/** Split a large group evenly. Nobody is dropped, and nobody is left over on their own. */
function split<T>(items: T[], size: number): T[][] {
  const parts = Math.ceil(items.length / size);
  const cut = (i: number) => Math.round(i * items.length / parts);
  return Array.from({ length: parts }, (_, i) => items.slice(cut(i), cut(i + 1)));
}

/**
 * Suggest up to `limit` small groups. Every suggestion states the evidence behind it.
 * "teach": the newest word lesson needed spelling support, or paper reading or spelling is not there yet.
 * "check": screen success is waiting for a paper check, or the last one is four or more weeks old.
 * Readers with practice but no suggestion are in `noGroup`. Readers with no evidence are in `noEvidence`.
 * Missing data is never reported as a weakness. Nothing here is saved.
 */
export function smallGroups(readers: GroupReader[], practices: PracticeResult[], limit = 3, size = 5, now = new Date()) {
  const today = localDateKey(now);
  const buckets = new Map<string, Omit<SmallGroup, 'part' | 'parts'>>();
  const noGroup: FactFor[] = [];
  const noEvidence: { id: string; name: string }[] = [];
  for (const { id, name, level, carry } of readers) {
    const mine = practices.filter(p => p.readerId === id);
    const rows = carryStatus(mine, carry, level, now);
    if (rows.every(r => r.status === 'new')) { noEvidence.push({ id, name }); continue; }
    const rounds = finishedRounds(mine, now);
    // addCarry puts the newest note first, so a stable sort keeps the order within a day.
    const notes = (carry ?? []).filter(n => n.date <= today).sort((a, b) => b.date.localeCompare(a.date));
    let placed = false;
    for (const { unit, title, status } of rows) {
      const found = suggest(status, rounds.find(r => r.unit === unit), notes.filter(n => n.unit === unit));
      if (!found) continue;
      placed = true;
      const [need, fact] = found;
      const group = buckets.get(need + ':' + unit) ?? { unit, title, need, readers: [] };
      group.readers.push({ id, name, ...fact });
      buckets.set(need + ':' + unit, group);
    }
    if (!placed) noGroup.push({ id, name, ...newestFact(rounds, notes) });
  }
  const order = (unit: string) => lessons.findIndex(l => l.id === unit);
  const groups: SmallGroup[] = [...buckets.values()]
    .sort((a, b) => Number(b.need === 'teach') - Number(a.need === 'teach') || b.readers.length - a.readers.length || order(a.unit) - order(b.unit))
    .flatMap(group => split(group.readers, size).map((part, i, all) => ({ ...group, readers: part, part: i + 1, parts: all.length })))
    .slice(0, limit);
  return { groups, noGroup, noEvidence };
}
