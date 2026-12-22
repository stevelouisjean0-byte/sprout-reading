import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCarry, isUntaught, type CarryNote } from '../src/carry-over.ts';
import { carryWords, pickCarryWord } from '../src/carry-words.ts';
import { lessons, spelling } from '../src/word-path.ts';
import { littleBooks } from '../src/growth.ts';
import { practiceQuestions } from '../src/phonics-content.ts';

// A deliberately narrow spelling check for this bank of one-syllable words.
// Keep whole teams and blends together so the letters in an untaught pattern
// cannot pass individually. A specialist still needs to check vocabulary and sound.
function fitsLesson(word: string, unit: string): boolean {
  const parts = /^(sh|ch|st|sl|[bcdfghjklmnprstvwyz])(ee|ai|oa|oo|[aeiou])(sh|ch|ng|ck|st|[bdfgklmnptz])$/.exec(word);
  if (!parts || /^c[ie]/.test(word)) return false;
  const [, onset, vowel, ending] = parts;
  const index = lessons.findIndex(lesson => lesson.id === unit);
  const taught = lessons.slice(0, index + 1).map(lesson => lesson.id);
  return [onset, vowel, ending].includes(unit)
    && taught.includes(vowel)
    && [onset, ending].every(part => part.length === 1 || taught.includes(part));
}

test('each lesson has at least six different untaught prompts per task, separate from take-home practice', () => {
  const practiced = new Set([
    ...lessons.map(lesson => spelling(lesson.extra)),
    ...lessons.flatMap(lesson => lesson.forms.flatMap(form => form.passage.toLowerCase().split(/[^a-z]+/))),
    ...littleBooks.flatMap(book => [book.word, book.contrast]),
    ...practiceQuestions.flatMap(question => question.kind === 'phonics'
      ? [question.word, ...question.families.flatMap(family => family.examples)] : []),
  ]);
  assert.deepEqual(Object.keys(carryWords), lessons.map(lesson => lesson.id));
  for (const { id } of lessons) {
    for (const task of ['read', 'spell'] as const) {
      const words = carryWords[id][task];
      assert.ok(words.length >= 6, id + ' ' + task);
      assert.equal(new Set(words).size, words.length, id + ' ' + task);
      for (const word of words) {
        assert.ok(isUntaught(word), word);
        assert.ok(!practiced.has(word), word);
        assert.ok(fitsLesson(word, id), id + ' ' + word);
      }
    }
  }
});

test('the check rejects a later team, an untaught blend or a word missing the focus', () => {
  for (const [unit, word] of [
    ['sh', 'shelf'], ['sh', 'fresh'], ['sh', 'shack'], ['sh', 'sheet'], ['ch', 'chess'],
    ['ch', 'chest'], ['ch', 'check'], ['a', 'catfish'], ['a', 'sip'], ['ee', 'sleep'],
  ]) assert.equal(fitsLesson(word, unit), false, word);
  assert.equal(fitsLesson('shack', 'ck'), true);
  assert.equal(fitsLesson('sheet', 'ee'), true);
  assert.equal(fitsLesson('sleep', 'sl'), true);
});

const when = new Date(2026, 11, 22, 10);
function note(unit: string, word: string, date: string, task: CarryNote['task'] = 'read'): CarryNote {
  return { unit, word, task, date, result: 'help' };
}

test('pairs stay distinct and use every available new word before recycling, including same-day checks', () => {
  for (const { id } of lessons) {
    let notes: CarryNote[] = [];
    const pool = new Set([...carryWords[id].read, ...carryWords[id].spell]);
    const seen = new Set<string>();
    for (let turn = 0; turn < 12; turn++) {
      const read = pickCarryWord(id, 'read', notes);
      const spell = pickCarryWord(id, 'spell', notes, read);
      assert.notEqual(read, spell);
      for (const task of ['read', 'spell'] as const) {
        const word = task === 'read' ? read : spell;
        assert.ok(carryWords[id][task].includes(word));
        if (seen.size < pool.size) assert.ok(!seen.has(word), id + ' ' + word);
        seen.add(word);
        notes = addCarry(notes, { unit: id, task, word, result: 'alone' }, when);
      }
    }
    assert.equal(seen.size, pool.size);
  }
});

test('either task counts as exposure, other patterns and other readers do not', () => {
  const [first, second] = carryWords.ch.read;
  const notes = [note('ch', first, '2026-12-22', 'spell'), note('a', second, '2026-12-21')];
  assert.equal(pickCarryWord('ch', 'read', notes), second);
  assert.equal(pickCarryWord('ch', 'read', []), first);
  assert.equal(pickCarryWord('ch', 'read', undefined, first), second);
  assert.throws(() => pickCarryWord('missing', 'read'), RangeError);
});

test('recycling uses the oldest last appearance, breaking same-day ties by newest-first save order', () => {
  const words = carryWords.sh.read;
  const notes = words.map(word => note('sh', word, '2026-12-22'));
  const oldest = words.at(-1)!;
  assert.equal(pickCarryWord('sh', 'read', notes), oldest);
  notes.push(note('sh', words[0], '2026-12-01'));
  assert.equal(pickCarryWord('sh', 'read', notes), oldest);
  notes[1].date = '2026-12-15';
  const before = structuredClone(notes);
  assert.equal(pickCarryWord('sh', 'read', notes), words[1]);
  assert.equal(pickCarryWord('sh', 'read', notes, words[1]), oldest);
  assert.deepEqual(notes, before);
});
