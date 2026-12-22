import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { lessons, spelling } from '../src/word-path.ts';
import { carrySentences } from '../src/carry-sentences.ts';
import { carryWords } from '../src/carry-words.ts';

test('every spelling prompt has its own example and retired prompts leave no stray text', () => {
  const words = new Set(Object.values(carryWords).flatMap(group => group.spell));
  assert.deepEqual(new Set(Object.keys(carrySentences)), words);
  assert.equal(new Set(Object.values(carrySentences)).size, words.size);
});

test('each spoken example is one short sentence with one clear spelling target', () => {
  for (const { read, spell } of Object.values(carryWords)) {
    const prompts = new Set([...read, ...spell]);
    for (const target of spell) {
      const sentence = carrySentences[target];
      assert.match(sentence, /^[A-Z][a-zA-Z ’']+[.!?]$/u, target);
      const words = sentence.slice(0, -1).toLowerCase().split(' ');
      assert.ok(words.length <= 10 && words.every(Boolean), sentence);
      assert.deepEqual(words.filter(word => prompts.has(word)), [target], sentence);
      assert.doesNotMatch(sentence, /\b(wrong|failed|behind)\b/i);
    }
  }
});

test('the specialist review sheet matches every prompt and example in this build', () => {
  const rows = readFileSync('docs/PAPER-CHECK.md', 'utf8').split(/\r?\n/);
  for (const lesson of lessons) {
    const { read, spell } = carryWords[lesson.id];
    const prompts = [lesson.title, read.join(', '), spell.join(', '), spelling(lesson.extra)];
    assert.ok(rows.includes('| ' + prompts.join(' | ') + ' |'), lesson.title);
    for (const word of spell) {
      assert.ok(rows.includes('| ' + [lesson.title, word, carrySentences[word]].join(' | ') + ' |'), word);
    }
  }
});
