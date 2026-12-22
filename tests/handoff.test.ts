import test from 'node:test';
import assert from 'node:assert/strict';
import { addCarry, carryStatus, isUntaught, validCarry } from '../src/carry-over.ts';
import { smallGroups } from '../src/small-groups.ts';
import { beginSession, sessionStep } from '../src/ten-minutes.ts';
import { canDecode, passageReport } from '../src/decodable.ts';
import { isTile, spellUnits } from '../src/spelling-units.ts';
import { nextUnits } from '../src/next-units.ts';
import { mergeRecords, withUniqueReaders } from '../src/cloud-merge.ts';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { lessons } from '../src/word-path.ts';
import type { PracticeResult } from '../src/types.ts';

const now = new Date(2026, 11, 22, 12);
const round = (readerId: string, unit: string, form: 0 | 1, right: boolean, daysAgo: number): PracticeResult => ({
  id: [readerId, unit, form, daysAgo].join('-'), readerId, activity: 'path', total: 2, correct: right ? 2 : 1,
  attempts: [{ key: unit + '.' + form + '.spell', right }, { key: unit + '.' + form + '.meaning', right: true }],
  completedAt: new Date(2026, 11, 22 - daysAgo, 10).toISOString(),
});
const status = (h: PracticeResult[], n: Parameters<typeof carryStatus>[1], unit = 'sh') =>
  carryStatus(h, n, 'Starting', now).find(x => x.unit === unit)!.status;
const twoDays = [round('a', 'sh', 0, true, 3), round('a', 'sh', 1, true, 1)];

test('screen success alone never becomes carry-over', () => {
  assert.equal(status([], []), 'new');
  assert.equal(status([twoDays[0]], []), 'learning');
  assert.equal(status(twoDays, []), 'ready');
  const read = addCarry([], { unit: 'sh', task: 'read', word: 'shed', result: 'alone' }, now);
  assert.equal(status(twoDays, read), 'ready');
  const both = addCarry(read, { unit: 'sh', task: 'spell', word: 'dish', result: 'alone' }, now);
  assert.equal(status(twoDays, both), 'carries-over');
  assert.ok(validCarry(both));
});
test('help and not-yet are kept as learning, and old checks come back', () => {
  const notYet = addCarry([], { unit: 'sh', task: 'read', word: 'shed', result: 'not-yet' }, now);
  assert.equal(status(twoDays, notYet), 'learning');
  const old = (['read', 'spell'] as const).map(task => ({ unit: 'sh', task, word: 'shed', result: 'alone' as const, date: '2026-11-01' }));
  assert.equal(status(twoDays, old), 'revisit');
});
test('a taught word cannot prove transfer, and bad notes are rejected', () => {
  assert.equal(isUntaught('ship'), false);
  assert.equal(isUntaught('shed'), true);
  assert.equal(validCarry([{ unit: 'zz', task: 'read', word: 'shed', result: 'alone', date: '2026-12-22' }]), false);
  assert.equal(validCarry([{ unit: 'sh', task: 'read', word: 'My name', result: 'alone', date: '2026-12-22' }]), false);
});
test('restored checks retain observations without granting transfer for help or taught words', () => {
  const read = addCarry([], { unit: 'sh', task: 'read', word: 'shed', result: 'help' }, now);
  const mixed = addCarry(read, { unit: 'sh', task: 'spell', word: 'dish', result: 'alone' }, now);
  assert.equal(status(twoDays, read), 'learning');
  assert.equal(status(twoDays, mixed), 'learning');
  const taught = addCarry(mixed, { unit: 'sh', task: 'read', word: 'ship', result: 'alone' }, now);
  assert.ok(validCarry(taught));
  assert.notEqual(status(twoDays, taught), 'carries-over');
  const independent = addCarry(taught, { unit: 'sh', task: 'read', word: 'shed', result: 'alone' }, now);
  assert.equal(status(twoDays, independent), 'carries-over');
});
test('groups explain themselves and never treat missing data as a weakness', () => {
  const readers = ['a', 'b', 'c'].map(id => ({ id, name: id.toUpperCase(), level: 'Starting' as const }));
  const out = smallGroups(readers, [...twoDays, round('b', 'sh', 0, false, 1)], 3, 5, now);
  assert.deepEqual(out.noEvidence.map(x => x.id), ['c']);
  assert.deepEqual(out.groups.map(g => [g.need, g.unit, g.readers.map(r => r.id)]), [['teach', 'sh', ['b']], ['check', 'sh', ['a']]]);
  assert.ok(out.groups.every(g => g.readers.every(r => r.why)));
});
test('the session ends on paper when time or the work runs out', () => {
  const p = beginSession(10, 0);
  assert.equal(sessionStep(p, 0).step, 'word');
  assert.equal(sessionStep({ ...p, wordDone: true }, 200).step, 'story');
  assert.deepEqual(sessionStep({ ...p, wordDone: true }, 600), { step: 'paper', timeUp: true });
  assert.equal(sessionStep({ ...p, wordDone: true, storyDone: true }, 300).step, 'paper');
  assert.equal(sessionStep({ ...p, paperDone: true }, 0).step, 'done');
});
test('split-vowel tiles spell real words', () => {
  assert.equal(spellUnits('c.a_e.k'), 'cake');
  assert.equal(spellUnits('sh.i.p'), 'ship');
  assert.ok(['a', 'sh', 'igh', 'a_e'].every(isTile));
  assert.ok(['', 'abcd', 'b_e', 'A'].every(t => !isTile(t)));
});
test('the draft sequence is well formed and does not collide with saved lessons', () => {
  const ids = [...lessons.map(l => l.id), ...nextUnits.map(u => u[0])];
  assert.equal(new Set(ids).size, ids.length);
  for (const [id, , focus, ...words] of nextUnits) {
    assert.ok(!id.includes('.'));
    assert.equal(new Set(words).size, 5, id);
    for (const w of words) {
      assert.ok(w.split('.').every(isTile), w);
      if (!['ff', 'eb'].includes(id)) assert.ok(('.' + w + '.').includes('.' + focus + '.'), id + ' ' + w);
    }
  }
});
test('decodable check catches untaught patterns', () => {
  assert.equal(canDecode('ship', []), false);
  assert.equal(canDecode('ship', ['sh']), true);
  assert.equal(canDecode('cake', []), false);
  assert.equal(canDecode('cake', ['a_e']), true);
  assert.deepEqual(passageReport('The cat had a cake.', ['a_e'], ['the', 'a']), { total: 5, percent: 100, outside: [] });
  assert.deepEqual(passageReport('A ship was in the rain.', [], ['a', 'was', 'the']).outside, ['ship', 'rain']);
});
test('linking a device gives readers unique ids and keeps the save valid', () => {
  const data = createDefaultData();
  data.sessions = [{ id: 's1', readerId: 'reader-1', storyId: 'x', completedAt: now.toISOString(), seconds: 5, correct: 1, total: 1, answers: [0], usedListening: false }];
  const linked = withUniqueReaders(data, () => 'c1f0e7de-6f0a-4c62-9d0b-0a4d0d2f1b11');
  assert.ok(validateAppData(linked));
  assert.equal(linked.sessions[0].readerId, linked.readers[0].id);
  assert.notEqual(linked.readers[0].id, 'reader-1');
  assert.deepEqual(withUniqueReaders(linked, () => 'never'), linked);
  assert.equal(mergeRecords(linked.sessions, linked.sessions).length, 1);
});
test('carry-over notes and the session length survive save and restore', () => {
  const data = createDefaultData();
  data.readers[0].carry = addCarry([], { unit: 'sh', task: 'read', word: 'shed', result: 'alone' }, now);
  data.readers[0].minutes = 10;
  const saved = JSON.parse(JSON.stringify(copyAppData(data)));
  assert.ok(validateAppData(saved));
  assert.deepEqual(copyAppData(saved).readers[0], data.readers[0]);
  (saved.readers[0] as { minutes: number }).minutes = 90;
  assert.equal(validateAppData(saved), false);
});
