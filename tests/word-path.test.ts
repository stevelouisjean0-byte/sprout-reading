import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  lessons,
  beginLesson,
  isDraft,
  pathPlan,
  score,
  afterCheck,
  buildLines,
  checkTiles,
  spelling,
  trayFor,
  setNote,
  validNotes,
} from '../src/word-path.ts';
import { createDefaultData, copyAppData, validateAppData } from '../src/data-schema.ts';
import type { PracticeResult } from '../src/types.ts';
const noon = (day: number, hour = 12) => new Date(2026, 2, day, hour);
function row(day: number, form: 0 | 1 = 0, unit = 'a', help = false, hour = 10): PracticeResult {
  const draft = { ...beginLesson(unit, form), step: 'read' as const, first: !help };
  return { id: String(day) + '-' + hour, readerId: 'reader-1', ...score(draft, 0, noon(day, hour)) };
}
test('All 15 patterns have two distinct transfer words, two short texts and a paper word', () => {
  assert.equal(lessons.length, 15);
  assert.equal(new Set(lessons.map((u) => u.id)).size, 15);
  const words = new Set<string>();
  for (const u of lessons) {
    const five = [u.model, u.guide, u.extra, ...u.forms.map((f) => f.target)];
    assert.equal(new Set(five).size, 5);
    for (const word of five) {
      assert.ok(('.' + word + '.').includes('.' + u.focus + '.'), word);
      assert.match(word, /^[a-z]{1,2}(\.[a-z]{1,2}){2,3}$/);
      assert(!words.has(word), word);
      words.add(word);
    }
    for (const s of u.forms) {
      assert.ok(
        s.passage
          .toLowerCase()
          .split(/[^a-z]+/)
          .includes(spelling(s.target)),
        s.target,
      );
      assert.equal(new Set(s.choices).size, 3);
      assert.ok(s.question.endsWith('?') && s.why.length > 12 && s.clue.length > 10);
    }
  }
});
test('Every word can be built from the tiles it is offered with', () => {
  let words = 0;
  for (const u of lessons)
    for (const word of [u.guide, ...u.forms.map((f) => f.target)]) {
      words++;
      for (const seed of [0, 0.125, 0.33, 0.5, 0.75, 0.9999]) {
        const tray = trayFor(word, () => seed);
        assert.equal(new Set(tray).size, word.split('.').length + 3);
        // A tile stays in the tray after it is used, so one of each is enough.
        const built = word.split('.').map((part) => tray.find((tile) => tile === part) ?? '?');
        assert.deepEqual(checkTiles(word, built), { ok: true, keep: built.length }, word + ' from ' + tray.join(' '));
      }
    }
  assert.equal(words, lessons.length * 3);
});
test('A check keeps the tiles that fit, treating sh as one sound and st as two', () => {
  assert.deepEqual(checkTiles('c.a.p', ['m', 'c', 'ee']), { ok: false, keep: 0 });
  assert.deepEqual(checkTiles('c.a.p', ['c', 'a', 't']), { ok: false, keep: 2 });
  assert.deepEqual(checkTiles('sh.i.p', ['s', 'i', 't']), { ok: false, keep: 0 });
  assert.deepEqual(checkTiles('s.t.e.p', ['s', 'd', 'e', 'p']), { ok: false, keep: 1 });
  assert.equal(checkTiles('sh.i.p', ['s', 'h', 'i', 'p']).ok, false);
});
test('The first miss asks for one sound, and only the second shows the letters', () => {
  assert.equal(afterCheck({ ok: false, keep: 0 }, 1), 'first');
  assert.equal(afterCheck({ ok: false, keep: 1 }, 1), 'next');
  assert.equal(afterCheck({ ok: false, keep: 1 }, 2), 'again');
  assert.equal(afterCheck({ ok: true, keep: 3 }, 2), 'right');
  assert.match(readFileSync(new URL('../src/WordPath.tsx', import.meta.url), 'utf8'), /if \(line === 'again'\) showLetters\(true\)/);
  for (const line of Object.values(buildLines)) assert.doesNotMatch(line, /wrong|incorrect|fail|sorry/i);
});
test('Independent spelling, reading with help and incorrect answers remain distinct', () => {
  const d = { ...beginLesson('sh', 0), step: 'read' as const, first: true };
  assert.equal(score(d, 0).correct, 2);
  assert.equal(score(d, 1).correct, 1);
  assert.equal(score({ ...d, first: false }, 1).correct, 0);
  const heard = score({ ...d, help: true }, 0);
  assert.equal(heard.correct, 1);
  assert.equal(heard.attempts![1].key, 'sh.0.heard');
  assert.throws(() => score(beginLesson('sh', 0), 0));
  assert.throws(() => score(d, -1));
});
test('Default suggestions start at different sounds without locking other levels', () => {
  assert.deepEqual(
    (['Starting', 'Growing', 'Stretching'] as const).map((level) => pathPlan([], level).next.lesson.id),
    ['a', 'sh', 'ee'],
  );
  assert.equal(pathPlan([], 'Starting').items.length, 15);
});
test('Same-day replays cannot overwrite an assisted attempt or move a review date', () => {
  const list = [row(7, 1, 'a', false, 14), row(7, 0, 'a', true, 9)];
  for (const logs of [list, [...list].reverse()]) {
    const p = pathPlan(logs, 'Starting', noon(7, 17));
    assert.equal(p.items[0].last!.correct, 1);
    assert.equal(p.items[0].days, 1);
    assert.equal(p.items[0].due, '2026-03-08');
    assert.equal(p.items[0].repeated, false);
    assert.equal(p.next.lesson.id, 'i');
  }
});
test('The next day requests a different word, including across daylight saving', () => {
  const p = pathPlan([row(7)], 'Starting', noon(8));
  assert.equal(p.next.form, 1);
  assert.equal(p.next.lesson.id, 'a');
  assert.equal(p.reviewCount, 1);
});
test('Reviews space out only after success across both word sets and reset after help', () => {
  const logs = [row(7), row(8, 1)];
  const status = (day: number) => pathPlan(logs, 'Starting', noon(day)).items[0];
  assert.equal(status(8).repeated, true);
  assert.equal(status(8).due, '2026-03-11');
  logs.push(row(11));
  assert.equal(status(11).due, '2026-03-18');
  logs.push(row(18, 1));
  assert.equal(status(18).due, '2026-04-01');
  logs.push(row(19, 0, 'a', true));
  assert.equal(status(19).repeated, false);
  assert.equal(status(19).due, '2026-03-20');
  assert.equal(pathPlan([row(7), row(8)], 'Starting', noon(8)).items[0].repeated, false);
});
test('Two difficult days make room for a different sound without dropping the review', () => {
  const plan = pathPlan([row(7, 0, 'a', true), row(8, 1, 'a', true)], 'Starting', noon(9));
  assert.equal(plan.next.lesson.id, 'i');
  assert.equal(plan.items[0].ready, true);
});
test('Future work and unrelated activities cannot influence the plan', () => {
  const plan = pathPlan([row(10), { ...row(7), activity: 'builder' }], 'Starting', noon(8));
  assert.equal(plan.items[0].days, 0);
  assert.equal(
    pathPlan(
      lessons.map((u) => row(7, 0, u.id)),
      'Starting',
      noon(7),
    ).waiting,
    true,
  );
});
test('Unfinished work survives copy, stays with its reader and preserves hints', () => {
  const data = createDefaultData();
  data.readers.push({ ...data.readers[0], id: 'other' });
  data.readers[0].path = { ...beginLesson('sh', 0), step: 'spell', tiles: ['sh', 'i'], help: true };
  data.practices = [row(7)];
  assert(validateAppData(data));
  const copy = copyAppData(data);
  assert.deepEqual(copy, data);
  copy.readers[0].path!.tiles.pop();
  assert.equal(data.readers[0].path.tiles.length, 2);
  assert.equal(copy.readers[1].path, undefined);
});
test('Bad lesson drafts cannot cause an out-of-bounds content lookup', () => {
  for (const bad of [
    { unit: 'missing' },
    { form: 2 },
    { step: 'read' },
    { help: 3 },
    { tiles: ['p'] },
    { step: 'spell', tiles: ['<script>'] },
  ]) {
    assert.equal(isDraft({ ...beginLesson('ee', 0), ...bad }), false);
  }
});
test('Paper observations are optional, per reader, replaceable and separate from scores', () => {
  const d = createDefaultData();
  d.readers.push({ ...d.readers[0], id: 'other' });
  let notes = setNote(undefined, 'sh', false, noon(7));
  notes = setNote(notes, 'sh', true, noon(8));
  d.readers[0].paper = notes;
  assert(validateAppData(d));
  assert.equal(notes.length, 1);
  assert.equal(notes[0].date, '2026-03-08');
  assert.equal(copyAppData(d).readers[0].paper![0].independent, true);
  assert.equal(copyAppData(d).readers[1].paper, undefined);
  assert.equal(d.practices!.length, 0);
  assert.equal(setNote(notes, 'sh').length, 0);
  assert(!validNotes([...notes, ...notes]));
  assert(!validNotes([{ ...notes[0], unit: 'unknown' }]));
});
test('The matching printable pack ships with every lesson plus three guide pages', () => {
  const pdf = readFileSync('public/Sprout-Reading-at-home.pdf', 'latin1');
  assert.ok(pdf.startsWith('%PDF'));
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g)?.length, lessons.length + 3);
});
