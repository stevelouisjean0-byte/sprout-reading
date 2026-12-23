import type { PracticeResult, Reader } from './types.ts';
import { localDateKey } from './reading-engine.ts';
import { smallGroups, type Fact, type SmallGroup } from './small-groups.ts';
import { lessons, spelling } from './word-path.ts';

/**
 * The same build switch as the paper check. While it is off, this page leaves out
 * paper-check results, words and directions. They still need review before a release.
 */
export const paperChecks = process.env.EXPO_PUBLIC_PAPER_CHECK_PREVIEW === '1';

const SHOWN = 3;
const WORKSHEETS = 15;

export type GroupLine = { id: string; name: string; why: string; detail: string; note?: string };
export type GroupCard = { key: string; unit: string; title: string; heading: string; need: string; readers: GroupLine[]; steps: string[]; page?: number };
export type GroupsView = {
  date: string; basis: string; limits: string; cards: GroupCard[]; more: number; waiting: string[];
  noGroup: GroupLine[]; noEvidence: { id: string; name: string }[]; evidence: string;
};

const NOT_A_GRADE = 'These are practice suggestions, not grades or reading levels. You decide who works together.';

const quote = (word: string) => '“' + word + '”';
/** “Ada”, “Ada and Bo”, “Ada, Bo and Cy” */
export const listNames = (names: string[]) =>
  names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);

function dayLabel(key: string, now: Date) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12).toLocaleDateString(undefined,
    { month: 'short', day: 'numeric', ...(year === now.getFullYear() ? {} : { year: 'numeric' }) });
}

/** Two readers can share a nickname. Point to their place in the reader list instead of showing an ID. */
function nickname(readers: Reader[], index: number) {
  const same = (name: string) => name.trim().toLowerCase();
  const { name } = readers[index];
  return readers.some((r, i) => i !== index && same(r.name) === same(name)) ? `${name.trim()} (profile ${index + 1})` : name.trim();
}

/** Uses the words families already have in the lesson and on its worksheet. */
export function groupSteps(unit: string, need: SmallGroup['need'], paper = paperChecks): string[] {
  const lesson = lessons.find(l => l.id === unit)!;
  const say = (word: string) => quote(spelling(word));
  if (need === 'teach') return [
    `Tap and blend ${say(lesson.model)}.`,
    `Build ${say(lesson.guide)} with letters.`,
    `Each child writes ${say(lesson.extra)}.`,
  ];
  // Paper-check words are chosen for one reader at a time, so a group card cannot name them.
  if (paper) return [
    'Meet with one reader at a time.',
    'Choose the reader in Family settings. Start the paper check for this pattern.',
    'Ask for one new word to read and another to spell. Record what you see.',
  ];
  return [
    `Cover the screen. Say ${say(lesson.extra)} without spelling it.`,
    'Each child taps the sounds and writes the word alone.',
    'Read it back together. Save each reader’s worksheet note in Family settings.',
  ];
}

export function groupsForToday(readers: Reader[], practices: PracticeResult[],
  { all = false, paper = paperChecks, now = new Date() }: { all?: boolean; paper?: boolean; now?: Date } = {}): GroupsView {
  const { groups, noGroup, noEvidence } = smallGroups(readers.map((reader, index) => ({
    id: reader.id, level: reader.level, name: nickname(readers, index), ...(paper ? { carry: reader.carry } : {}),
  })), practices, Infinity, 5, now);

  const line = (fact: Fact & { id: string; name: string }, title?: string): GroupLine => {
    // The earlier worksheet note is context for the grown-up. It never decides a group.
    const saved = paper ? undefined : readers.find(r => r.id === fact.id)?.paper?.find(n => n.unit === fact.unit);
    return {
      id: fact.id, name: fact.name, why: fact.why,
      detail: [title, fact.source === 'paper' ? 'Paper check' : 'Word lesson', fact.words.map(quote).join(' and '), dayLabel(fact.date, now)]
        .filter(Boolean).join(' · '),
      ...(saved ? { note: `Worksheet note, ${dayLabel(saved.date, now)}: ${saved.independent ? 'wrote it independently' : 'needed help'}` } : {}),
    };
  };
  const shown = all ? groups : groups.slice(0, SHOWN);
  const visible = new Set(shown.flatMap(g => g.readers.map(r => r.id)));
  const waiting = new Map(groups.flatMap(g => g.readers).filter(r => !visible.has(r.id)).map(r => [r.id, r.name]));
  return {
    date: now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    basis: paper ? 'Made fresh from finished word lessons and paper checks on this device. Groups are never saved.'
      : 'Made fresh from finished word lessons on this device. Groups are never saved.',
    limits: (paper ? '' : 'Paper results do not change these groups yet, so weigh any worksheet note yourself. ')
      + 'Stories, games and listening practice are not used. ' + NOT_A_GRADE,
    cards: shown.map(group => {
      const index = lessons.findIndex(l => l.id === group.unit);
      const need = group.need === 'teach' ? 'Teach together' : 'Check on paper';
      const label = group.parts > 1 ? `${need} · Group ${group.part} of ${group.parts}` : need;
      return {
        key: [group.need, group.unit, group.part].join(':'), unit: group.unit, title: group.title, need: label,
        heading: `${group.title}. ${label.replace(' · ', '. ')}.`,
        readers: group.readers.map(reader => line(reader)), steps: groupSteps(group.unit, group.need, paper),
        // The home pack has one page for each of the first 15 lessons.
        ...(index < WORKSHEETS ? { page: index + 1 } : {}),
      };
    }),
    more: groups.length - shown.length, waiting: [...waiting.values()],
    noGroup: noGroup.map(reader => line(reader, lessons.find(l => l.id === reader.unit)!.title)), noEvidence,
    evidence: noEvidence.length
      ? `No finished word lessons${paper ? ' or paper checks' : ''} yet. This is missing information, not a weakness.`
      : `Every reader has a finished word lesson${paper ? ' or a paper check on record' : ''}.`,
  };
}

/** Readers whose only suggestion is on a card that is not showing. */
export const stillToSee = (view: GroupsView) => view.waiting.length ? `Still to see: ${listNames(view.waiting)}.` : '';
export const moreGroups = (view: GroupsView) => view.more === 0 ? ''
  : [`${view.more} more ${view.more === 1 ? 'group is' : 'groups are'} in the app.`, stillToSee(view)].filter(Boolean).join(' ');

/** Plain text for a message or document. Nicknames and saved facts only. */
export function groupsText(view: GroupsView): string {
  const person = (r: GroupLine) => `• ${r.name}: ${r.why} (${r.detail})${r.note ? '. ' + r.note : ''}`;
  return [
    'Groups for today', view.date, 'For grown-ups',
    ...view.cards.flatMap(card => ['', card.heading, ...card.readers.map(person), ...card.steps.map((step, i) => `${i + 1}. ${step}`)]),
    ...(view.more ? ['', moreGroups(view)] : []),
    ...(view.noGroup.length ? ['', 'Not in a group today', ...view.noGroup.map(person)] : []),
    '', 'No evidence yet', ...view.noEvidence.map(r => '• ' + r.name), view.evidence,
    '', view.limits,
  ].join('\n');
}

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const safe = (value: string) => value.replace(/[&<>"']/g, c => entities[c]);

/** One page of markup for the browser's print command and the mobile print dialog. Nicknames are typed by families, so escape everything. */
export function groupsHtml(view: GroupsView): string {
  const people = (rows: GroupLine[]) => `<ul>${rows.map(r => `<li><b>${safe(r.name)}:</b> ${safe(r.why)}<br><small>${safe(r.detail)}${
    r.note ? '<br>' + safe(r.note) : ''}</small></li>`).join('')}</ul>`;
  return [
    `<header><p>Sprout Reading · For grown-ups</p><h1>Groups for today</h1><p>${safe(view.date)}</p></header>`,
    ...view.cards.map(card => `<section><h2>${safe(card.heading)}</h2>${people(card.readers)}<ol>${
      card.steps.map(step => `<li>${safe(step)}</li>`).join('')}</ol></section>`),
    view.more ? `<p>${safe(moreGroups(view))}</p>` : '',
    view.noGroup.length ? `<section><h2>Not in a group today</h2>${people(view.noGroup)}</section>` : '',
    `<section><h2>No evidence yet</h2>${view.noEvidence.length
      ? `<ul>${view.noEvidence.map(r => `<li><b>${safe(r.name)}</b></li>`).join('')}</ul>` : ''}<p>${safe(view.evidence)}</p></section>`,
    `<footer><p>${safe(view.limits)}</p></footer>`,
  ].join('');
}

/** Black on white, readable at arm's length, and a card never splits across two pages. */
export const printStyles = (root: string) => `
${root}{font:12pt/1.45 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#000;background:#fff}
${root} *{margin:0;padding:0;color:#000}
${root} header{margin-bottom:14pt}
${root} h1{font-size:22pt;line-height:1.2}
${root} h2{font-size:15pt;line-height:1.3;margin-bottom:6pt;break-after:avoid}
${root} section{border:1pt solid #777;border-radius:8pt;padding:9pt 13pt;margin-bottom:10pt;break-inside:avoid;page-break-inside:avoid}
${root} ul,${root} ol{padding-left:17pt}
${root} ol{margin-top:7pt;padding-top:7pt;border-top:1pt solid #bbb}
${root} li{margin-bottom:4pt;overflow-wrap:anywhere}
${root} small{font-size:10.5pt}
${root}>p{margin-bottom:11pt}
${root} footer{margin-top:12pt;font-size:10.5pt}
${root} table{width:100%;border-collapse:collapse;margin-bottom:8pt}
${root} th,${root} td{text-align:left;vertical-align:top;padding:4pt 8pt 4pt 0;border-bottom:1pt solid #bbb;overflow-wrap:anywhere}
${root} tr{break-inside:avoid}`;
