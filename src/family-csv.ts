import { topics } from './growth.ts';
import { localDateKey } from './reading-engine.ts';
import type { AppData, Story } from './types.ts';
import { lessons } from './word-path.ts';

export const activityNames: Record<string, string> = {
  ...topics, path: 'Word lessons', phonics: 'Word families', sentences: 'Sentence studio',
  vocabulary: 'Word detective', alphabet: 'ABCs', counting: 'Counting', sight: 'Sight words', builder: 'Vocabulary builder',
};

export function hasProgressRecords(data: AppData, includeCarry = true): boolean {
  return data.sessions.length > 0 || !!data.practices?.length ||
    (includeCarry && data.readers.some(reader => !!reader.carry?.length));
}

function csvCell(value: unknown) {
  const raw = String(value ?? '');
  // Quoting alone does not prevent spreadsheet formula interpretation.
  const safe = /^[\s\u0000-\u001f\uFEFF]*[=+@-]/u.test(raw) || /^[\t\r\n]/u.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Keep all original columns and position the optional paper fields at the end. */
export function createProgressCsv(data: AppData, stories: Story[], includeCarry = true): string {
  let timeZone = 'Device local time';
  try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || timeZone; } catch { /* Local date remains available. */ }
  const readerName = (id: string) => data.readers.find(reader => reader.id === id)?.name ?? 'Reader';
  const dates = (value: string) => {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? [date.toISOString(), localDateKey(date)] : [value, ''];
  };
  const paperColumns = includeCarry ? ['Carry-over date', 'Carry-over task', 'Carry-over word', 'Carry-over result'] : [];
  const blankPaper = paperColumns.map(() => '');
  const records = [
    ...data.sessions.map(session => ({ completedAt: session.completedAt, row: [
      'story_lesson', session.id, session.readerId, readerName(session.readerId), session.storyId,
      stories.find(story => story.id === session.storyId)?.title ?? session.storyId,
      ...dates(session.completedAt), timeZone, String(session.seconds), String(session.correct), String(session.total),
      session.usedListening ? 'Yes' : 'No', ...blankPaper,
    ] })),
    ...(data.practices ?? []).map(practice => ({ completedAt: practice.completedAt, row: [
      'practice_activity', practice.id, practice.readerId, readerName(practice.readerId), practice.activity,
      activityNames[practice.activity] ?? practice.activity, ...dates(practice.completedAt), timeZone,
      '', String(practice.correct), String(practice.total), '', ...blankPaper,
    ] })),
  ].sort((left, right) => Date.parse(left.completedAt) - Date.parse(right.completedAt));
  const rows = [[
    'Record kind', 'Record ID', 'Reader ID', 'Reader nickname', 'Story or activity ID', 'Story or activity title',
    'Completed at (UTC ISO 8601)', 'Completed local date', 'Reporting time zone', 'Reading seconds (story only)',
    'Correct on first attempt', 'Questions', 'Listening used (story only)', ...paperColumns,
  ], ...records.map(record => record.row)];

  // Paper observations have a local calendar date only. Keep them grouped by
  // reader in recording order, without inventing timestamps, IDs or scores.
  if (includeCarry) {
    for (const reader of data.readers) {
      for (const note of [...(reader.carry ?? [])].reverse()) {
        const title = lessons.find(lesson => lesson.id === note.unit)?.title ?? note.unit;
        rows.push([
          'carry_check', '', reader.id, reader.name, note.unit, title,
          '', note.date, '', '', '', '', '', note.date, note.task, note.word, note.result,
        ]);
      }
    }
  }
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n');
}
