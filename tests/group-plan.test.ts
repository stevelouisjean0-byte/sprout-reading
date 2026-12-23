import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupSteps, groupsForToday, groupsHtml, groupsText, listNames, moreGroups, paperChecks, printStyles } from '../src/group-plan.ts';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { localDateKey } from '../src/reading-engine.ts';
import { lessons, spelling } from '../src/word-path.ts';
import type { PracticeResult, Reader } from '../src/types.ts';

const now = new Date(2026, 11, 23, 12);
const day = (ago: number) => new Date(2026, 11, 23 - ago, 10);
const label = (ago: number, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) => day(ago).toLocaleDateString(undefined, options);
const reader = (id: string, name: string, extra: Partial<Reader> = {}): Reader => ({ id, name, level: 'Growing', goal: 10, avatar: 'sprout', ...extra });
const lesson = (readerId: string, unit: string, form: 0 | 1, right: boolean, ago: number): PracticeResult => ({
  id: [readerId, unit, form, ago].join('-'), readerId, activity: 'path', total: 2, correct: right ? 2 : 1,
  attempts: [{ key: `${unit}.${form}.spell`, right }, { key: `${unit}.${form}.meaning`, right: true }], completedAt: day(ago).toISOString(),
});
const ready = (id: string, unit = 'sh') => [lesson(id, unit, 0, true, 3), lesson(id, unit, 1, true, 1)];
const readers = [reader('reader-1', 'Sunny'), reader('reader-x9', 'Kai'), reader('reader-x8', 'Mia'), reader('reader-x7', 'Leo')];
const practices = [lesson('reader-1', 'sh', 0, false, 3), ...ready('reader-x9'), lesson('reader-x8', 'a', 0, true, 1)];

test('the copied page says who, for what, why and what to do, and nothing else', () => {
  const view = groupsForToday(readers, practices, { paper: false, now });
  assert.equal(groupsText(view), [
    'Groups for today', now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }), 'For grown-ups', '',
    'The sh sound. Teach together.',
    `• Sunny: Needed help to spell the word last time (Word lesson · “ship” · ${label(3)})`,
    '1. Tap and blend “shop”.', '2. Build “shut” with letters.', '3. Each child writes “shed”.', '',
    'The sh sound. Check on paper.',
    `• Kai: Correct on two days with both word sets (Word lesson · “ship” and “fish” · ${label(1)})`,
    '1. Cover the screen. Say “shed” without spelling it.', '2. Each child taps the sounds and writes the word alone.',
    '3. Read it back together. Save each reader’s worksheet note in Family settings.', '',
    'Not in a group today', `• Mia: Spelled the word on the first try (Short a · Word lesson · “cap” · ${label(1)})`, '',
    'No evidence yet', '• Leo', 'No finished word lessons yet. This is missing information, not a weakness.', '',
    'Paper results do not change these groups yet, so weigh any worksheet note yourself. Stories, games and listening practice are not used. These are practice suggestions, not grades or reading levels. You decide who works together.',
  ].join('\n'));
});

test('print and copy use nicknames only, with no IDs, levels, scores, rankings or color labels', () => {
  for (const paper of [false, true]) {
    const view = groupsForToday(readers, practices, { paper, now });
    for (const output of [groupsText(view), groupsHtml(view)]) {
      assert.doesNotMatch(output, /reader-|Growing|Starting|Stretching|sprout-|avatar|%|\d\/\d/);
      assert.doesNotMatch(output, /\b(rank|score|percent|low|high|behind|fail\w*|wrong|weak|struggl\w*|red|yellow|green)\b/i);
      for (const name of ['Sunny', 'Kai', 'Mia', 'Leo']) assert.equal(output.split(name).length, 2, name);
    }
  }
});

test('the standard build ignores paper-check results and says so', () => {
  assert.equal(paperChecks, false);
  const checked = readers.map((r, i) => i === 1 || i === 3 ? { ...r, carry: [
    { unit: 'sh', task: 'spell' as const, word: 'wish', result: 'not-yet' as const, date: localDateKey(day(0)) },
    { unit: 'sh', task: 'read' as const, word: 'dish', result: 'alone' as const, date: localDateKey(day(0)) }] } : r);
  const standard = groupsForToday(checked, practices, { now });
  assert.deepEqual(standard, groupsForToday(readers, practices, { now }));
  assert.match(standard.limits, /^Paper results do not change these groups yet/);
  assert.doesNotMatch(groupsText(standard), /wish|dish|Paper check/);

  const preview = groupsForToday(checked, practices, { paper: true, now });
  assert.deepEqual(preview.cards.map(c => [c.need, c.readers.map(r => r.name)]), [['Teach together', ['Sunny', 'Kai', 'Leo']]]);
  assert.equal(preview.cards[0].readers[1].detail, `Paper check · “wish” · ${label(0)}`);
  assert.doesNotMatch(preview.limits, /Paper results|worksheet/);
  assert.match(preview.basis, /word lessons and paper checks/);
  assert.equal(preview.evidence, 'Every reader has a finished word lesson or a paper check on record.');
});

test('every pattern has a three-step plan built from words families already have', () => {
  for (const [index, item] of lessons.entries()) {
    const words = (steps: string[]) => steps.join(' ').match(/“[a-z]+”/g)?.map(w => w.slice(1, -1)) ?? [];
    const teach = groupSteps(item.id, 'teach'), standard = groupSteps(item.id, 'check', false), preview = groupSteps(item.id, 'check', true);
    assert.deepEqual(words(teach), [item.model, item.guide, item.extra].map(spelling));
    assert.deepEqual(words(standard), [spelling(item.extra)]);
    // Paper-check words differ by reader, so a card for several readers cannot name one.
    assert.deepEqual(words(preview), []);
    assert.deepEqual([teach, standard, preview].map(s => s.length), [3, 3, 3]);
    const [card] = groupsForToday(readers.slice(0, 2), [lesson('reader-1', item.id, 0, false, 1)], { now }).cards;
    assert.deepEqual([card.title, card.page], [item.title, index + 1]);
  }
});

test('extra groups wait behind a button, and readers who are only there are named', () => {
  const many = ['a', 'i', 'o', 'u'].map((unit, i) => lesson('reader-1', unit, 0, false, i + 1));
  const saved = [...many, lesson('reader-x9', 'sl', 0, false, 1), lesson('reader-x8', 'oo', 0, false, 1)];
  const first = groupsForToday(readers, saved, { now });
  assert.deepEqual([first.cards.length, first.more, first.waiting], [3, 3, ['Mia', 'Kai']]);
  assert.equal(moreGroups(first), '3 more groups are in the app. Still to see: Mia and Kai.');
  assert.ok(groupsText(first).includes(moreGroups(first)) && groupsHtml(first).includes(moreGroups(first)));
  const all = groupsForToday(readers, saved, { all: true, now });
  assert.deepEqual([all.cards.length, all.more, all.waiting, moreGroups(all)], [6, 0, [], '']);
  assert.deepEqual(all.cards.slice(0, 3), first.cards);
  assert.equal(moreGroups({ ...first, more: 1, waiting: [] }), '1 more group is in the app.');
  assert.deepEqual([[], ['Ada'], ['Ada', 'Bo'], ['Ada', 'Bo', 'Cy']].map(listNames), ['', 'Ada', 'Ada and Bo', 'Ada, Bo and Cy']);
});

test('a group of more than five becomes two labeled cards', () => {
  const eight = Array.from({ length: 8 }, (_, i) => reader('r' + i, 'Reader ' + i));
  const view = groupsForToday(eight, eight.map(r => lesson(r.id, 'sh', 0, false, 1)), { now });
  assert.deepEqual(view.cards.map(c => c.heading), ['The sh sound. Teach together. Group 1 of 2.', 'The sh sound. Teach together. Group 2 of 2.']);
  assert.deepEqual(view.cards.map(c => c.readers.length), [4, 4]);
  assert.equal(new Set(view.cards.map(c => c.key)).size, 2);
});

test('readers who share a nickname are told apart by their place in the list, never by an ID', () => {
  const twins = [reader('reader-1', 'Sam'), reader('reader-x9', 'Kai'), reader('reader-x8', ' sam ')];
  const view = groupsForToday(twins, twins.map(r => lesson(r.id, 'sh', 0, false, 1)), { now });
  assert.deepEqual(view.cards[0].readers.map(r => r.name), ['Sam (profile 1)', 'Kai', 'sam (profile 3)']);
});

test('a worksheet note is shown as context and never decides a group', () => {
  const note = (independent: boolean) => [{ ...readers[0], paper: [{ unit: 'sh', independent, date: localDateKey(day(1)) }] }, ...readers.slice(1)];
  const plain = groupsForToday(readers, practices, { paper: false, now });
  for (const independent of [true, false]) {
    const view = groupsForToday(note(independent), practices, { paper: false, now });
    assert.equal(view.cards[0].readers[0].note, `Worksheet note, ${label(1)}: ${independent ? 'wrote it independently' : 'needed help'}`);
    assert.deepEqual(view.cards.map(c => c.readers.map(r => r.id)), plain.cards.map(c => c.readers.map(r => r.id)));
    assert.ok(groupsText(view).includes(view.cards[0].readers[0].note!) && groupsHtml(view).includes(view.cards[0].readers[0].note!));
  }
  assert.equal(groupsForToday(note(true), practices, { paper: true, now }).cards[0].readers[0].note, undefined);
});

test('nicknames cannot add markup to the printed page', () => {
  const name = `<img src=x onerror=a()>"&'`;
  const html = groupsHtml(groupsForToday([reader('r1', name), reader('r2', '</li><script>'), reader('r3', name)],
    [lesson('r1', 'sh', 0, false, 1), lesson('r2', 'sh', 0, true, 1)], { now }));
  assert.doesNotMatch(html, /<img|<script|onerror=a\(\)>/);
  assert.ok(html.includes('&lt;img src=x onerror=a()&gt;&quot;&amp;&#39; (profile 1)') && html.includes('&lt;/li&gt;&lt;script&gt;'));
  const tags = [...html.matchAll(/<\/?([a-z0-9]+)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(tags)].sort(), ['b', 'br', 'footer', 'h1', 'h2', 'header', 'li', 'ol', 'p', 'section', 'small', 'ul']);
  assert.match(printStyles('#x'), /break-inside:avoid/);
});

test('dates from an earlier year show the year', () => {
  const january = new Date(2027, 0, 4, 12);
  const [card] = groupsForToday(readers, [lesson('reader-1', 'sh', 0, false, 0)], { now: january }).cards;
  assert.ok(card.readers[0].detail.endsWith(label(0, { month: 'short', day: 'numeric', year: 'numeric' })));
});

test('groups are worked out from saved results each time and never saved themselves', () => {
  const data = { ...createDefaultData(), activeReaderId: 'reader-1', readers, practices };
  const before = JSON.stringify(copyAppData(data));
  groupsHtml(groupsForToday(data.readers, data.practices, { all: true, now }));
  assert.ok(validateAppData(data));
  assert.equal(JSON.stringify(copyAppData(data)), before);
  // The page receives readers and practice only. It has no way to save, listen, upload or read story sessions.
  for (const file of ['small-groups.ts', 'group-plan.ts', 'GroupsToday.tsx', 'share-groups.ts', 'share-groups.web.ts']) {
    const source = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /setData|AsyncStorage|localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|usedListening|voiceEnabled|useReadingVoice|\.sessions|console\./, file);
  }
});
