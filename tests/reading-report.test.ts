import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createDefaultData } from '../src/data-schema.ts';
import { localDateKey } from '../src/reading-engine.ts';
import { storyName, addDays, axisFor, countDays, daysBefore, daysFor, daysLabel, noon, ranges, readingReport, reportHtml, reportLimits, reportText, type Days } from '../src/reading-report.ts';
import type { PracticeResult, Reader, Session } from '../src/types.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const reader = (patch: Partial<Reader> = {}): Reader => ({ ...createDefaultData().readers[0], id: 'reader-1', name: 'Sunny', goal: 10, ...patch });
const session = (id: string, when: Date, patch: Partial<Session> = {}): Session => ({ id, readerId: 'reader-1', storyId: 'kite', completedAt: when.toISOString(), seconds: 300, correct: 2, total: 3, answers: [0, 0, 0], usedListening: false, ...patch });
const stories = [{ id: 'kite', title: 'The Red Kite' }, { id: 'pond', title: 'The Pond' }];
const NOW = new Date(2026, 11, 23, 15);
const report = (sessions: Session[], days: Days, who = reader(), practices: PracticeResult[] = []) => readingReport(who, sessions, practices, stories, days, NOW);
const fact = (value: ReturnType<typeof report>, key: string) => value.facts.find(item => item.key === key)!;

test('each choice covers the days its name says', () => {
  const days = (name: typeof ranges[number], today = '2026-12-23') => Object.values(daysFor(name, today));
  assert.deepEqual(days('Today'), ['2026-12-23', '2026-12-23']);
  assert.deepEqual(days('Yesterday'), ['2026-12-22', '2026-12-22']);
  assert.deepEqual(days('This week'), ['2026-12-20', '2026-12-23']);
  assert.deepEqual(days('Last week'), ['2026-12-13', '2026-12-19']);
  assert.deepEqual(days('This month'), ['2026-12-01', '2026-12-23']);
  assert.deepEqual(days('Last month'), ['2026-11-01', '2026-11-30']);
  assert.deepEqual(days('Last month', '2028-03-31'), ['2028-02-01', '2028-02-29']);
  assert.deepEqual(days('Last week', '2027-01-01'), ['2026-12-20', '2026-12-26']);
  assert.deepEqual(daysFor('Custom', '2026-12-23', { start: '2026-12-30', end: '2026-12-02' }), { start: '2026-12-02', end: '2026-12-23' });
});

test('ranges join up and never reach past today, on every day for three years and across clock changes', () => {
  for (const zone of ['America/New_York', 'Pacific/Auckland', 'America/Sao_Paulo', 'UTC']) {
    process.env.TZ = zone;
    for (let today = '2026-01-01'; today < '2029-01-01'; today = addDays(today, 1)) {
      const of = (name: typeof ranges[number]) => daysFor(name, today);
      for (const name of ranges) assert.ok(of(name).start <= of(name).end && of(name).end <= today, today + name);
      assert.equal(addDays(of('Last week').end, 1), of('This week').start);
      assert.equal(countDays(of('Last week')), 7);
      assert.equal(noon(of('This week').start).getDay(), 0);
      assert.equal(addDays(of('Last month').end, 1), of('This month').start);
      assert.equal(countDays(daysBefore('This week', of('This week'))), countDays(of('This week')));
      assert.equal(addDays(daysBefore('Last month', of('Last month')).end, 1), of('Last month').start);
    }
  }
  process.env.TZ = 'UTC';
});

test('a story counts on the local day it was finished, once, for its own reader', () => {
  process.env.TZ = 'America/New_York';
  const list = [
    session('first', new Date(2026, 11, 20, 0, 0, 0)), session('last', new Date(2026, 11, 22, 23, 59, 59), { storyId: 'pond' }),
    session('last', new Date(2026, 11, 22, 23, 59, 59)), session('before', new Date(2026, 11, 19, 23, 59, 59)), session('after', new Date(2026, 11, 23, 0, 0, 0)),
    session('other', new Date(2026, 11, 21, 12), { readerId: 'reader-2' }), session('future', new Date(2027, 0, 5)), session('damaged', new Date(2026, 11, 21), { completedAt: 'soon' }),
  ];
  const value = report(list, { start: '2026-12-20', end: '2026-12-22' });
  assert.deepEqual(value.finished.map(item => item.id), ['last', 'first']);
  assert.equal(fact(value, 'stories').value, '2');
  assert.equal(fact(value, 'stories').detail, '2 different stories on 2 days.');
  assert.equal(value.seconds, 600);
  assert.equal(report(list, { start: '2026-12-24', end: '2027-12-31' }).empty, true);
  process.env.TZ = 'UTC';
});

test('minutes are compared with the reader’s own goal, day by day', () => {
  const at = (day: number, hour = 12) => new Date(2026, 11, day, hour);
  const value = report([session('a', at(20), { seconds: 400 }), session('b', at(20, 14), { seconds: 200 }), session('c', at(21), { seconds: 599 }), session('d', at(22), { seconds: -5 })], { start: '2026-12-20', end: '2026-12-23' });
  assert.deepEqual([value.goalDays, value.count, fact(value, 'minutes').value], [1, 4, '19']);
  assert.equal(fact(value, 'minutes').detail, 'Daily goal: 10 minutes. Met on 1 of 4 days.');
  assert.equal(fact(report([session('a', at(20), { seconds: 301 })], { start: '2026-12-20', end: '2026-12-20' }, reader({ goal: 5 })), 'minutes').detail, 'Daily goal: 5 minutes. Met.');
});

test('bars cover every day once and add up to the total, for one day through two years', () => {
  const list = Array.from({ length: 700 }, (_, i) => session('s' + i, new Date(2026, 11, 22 - i, 12), { seconds: 60 + i }));
  for (const length of [1, 2, 7, 8, 28, 31, 32, 60, 182, 183, 365, 700]) {
    const days = { start: addDays('2026-12-22', 1 - length), end: '2026-12-22' }, value = report(list, days);
    let next = days.start;
    for (const bar of value.bars) { assert.equal(bar.start, next); assert.ok(bar.end >= bar.start); next = addDays(bar.end, 1); }
    assert.equal(next, addDays(days.end, 1));
    assert.equal(value.bars.reduce((sum, bar) => sum + bar.seconds, 0), value.seconds);
    assert.equal(value.unit, length <= 31 ? 'day' : length <= 182 ? 'week' : 'month');
    assert.ok(value.bars.length <= 31, String(value.bars.length));
  }
});

test('sight words come from finished sets and rounds, without repeats', () => {
  const who = reader({ sightSets: [{ words: ['i', 'can', 'the', 'to', 'is'], completedAt: new Date(2026, 11, 22, 9).toISOString() }, { words: ['my'], completedAt: new Date(2026, 10, 1).toISOString() }] });
  const round = (when: Date, keys: string[], readerId = 'reader-1'): PracticeResult => ({ id: 'p' + when.getTime() + readerId, readerId, activity: 'sight', correct: 0, total: keys.length, completedAt: when.toISOString(), attempts: keys.map(key => ({ key, right: false })) });
  const value = report([], { start: '2026-12-20', end: '2026-12-23' }, who, [round(new Date(2026, 11, 21), ['I', 'go', 'can']), round(new Date(2026, 11, 21), ['said'], 'reader-2')]);
  assert.deepEqual(value.sightWords, ['I', 'can', 'the', 'to', 'is', 'go']);
  assert.equal(fact(value, 'sight').value, '6');
});

test('paper patterns count only what a grown-up saw the reader write independently', () => {
  const who = reader({ paper: [{ unit: 'sh', independent: true, date: '2026-12-21' }, { unit: 'a', independent: false, date: '2026-12-22' }, { unit: 'ch', independent: true, date: '2026-11-02' }] });
  const value = report([], { start: '2026-12-20', end: '2026-12-23' }, who);
  assert.equal(fact(value, 'paper').value, '1');
  assert.match(fact(value, 'paper').detail, /^Wrote it independently: .+\. Needed help: .+\.$/);
  assert.equal(value.paper.length, 2);
});

test('the shared report repeats the same facts, escapes typed names and makes no reading claim', () => {
  const who = reader({ name: '<b>Kai</b> & "Bo"' });
  const value = report([session('a', new Date(2026, 11, 22, 12), { storyId: 'gone' })], { start: '2026-12-20', end: '2026-12-23' }, who);
  const text = reportText(who, value), html = reportHtml(who, value);
  for (const item of value.facts) { assert.ok(text.includes(`${item.label}: ${item.value}.`)); assert.ok(html.includes(`>${item.label}<`)); }
  assert.ok(html.includes('&lt;b&gt;Kai&lt;/b&gt; &amp; &quot;Bo&quot;') && !html.includes('<b>Kai'));
  assert.ok(text.includes('A story no longer in the library'));
  for (const page of [text, html.replace(/<[^>]+>/g, ' ')]) assert.doesNotMatch(page.replace(reportLimits, ''), /%|percent|accura|per minute|wpm|fluen|grade|behind|below|struggl/i);
  assert.match(reportLimits, /not a grade, a reading level or a test/);
});

test('a grown-up can see which stories were read out loud, and nothing about how well', () => {
  const when = new Date(2026, 11, 22, 16);
  const value = report([session('a', when, { usedListening: true }), session('b', when, { storyId: 'pond' })], { start: '2026-12-20', end: '2026-12-23' });
  assert.equal(fact(value, 'stories').detail, '2 different stories on 1 day. 1 read out loud.');
  assert.deepEqual(value.finished.map(storyName).sort(), ['The Pond', 'The Red Kite (read out loud)']);
  assert.match(reportText(reader(), value), /The Red Kite: .* of 3 questions, read out loud/);
  assert.match(reportHtml(reader(), value), /The Red Kite \(read out loud\)/);
  assert.doesNotMatch(fact(report([session('b', when)], { start: '2026-12-20', end: '2026-12-23' }), 'stories').detail, /out loud/);
  // Having heard the reader is the only thing listening adds. Matches and words to practice stay out.
  assert.equal(read('src/reading-report.ts').match(/usedListening/g)!.length, 2);
  for (const file of ['src/reading-report.ts', 'src/ReadingDashboard.tsx']) assert.doesNotMatch(read(file).replaceAll('usedListening', '').replace('Nothing else comes from listening', ''), /practiceWords|matches|listening|useReadingVoice/i, file);
});

test('the axis has clean steps that reach the tallest bar', () => {
  assert.deepEqual(axisFor(10), [0, 5, 10]);
  assert.deepEqual(axisFor(0), [0, 1]);
  for (let minutes = .1; minutes < 3000; minutes *= 1.13) { const ticks = axisFor(minutes); assert.ok(ticks.at(-1)! >= minutes && ticks.length <= 5, String(minutes)); }
  assert.equal(daysLabel({ start: '2026-12-23', end: '2026-12-23' }, false), noon('2026-12-23').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }));
  assert.equal(localDateKey(noon('2026-03-08')), '2026-03-08');
});
