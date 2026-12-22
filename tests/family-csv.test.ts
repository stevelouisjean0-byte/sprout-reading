import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCarry } from '../src/carry-over.ts';
import { createDefaultData } from '../src/data-schema.ts';
import { createProgressCsv, hasProgressRecords } from '../src/family-csv.ts';
import { localDateKey } from '../src/reading-engine.ts';

const earlierColumns = [
  'Record kind', 'Record ID', 'Reader ID', 'Reader nickname', 'Story or activity ID', 'Story or activity title',
  'Completed at (UTC ISO 8601)', 'Completed local date', 'Reporting time zone', 'Reading seconds (story only)',
  'Correct on first attempt', 'Questions', 'Listening used (story only)',
];

// All report cells are quoted, including empty ones.
function parse(csv: string) {
  return csv.split('\r\n').map(line => line.slice(1, -1).split('","').map(cell => cell.replaceAll('""', '"')));
}

test('paper checks can be exported alone while older single notes stay private', () => {
  const data = createDefaultData();
  const reader = data.readers[0];
  assert.equal(hasProgressRecords(data), false);
  reader.paper = [{ unit: 'sh', independent: true, date: '2025-10-02' }];
  assert.equal(hasProgressRecords(data), false);
  reader.carry = addCarry(undefined, { unit: 'sh', task: 'read', word: 'dish', result: 'alone' }, new Date(2026, 0, 12));
  assert.equal(hasProgressRecords(data), true);
  assert.equal(hasProgressRecords(data, false), false);
  assert.deepEqual(parse(createProgressCsv(data, [], false)), [earlierColumns]);
  const rows = parse(createProgressCsv(data, []));
  assert.deepEqual(rows, [
    [...earlierColumns, 'Carry-over date', 'Carry-over task', 'Carry-over word', 'Carry-over result'],
    ['carry_check', '', reader.id, reader.name, 'sh', 'The sh sound', '', '2026-01-12',
      '', '', '', '', '', '2026-01-12', 'read', 'dish', 'alone'],
  ]);
});

test('all observations stay with their reader, keep their local dates, and do not change the save', () => {
  const data = createDefaultData();
  const first = data.readers[0];
  first.name = 'Lake, "L"';
  const second = { ...first, id: 'second', name: 'Meadow' };
  data.readers.push(second);
  const day = new Date(2024, 1, 29, 23, 59);
  first.carry = addCarry(undefined, { unit: 'sh', task: 'read', word: 'shin', result: 'help' }, day);
  first.carry = addCarry(first.carry, { unit: 'sh', task: 'spell', word: 'cash', result: 'not-yet' }, day);
  second.carry = addCarry(undefined, { unit: 'sh', task: 'read', word: 'shin', result: 'alone' }, day);
  Object.assign(second.carry[0], { comment: 'omit this free text' });
  const before = structuredClone(data);
  const csv = createProgressCsv(data, []);
  assert.deepEqual(data, before);
  assert.ok(!csv.includes('omit this free text'));
  assert.ok(csv.includes('"Lake, ""L"""'));
  const rows = parse(csv).slice(1);
  assert.deepEqual(rows.map(row => [...row.slice(2, 5), ...row.slice(13)]), [
    [first.id, first.name, 'sh', '2024-02-29', 'read', 'shin', 'help'],
    [first.id, first.name, 'sh', '2024-02-29', 'spell', 'cash', 'not-yet'],
    [second.id, second.name, 'sh', '2024-02-29', 'read', 'shin', 'alone'],
  ]);
});

test('story and practice columns, dates, timing and first-attempt scores keep their original positions', () => {
  const data = createDefaultData();
  const readerId = data.activeReaderId;
  const completedAt = '2026-01-01T00:15:00Z';
  data.practices = [{ readerId, activity: 'path', id: 'practice', correct: 1, total: 2, completedAt }];
  assert.equal(hasProgressRecords(data, false), true);
  data.sessions = [{ readerId, storyId: 'tale', id: 'story', correct: 2, total: 2, seconds: 90,
    completedAt: '2026-01-02T05:00:00Z', answers: [1, 1], usedListening: true }];
  data.readers[0].carry = [{ unit: 'a', task: 'spell', word: 'sad', result: 'alone', date: '2026-01-03' }];
  const legacy = parse(createProgressCsv(data, [], false));
  assert.deepEqual(legacy[0], earlierColumns);
  assert.equal(legacy.length, 3);
  assert.deepEqual(legacy[1].slice(0, 8), ['practice_activity', 'practice', readerId, 'Reader', 'path', 'Word lessons',
    new Date(completedAt).toISOString(), localDateKey(new Date(completedAt))]);
  assert.deepEqual(legacy[1].slice(9), ['', '1', '2', '']);
  assert.deepEqual(legacy[2].slice(9), ['90', '2', '2', 'Yes']);
  const rows = parse(createProgressCsv(data, []));
  assert.equal(rows.length, 4);
  assert.ok(rows.every(row => row.length === 17));
  assert.deepEqual(rows.slice(0, 3).map(row => row.slice(0, 13)), legacy);
  assert.ok(rows.slice(1, 3).every(row => row.slice(13).every(cell => cell === '')));
  assert.deepEqual(rows[3].slice(9, 13), ['', '', '', '']);
});

test('formula-like nicknames stay literal in the paper report', () => {
  const data = createDefaultData();
  data.readers[0].carry = [{ unit: 'a', task: 'read', word: 'ham', result: 'alone', date: '2026-01-03' }];
  for (const name of ['=1+1', ' +1', '-2', '@name', '\uFEFF =2']) {
    data.readers[0].name = name;
    assert.equal(parse(createProgressCsv(data, []))[1][3], "'" + name);
  }
});
