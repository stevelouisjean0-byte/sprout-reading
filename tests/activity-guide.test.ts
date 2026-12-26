import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { activityGuide, activityIds, homeLine, learningLine, shown, SPANISH_REVIEWED } from '../src/activity-guide.ts';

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

test('no line judges a reader, and the five activities without a worked example are named', () => {
  const all = activityIds.flatMap(id => [...Object.values(activityGuide[id].learning), ...Object.values(activityGuide[id].home)]).join(' ');
  assert.doesNotMatch(all, /\b(wrong|mistakes?|incorrect|behind|struggl\w*|fail\w*|too slow|hard|difícil|error(es)?|equivoc\w*|fall[aóo]\w*|atrasad\w*)\b/i);
  assert.deepEqual(activityIds.filter(id => !activityGuide[id].example), ['questions', 'tens', 'patterns', 'sums', 'review']);
});
