import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCarry, carryStatus, type CarryNote, type CarryResult } from '../src/carry-over.ts';
import { createDefaultData, copyAppData, validateAppData } from '../src/data-schema.ts';
import { beginLesson, lessons } from '../src/word-path.ts';
import { localDateKey } from '../src/reading-engine.ts';
import { adultStatus, beginCheck, childStatus, nextStep, paperOverview, practiceAfterCheck,
  promptShown, recordAnswer, saveAnswer } from '../src/paper-check.ts';
import type { PracticeResult, Reader } from '../src/types.ts';

const now = new Date(2026, 11, 22, 13);
const ago = (days: number) => new Date(2026, 11, 22 - days, 12);
const reader = createDefaultData().readers[0];
function lesson(form: number, days: number, id: string, unit = 'sh'): PracticeResult {
  return {
    id: id + form + days, readerId: id, activity: 'path', correct: 2, total: 2,
    attempts: [{ key: unit + '.' + form + '.spell', right: true },
      { key: unit + '.' + form + '.meaning', right: true }], completedAt: ago(days).toISOString(),
  };
}
const history = [lesson(0, 2, reader.id), lesson(1, 1, reader.id)];
const read: Omit<CarryNote, 'date'> = { unit: 'sh', word: 'dish', result: 'alone', task: 'read' };
const spell: Omit<CarryNote, 'date'> = { unit: 'sh', word: 'wish', result: 'alone', task: 'spell' };
function state(person: Reader, practices = history, date = now) {
  return paperOverview(person, practices, date).states.find(row => row.unit === 'sh')!;
}

test('screen success can suggest the adult check, never confirm it', () => {
  assert.equal(state(reader, []).status, 'new');
  assert.equal(state(reader, history.slice(1)).status, 'learning');
  assert.equal(state(reader, [history[0], lesson(0, 1, reader.id)]).status, 'learning');
  assert.equal(state(reader, [history[0], lesson(1, 2, reader.id)]).status, 'learning');
  const report = paperOverview(reader, history, now);
  assert.equal(report.suggested.unit, 'sh');
  assert.equal(report.suggested.status, 'ready');
  assert.deepEqual(report.carried, []);
  assert.equal(adultStatus.ready, 'Ready for a paper check');
  assert.equal(childStatus.ready, 'Ready to show someone');
  assert.equal(childStatus.new, '');
});

test('older single notes remain readable, with no inferred read or spell observation', () => {
  const data = createDefaultData();
  data.readers[0].paper = [{ unit: 'sh', independent: true, date: '2026-11-15' }];
  const saved = copyAppData(data);
  assert.ok(validateAppData(saved));
  assert.deepEqual(saved.readers[0].paper, data.readers[0].paper);
  assert.equal(saved.readers[0].carry, undefined);
  assert.equal(state(saved.readers[0], []).status, 'new');
  assert.equal(beginCheck(saved.readers[0], 'sh', now).step, 'read');
  assert.deepEqual(saveAnswer(saved, reader.id, read, now).readers[0].paper, data.readers[0].paper);
});

test('each answer is an observation on the active profile only, independent of scores and rewards', () => {
  const data = createDefaultData();
  const second: Reader = { ...reader, id: 'sundrop', name: 'Sundrop', paperSteps: 4 };
  data.readers.push(second);
  data.practices = history;
  const afterRead = saveAnswer(data, reader.id, read, now);
  const afterSpell = saveAnswer(afterRead, reader.id, spell, now);
  assert.ok(validateAppData(afterSpell));
  assert.equal(saveAnswer(afterSpell, second.id, read, now), afterSpell);
  assert.deepEqual({ ...afterSpell, readers: data.readers }, data);
  assert.equal(afterSpell.readers[1], second);
  assert.equal(state(second).status, 'new');
  assert.equal(afterSpell.readers[0].paperSteps, undefined);
  assert.equal(data.readers[0].carry, undefined);
  assert.equal(afterRead.readers[0].carry?.length, 1);
  const copy = copyAppData(afterSpell);
  assert.deepEqual(copy.readers[0].carry, [{ ...spell, date: localDateKey(now) }, { ...read, date: localDateKey(now) }]);
  assert.notEqual(copy.readers[0].carry?.[0], afterSpell.readers[0].carry?.[0]);
  assert.equal(state(copy.readers[0]).status, 'carries-over');
  assert.equal(beginCheck(second, 'sh', now).readWord, read.word);
  assert.notEqual(beginCheck(copy.readers[0], 'sh', now).readWord, read.word);
});

test('a partial check survives a restart, keeps the same reading result and resumes at spelling', () => {
  const first = beginCheck(reader, 'sh', now);
  assert.equal(first.step, 'read');
  assert.equal(recordAnswer(first, 'alone'), undefined);
  assert.equal(nextStep(first), undefined);
  const record = promptShown(first);
  assert.equal(record.step, 'record-read');
  assert.equal(promptShown(record), record);
  const observed = recordAnswer(record, 'help')!;
  assert.deepEqual(observed.note, { ...read, result: 'help' });
  assert.equal(observed.next.step, 'spell');
  assert.equal(recordAnswer(observed.next, 'alone'), undefined);
  const saved = copyAppData(saveAnswer(createDefaultData(), reader.id, observed.note, now));
  const resumed = beginCheck(saved.readers[0], 'sh', ago(-1));
  assert.deepEqual(resumed, observed.next);
  assert.equal(paperOverview(saved.readers[0], [], now).suggested.unit, 'sh');
  assert.equal(beginCheck(saved.readers[0], 'sh', ago(-28)).step, 'read');
  assert.equal(beginCheck(saved.readers[0], 'ch', now).step, 'read');
  assert.deepEqual(paperOverview(saved.readers[0], [], now).carried, []);
});

test('all nine combinations give one next step and only two independent answers qualify', () => {
  const options: CarryResult[] = ['alone', 'help', 'not-yet'];
  for (const a of options) for (const b of options) {
    const first = recordAnswer(promptShown(beginCheck(reader, 'sh', now)), a)!;
    const second = recordAnswer(promptShown(first.next), b)!;
    assert.equal(second.next.step, 'next');
    assert.equal(recordAnswer(second.next, 'alone'), undefined);
    assert.equal(first.note.task, 'read');
    assert.equal(second.note.task, 'spell');
    assert.notEqual(first.note.word, second.note.word);
    const carry = addCarry(addCarry([], first.note, now), second.note, now);
    const qualifies = a === 'alone' && b === 'alone';
    const report = paperOverview({ ...reader, carry }, history, now);
    assert.equal(report.carried.length, Number(qualifies));
    assert.equal(state({ ...reader, carry }).status, qualifies ? 'carries-over' : 'learning');
    assert.equal(nextStep(second.next)?.together, !qualifies);
    assert.match(nextStep(second.next)!.text, qualifies ? /tonight's book/ : /together/);
    if (qualifies) assert.equal(report.carried[0].title, 'The sh sound');
  }
});

test('the older of two independent observations triggers a recheck at 28 local calendar days', () => {
  const observations = (days: number) => addCarry(addCarry([], read, ago(days)), spell, ago(1));
  assert.equal(state({ ...reader, carry: observations(27) }).status, 'carries-over');
  const report = paperOverview({ ...reader, carry: observations(28) }, [], now);
  assert.equal(report.suggested.status, 'revisit');
  assert.equal(report.carried.length, 0);
  assert.equal(adultStatus.revisit, 'Worth another look');
  const future = addCarry(observations(1), { ...spell, result: 'help' }, ago(-1));
  assert.equal(state({ ...reader, carry: future }).status, 'carries-over');
  const newest = addCarry(future, { ...read, result: 'not-yet' }, now);
  assert.equal(state({ ...reader, carry: newest }).status, 'learning');
});

test('reject a wrong prompt or task and never award transfer for a taught word', () => {
  const first = promptShown(beginCheck(reader, 'sh', now));
  assert.throws(() => beginCheck(reader, 'missing', now));
  assert.equal(recordAnswer({ ...first, readWord: 'ship' }, 'alone'), undefined);
  assert.equal(recordAnswer({ ...first, readWord: first.spellWord }, 'alone'), undefined);
  assert.equal(recordAnswer({ ...first, step: 'record-spell' }, 'alone'), undefined);
  const carry = addCarry(addCarry([], { ...read, word: 'ship' }, now), spell, now);
  assert.equal(paperOverview({ ...reader, carry }, history, now).carried.length, 0);
  assert.ok(carryStatus(history, [], reader.level, now).every(item => item.status !== 'carries-over'));
});

test('the linked practice opens the matching pattern and protects a different draft', () => {
  const path = { ...beginLesson('i', 1), step: 'build' as const, tiles: ['f'] };
  const current = { ...reader, path };
  assert.deepEqual(practiceAfterCheck(current, [], 'i'), { replace: false, draft: path });
  assert.deepEqual(practiceAfterCheck(current, [], 'sh'), { replace: true, draft: beginLesson('sh', 0) });
  assert.deepEqual(current.path.tiles, ['f']);
  assert.equal(practiceAfterCheck(reader, [], 'missing'), undefined);
  for (const lesson of lessons) {
    assert.equal(practiceAfterCheck(reader, [], lesson.id)?.draft.unit, lesson.id);
  }
});

test('storage bounds and field filtering also apply to paper-only profiles', () => {
  const data = createDefaultData();
  const note = { ...read, date: localDateKey(now), comment: 'discard this' };
  data.readers[0].carry = Array(400).fill(note);
  assert.ok(validateAppData(data));
  const updated = copyAppData(saveAnswer(data, reader.id, spell, now));
  assert.equal(updated.readers[0].carry!.length, 400);
  assert.deepEqual(Object.keys(updated.readers[0].carry![1]).sort(), ['date', 'result', 'task', 'unit', 'word']);
  assert.equal(validateAppData({ ...data, readers: [{ ...reader, carry: Array(401).fill(note) }] }), false);
  for (const broken of [{ word: 'private text' }, { result: 'strong' }, { date: '2026-02-29' }, { task: 'score' }]) {
    assert.equal(validateAppData({ ...data, readers: [{ ...reader, carry: [{ ...note, ...broken }] }] }), false);
  }
});
