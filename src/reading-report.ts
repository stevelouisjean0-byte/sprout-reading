import { localDateKey } from './reading-engine.ts';
import { profileLine } from './reader-profile.ts';
import { formatMinutes, readingTime } from './reading-flow.ts';
import type { PracticeResult, Reader, Session, Story } from './types';
import { lessons, spelling } from './word-path.ts';

/**
 * The grown-up summary for any span of days. It counts finished work that is already saved:
 * minutes in finished stories, stories, first answers, sight words and worksheet notes.
 * One line says which stories a reader read out loud with the microphone on. Nothing else comes from listening.
 */
export const ranges = ['Today', 'Yesterday', 'This week', 'Last week', 'This month', 'Last month', 'Custom'] as const;
export type RangeName = typeof ranges[number];
/** Local calendar days, both included. */
export type Days = { start: string; end: string };

// Noon keeps a day in place when clocks change.
export const noon = (key: string) => { const [year, month, day] = key.split('-').map(Number); return new Date(year, month - 1, day, 12); };
export const addDays = (key: string, count: number) => { const date = noon(key); date.setDate(date.getDate() + count); return localDateKey(date); };
/** The same day in another month, or that month's last day. */
export function addMonths(key: string, count: number): string {
  const [year, month, day] = key.split('-').map(Number);
  const last = new Date(year, month + count, 0, 12).getDate();
  return localDateKey(new Date(year, month - 1 + count, Math.min(day, last), 12));
}
export const monthStart = (key: string) => key.slice(0, 8) + '01';
export const countDays = ({ start, end }: Days) => Math.round((noon(end).getTime() - noon(start).getTime()) / 86_400_000) + 1;

/** Weeks start on Sunday. A week or month still in progress ends today. */
export function daysFor(name: RangeName, today: string, custom?: Days): Days {
  const sunday = addDays(today, -noon(today).getDay()), first = monthStart(today);
  switch (name) {
    case 'Today': return { start: today, end: today };
    case 'Yesterday': return { start: addDays(today, -1), end: addDays(today, -1) };
    case 'This week': return { start: sunday, end: today };
    case 'Last week': return { start: addDays(sunday, -7), end: addDays(sunday, -1) };
    case 'This month': return { start: first, end: today };
    case 'Last month': return { start: addMonths(first, -1), end: addDays(first, -1) };
    case 'Custom': {
      const [start, end] = [custom?.start ?? today, custom?.end ?? today].map(day => day > today ? today : day).sort();
      return { start, end };
    }
  }
}

/** The matching days one period earlier, so a week in progress is never compared with a whole one. */
export function daysBefore(name: RangeName, days: Days): Days {
  const shift = (count: number) => ({ start: addDays(days.start, count), end: addDays(days.end, count) });
  switch (name) {
    case 'Today': case 'Yesterday': return shift(-1);
    case 'This week': case 'Last week': return shift(-7);
    case 'This month': return { start: addMonths(days.start, -1), end: addMonths(days.end, -1) };
    case 'Last month': return { start: addMonths(days.start, -1), end: addDays(days.start, -1) };
    case 'Custom': return shift(-countDays(days));
  }
}

const say = (key: string, options: Intl.DateTimeFormatOptions) => noon(key).toLocaleDateString(undefined, options);
export function daysLabel({ start, end }: Days, year = true): string {
  const one = { month: 'short', day: 'numeric' } as const, full = { ...one, year: 'numeric' } as const;
  if (start === end) return say(start, { weekday: 'long', month: 'long', day: 'numeric', ...(year ? { year: 'numeric' } : {}) });
  return `${say(start, year && start.slice(0, 4) !== end.slice(0, 4) ? full : one)} – ${say(end, year ? full : one)}`;
}

export type Bar = Days & { axis: string; label: string; seconds: number; stories: number };
type Work = Pick<Session, 'id' | 'readerId' | 'storyId' | 'completedAt' | 'seconds' | 'correct' | 'total'> & { day: string; aloud: boolean };

/** One bar for each day. Longer spans use calendar weeks, then months, so bars stay wide enough to read. */
function bars(days: Days, work: Work[]): { unit: 'day' | 'week' | 'month'; bars: Bar[] } {
  const count = countDays(days), unit = count <= 31 ? 'day' : count <= 182 ? 'week' : 'month';
  const list: Bar[] = [];
  for (let start = days.start; start <= days.end;) {
    const whole = unit === 'day' ? start : unit === 'week' ? addDays(start, 6 - noon(start).getDay()) : addDays(addMonths(monthStart(start), 1), -1);
    const end = whole < days.end ? whole : days.end;
    const inside = work.filter(item => item.day >= start && item.day <= end);
    list.push({
      start, end, seconds: inside.reduce((sum, item) => sum + item.seconds, 0), stories: inside.length,
      axis: unit === 'day' ? count <= 7 ? say(start, { weekday: 'short' }) : String(noon(start).getDate()) : unit === 'week' ? say(start, { month: 'short', day: 'numeric' }) : say(start, { month: 'short' }),
      label: unit === 'day' ? say(start, { weekday: 'short', month: 'short', day: 'numeric' }) : unit === 'week' ? daysLabel({ start, end }, false) : say(start, { month: 'long', year: 'numeric' }),
    });
    start = addDays(end, 1);
  }
  return { unit, bars: list };
}

const plural = (count: number, one: string, many = one + 's') => `${count} ${count === 1 ? one : many}`;
const joined = (items: readonly string[]) => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
/** "and" can be one of the words, so the list itself uses only commas. */
const someWords = (words: readonly string[], most: number) => words.slice(0, most).join(', ') + (words.length > most ? `, plus ${words.length - most} more` : '');

export type Fact = { key: 'minutes' | 'stories' | 'questions' | 'sight' | 'paper'; label: string; value: string; detail: string };
export type ReadingReport = {
  days: Days; count: number; goal: number; seconds: number; goalDays: number; unit: 'day' | 'week' | 'month'; bars: Bar[];
  facts: Fact[]; finished: (Work & { title: string })[]; sightWords: string[];
  paper: { title: string; date: string; independent: boolean }[]; empty: boolean;
};

export function readingReport(reader: Reader, sessions: readonly Session[], practices: readonly PracticeResult[], stories: readonly Pick<Story, 'id' | 'title'>[],
  days: Days, now = new Date()): ReadingReport {
  const dayOf = (time: string) => { const date = new Date(time); return date.getTime() <= now.getTime() ? localDateKey(date) : ''; };
  const within = (day: string) => day >= days.start && day <= days.end;
  const seen = new Set<string>();
  const work = sessions.filter(item => item.readerId === reader.id && !seen.has(item.id) && seen.add(item.id))
    .map(({ id, readerId, storyId, completedAt, seconds, correct, total, usedListening }) => ({ id, readerId, storyId, completedAt, seconds: Number.isFinite(seconds) && seconds > 0 ? seconds : 0, correct, total, day: dayOf(completedAt), aloud: usedListening === true }))
    .filter(item => within(item.day)).sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  const perDay = new Map<string, number>();
  for (const { day, seconds } of work) perDay.set(day, (perDay.get(day) ?? 0) + seconds);
  const seconds = work.reduce((sum, item) => sum + item.seconds, 0), count = countDays(days);
  const goalDays = [...perDay.values()].filter(value => value >= reader.goal * 60).length;
  const correct = work.reduce((sum, item) => sum + item.correct, 0), answered = work.reduce((sum, item) => sum + item.total, 0);
  // Words from finished read-aloud sets and from finished rounds of the Sight words game.
  const sightWords = [...new Set([
    ...(reader.sightSets ?? []).filter(set => within(dayOf(set.completedAt))).flatMap(set => set.words),
    ...practices.filter(item => item.readerId === reader.id && item.activity === 'sight' && within(dayOf(item.completedAt))).flatMap(item => item.attempts?.map(attempt => attempt.key.toLowerCase()) ?? []),
  ])].map(word => word === 'i' ? 'I' : word);
  const paper = (reader.paper ?? []).filter(note => within(note.date)).map(note => ({ title: lessons.find(lesson => lesson.id === note.unit)?.title ?? spelling(note.unit), date: note.date, independent: note.independent }));
  const alone = paper.filter(note => note.independent).map(note => note.title), helped = paper.filter(note => !note.independent).map(note => note.title);
  const different = new Set(work.map(item => item.storyId)).size, aloud = work.filter(item => item.aloud).length;
  return {
    days, count, goal: reader.goal, seconds, goalDays, ...bars(days, work), sightWords, paper,
    finished: work.map(item => ({ ...item, title: stories.find(story => story.id === item.storyId)?.title ?? 'A story no longer in the library' })),
    empty: !work.length && !sightWords.length && !paper.length,
    facts: [
      { key: 'minutes', label: 'Reading minutes', value: formatMinutes(seconds), detail: count === 1 ? `Daily goal: ${reader.goal} minutes.${goalDays ? ' Met.' : ''}` : `Daily goal: ${reader.goal} minutes. Met on ${goalDays} of ${plural(count, 'day')}.` },
      { key: 'stories', label: 'Stories finished', value: String(work.length), detail: work.length ? `${plural(different, 'different story', 'different stories')} on ${plural(perDay.size, 'day')}.${aloud ? ` ${aloud} read out loud.` : ''}` : 'None in these days.' },
      { key: 'questions', label: 'Story questions', value: answered ? `${correct} of ${answered}` : '0', detail: answered ? 'Right on the first try.' : 'None answered in these days.' },
      { key: 'sight', label: 'Sight words practiced', value: String(sightWords.length), detail: sightWords.length ? someWords(sightWords, 6) + '.' : 'None in these days.' },
      { key: 'paper', label: 'Patterns used on paper', value: String(alone.length), detail: [alone.length ? `Wrote it independently: ${joined(alone)}.` : '', helped.length ? `Needed help: ${joined(helped)}.` : ''].filter(Boolean).join(' ') || 'No worksheet notes in these days.' },
    ],
  };
}

/** What the numbers are, in the words a grown-up needs before sharing them. */
export const reportLimits = 'Minutes are active time in finished stories. They leave out Read to me, questions, word lessons and time away. Question results are first tries. Read out loud means the microphone was on during part of the story. Sprout keeps the newest worksheet note for each pattern. These counts are not a grade, a reading level or a test.';

/** A shared page must not look as if Sprout measured the grade. */
export const reportProfile = (reader: Reader) => profileLine(reader) + (reader.grade ? ', chosen by a grown-up' : '');
/** A story keeps its title, with a note when the microphone was on. */
export const storyName = (item: { title: string; aloud: boolean }) => item.title + (item.aloud ? ' (read out loud)' : '');
const dayRows = (report: ReadingReport) => report.bars.filter(bar => bar.stories > 0).map(bar => ({ label: bar.label, time: readingTime(bar.seconds), stories: plural(bar.stories, 'story', 'stories') }));

/** Plain text for a message or a document. */
export function reportText(reader: Reader, report: ReadingReport): string {
  const rows = dayRows(report);
  return [
    `Reading report for ${reader.name}`, daysLabel(report.days), reportProfile(reader),
    '', ...report.facts.map(fact => `${fact.label}: ${fact.value}. ${fact.detail}`),
    ...(rows.length ? ['', report.unit === 'day' ? 'Day by day' : report.unit === 'week' ? 'Week by week' : 'Month by month', ...rows.map(row => `• ${row.label}: ${row.time}, ${row.stories}`)] : []),
    ...(report.finished.length ? ['', 'Stories', ...report.finished.map(item => `• ${item.title}: ${say(item.day, { month: 'short', day: 'numeric' })}, ${readingTime(item.seconds)}, ${item.correct} of ${item.total} questions${item.aloud ? ', read out loud' : ''}`)] : []),
    ...(report.sightWords.length ? ['', 'Sight words', report.sightWords.join(', ')] : []),
    '', reportLimits,
  ].join('\n');
}

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const safe = (value: string) => value.replace(/[&<>"']/g, character => entities[character]);
const table = (head: string[], rows: string[][]) => `<table><thead><tr>${head.map(cell => `<th scope="col">${safe(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map((cell, i) => i ? `<td>${safe(cell)}</td>` : `<th scope="row">${safe(cell)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;

/** The print page. Nicknames and story titles are typed by families, so everything is escaped. */
export function reportHtml(reader: Reader, report: ReadingReport): string {
  const rows = dayRows(report);
  return [
    `<header><p>Sprout Reading · For grown-ups</p><h1>Reading report for ${safe(reader.name)}</h1><p>${safe(daysLabel(report.days))} · ${safe(reportProfile(reader))}</p></header>`,
    `<section><h2>Summary</h2>${table(['What was finished', 'Count', 'Details'], report.facts.map(fact => [fact.label, fact.value, fact.detail]))}</section>`,
    // Long lists sit outside a box, so they can continue on the next sheet.
    rows.length ? `<h2>${report.unit === 'day' ? 'Day by day' : report.unit === 'week' ? 'Week by week' : 'Month by month'}</h2>${table(['When', 'Reading time', 'Stories'], rows.map(row => [row.label, row.time, row.stories]))}` : '',
    report.finished.length ? `<h2>Stories</h2>${table(['Story', 'Finished', 'Reading time', 'Questions'], report.finished.map(item => [storyName(item), say(item.day, { month: 'short', day: 'numeric' }), readingTime(item.seconds), `${item.correct} of ${item.total}`]))}` : '',
    report.sightWords.length ? `<section><h2>Sight words</h2><p>${safe(report.sightWords.join(', '))}</p></section>` : '',
    `<footer><p>${safe(reportLimits)}</p></footer>`,
  ].join('');
}

/** Clean steps for the minutes axis. */
export function axisFor(minutes: number): number[] {
  const step = [1, 2, 5, 10, 15, 20, 30, 60, 120, 240, 600].find(size => Math.ceil(minutes / size) <= 4) ?? Math.ceil(minutes / 4);
  return Array.from({ length: Math.max(1, Math.ceil(minutes / step)) + 1 }, (_, i) => i * step);
}
