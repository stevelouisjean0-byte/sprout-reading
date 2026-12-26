import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { activityGuide, activityIds, exampleFor, homeLine, learningLine, shown, SPANISH_REVIEWED, workedExamples } from '../src/activity-guide.ts';

const source = (name: string) => fs.readFileSync(new URL('../src/' + name, import.meta.url), 'utf8');

test('all eighteen activities say what is learned and give a next step, in English and in Spanish', () => {
  assert.equal(activityIds.length, 18);
  for (const id of activityIds) {
    const { title, learning, home } = activityGuide[id];
    for (const part of [title, learning, home]) for (const language of ['en', 'es'] as const) assert.ok(part[language].trim(), `${id} ${language}`);
    assert.match(learning.en, /^You are learning /, id);
    assert.match(learning.es, /^Estás aprendiendo /, id);
    assert.ok(learning.en.length <= 90 && learning.es.length <= 100, id + ' stays one short line');
  }
});

test('a Spanish line is never an English line, so English cannot stand in for it unnoticed', () => {
  const english = new Set(activityIds.flatMap(id => [activityGuide[id].title.en, activityGuide[id].learning.en, activityGuide[id].home.en]));
  for (const id of activityIds) {
    // "Sight words" and its like are translated too. No field is left as its English text.
    for (const part of ['title', 'learning', 'home'] as const) assert.ok(!english.has(activityGuide[id][part].es), `${id} ${part} is still in English`);
    assert.doesNotMatch(activityGuide[id].learning.es + activityGuide[id].home.es, /\b(the|you|your|and|words?|learning)\b/i, id);
  }
});

test('Spanish lines stay hidden until a fluent reviewer signs off, and nothing English is shown in their place', () => {
  assert.equal(SPANISH_REVIEWED, false, 'Turn this on only with a recorded fluent review.');
  assert.ok(shown('en'));
  assert.equal(shown('es'), SPANISH_REVIEWED);
  for (const id of activityIds) {
    assert.equal(learningLine(id), activityGuide[id].learning.en);
    assert.equal(learningLine(id, 'es'), undefined, id);
    assert.equal(homeLine(id, 'es'), undefined, id);
  }
  // The two start pages pass their own language, and the screens read lines only through the gate.
  assert.match(source('Workshop.tsx'), /<LearningGoal id=\{topic\} language=\{es \? 'es' : 'en'\} \/>/);
  assert.doesNotMatch(source('LearningGoal.tsx'), /\.learning\[|\.home\[|\.learning\.e[ns]|\.home\.e[ns]/);
});

test('no line judges a reader, and every activity now has a worked example', () => {
  const examples = Object.values(workedExamples).flatMap(example => [...Object.values(example.show), ...Object.values(example.why)]);
  const all = [...activityIds.flatMap(id => [...Object.values(activityGuide[id].learning), ...Object.values(activityGuide[id].home)]), ...examples].join(' ');
  assert.doesNotMatch(all, /\b(wrong|mistakes?|incorrect|behind|struggl\w*|fail\w*|too slow|hard|difícil|error(es)?|equivoc\w*|fall[aóo]\w*|atrasad\w*)\b/i);
  assert.deepEqual(activityIds.filter(id => !activityGuide[id].example), []);
  assert.deepEqual(Object.keys(workedExamples), ['questions', 'tens', 'patterns', 'sums', 'review']);
});

test('a worked example is shown in English, held back in Spanish, and gives no round answer away', async () => {
  for (const id of ['questions', 'tens', 'patterns', 'sums', 'review'] as const) {
    const example = exampleFor(id, 'en');
    assert.ok(example?.show.trim() && example.why.trim(), id);
    assert.equal(exampleFor(id, 'es'), SPANISH_REVIEWED ? exampleFor(id, 'es') : undefined, `${id} waits for a fluent review`);
    for (const language of ['en', 'es'] as const) assert.ok(workedExamples[id]![language === 'en' ? 'show' : 'why'][language].trim());
  }
  assert.equal(exampleFor('alphabet', 'en'), undefined, 'An activity with its own example gets none from here.');
  // The number rounds never ask the example's own sum or pattern, and never show a full frame alone.
  const { activities } = await import('../src/growth.ts');
  const sums = activities('sums').map(q => q.display), patterns = activities('patterns').map(q => q.display);
  assert.equal(sums.length, 10); assert.equal(patterns.length, 10);
  assert.ok(!sums.includes('2 + 2 = ?'), 'Add to 10 does not ask 2 + 2.');
  assert.ok(!patterns.includes(['2', '4', '6', '?'].join('   ')), 'Number patterns does not ask 2, 4, 6.');
  assert.ok(!activities('tens').some(q => q.answer === '10'), 'Count to 20 never asks for 10 alone.');
});
