import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { BASE, copyChoices, inScope, isLanguage, languageOf, languages, offered, validChoices, type LanguageChoices } from '../src/languages.ts';
import type { AppData, PracticeResult, Reader, SavedWord, Session } from '../src/types.ts';

type Cell = { language: string; capability: string; status: string; scope: string };
const matrix = JSON.parse(fs.readFileSync(new URL('../docs/audit/audit-matrix.json', import.meta.url), 'utf8')) as
  { languages: { code: string; scope: string }[]; capabilities: { key: string }[]; cells: Cell[] };

const session: Session = { id: 's1', readerId: 'reader-1', storyId: 'the-red-kite', completedAt: '2026-12-26T15:00:00.000Z', seconds: 90, correct: 2, total: 3, answers: [0, 1, 2], usedListening: false };
const word: SavedWord = { readerId: 'reader-1', storyId: 'the-red-kite', word: 'gust', definition: 'A quick wind.', hint: 'A gust took it.', mastered: false };
const round: PracticeResult = { id: 'p1', readerId: 'reader-1', activity: 'sight', correct: 4, total: 5, completedAt: '2026-12-26T15:05:00.000Z' };
const choices: LanguageChoices = { reading: 'es', screen: 'ht', report: 'en', home: 'zh-Hant' };

function save(reader: Partial<Reader> = {}, extra: { session?: object; word?: object; round?: object } = {}): AppData {
  const data = createDefaultData();
  Object.assign(data.readers[0], structuredClone(reader));
  data.sessions = [{ ...session, ...extra.session } as Session];
  data.words = [{ ...word, ...extra.word } as SavedWord];
  data.practices = [{ ...round, ...extra.round } as PracticeResult];
  return data;
}

test('the registry holds the ten required languages, each under its own name', () => {
  assert.deepEqual([...new Set(languages.map(item => item.row))], matrix.languages.map(item => item.code));
  assert.equal(new Set(languages.map(item => item.code)).size, languages.length);
  for (const { code, name, own, script } of languages) assert.ok(name.trim() && own.trim() && script.trim(), code);
  assert.deepEqual(languages.filter(item => item.rtl).map(item => item.code), ['ar']);
  assert.deepEqual(languages.filter(item => item.row === 'zh').map(item => item.code), ['zh-Hans', 'zh-Hant']);
  assert.equal(languageOf().code, BASE);
  assert.equal(languageOf('vi').own, 'Tiếng Việt');
  for (const value of ['EN', 'zh', 'en-US', '', 4, null, undefined]) assert.equal(isLanguage(value), false, String(value));
});

test('a language is offered only when every capability in its matrix row is complete', () => {
  assert.equal(offered[0], BASE, 'English is the language Sprout teaches today.');
  for (const code of offered) assert.ok(inScope(code), `${code} is deferred by the owner and cannot be offered.`);
  for (const code of offered.filter(item => item !== BASE)) {
    const row = languageOf(code).row;
    const open = matrix.cells.filter(cell => cell.language === row && cell.status !== 'COMPLETE').map(cell => cell.capability);
    assert.equal(matrix.cells.filter(cell => cell.language === row).length, matrix.capabilities.length, code);
    assert.deepEqual(open, [], `${code} is offered, but these are not complete in docs/audit/audit-matrix.json: ${open.join(', ')}`);
  }
});

test('language choices and the language of a result survive a save, each as its own copy', () => {
  const data = save({ languages: choices }, { session: { language: 'es' }, word: { language: 'es' }, round: { language: 'ar' } });
  assert.ok(validateAppData(data));
  const copy = copyAppData(JSON.parse(JSON.stringify(data)));
  assert.deepEqual(copy, data);
  copy.readers[0].languages!.reading = 'fr';
  assert.equal(data.readers[0].languages!.reading, 'es');
  assert.deepEqual(copyChoices({ reading: 'pt' }), { reading: 'pt' });
});

test('older saves gain no language field until a screen writes one', () => {
  const data = save();
  assert.ok(validateAppData(data));
  const copy = copyAppData(data);
  assert.deepEqual(copy, data);
  assert.equal('languages' in copy.readers[0], false);
  for (const record of [copy.sessions[0], copy.words[0], copy.practices![0]]) assert.equal('language' in record, false);
});

test('an unknown language is refused instead of quietly repaired', () => {
  for (const value of [null, 'es', [], ['es'], { reading: 'xx' }, { screen: 'EN' }, { report: 4 }, { home: null }, { reading: 'zh' }])
    assert.equal(validateAppData(save({ languages: value as never })), false, JSON.stringify(value));
  for (const language of ['xx', 'EN', 'zh', '', 4, null]) {
    assert.equal(validateAppData(save({}, { session: { language } })), false, 'session ' + language);
    assert.equal(validateAppData(save({}, { word: { language } })), false, 'word ' + language);
    assert.equal(validateAppData(save({}, { round: { language } })), false, 'round ' + language);
  }
  for (const { code } of languages) assert.ok(validateAppData(save({ languages: { reading: code } }, { session: { language: code } })), code);
  assert.ok(validChoices({}));
});

test('extra keys inside the choices never reach the saved copy', () => {
  const data = save({ languages: { ...choices, heard: 'hola' } as never });
  assert.ok(validateAppData(data));
  assert.doesNotMatch(JSON.stringify(copyAppData(data)), /heard|hola/);
});

test('English and Spanish are in scope now, and the other eight are kept for later', () => {
  assert.deepEqual(languages.filter(item => item.scope === 'current').map(item => item.code), ['en', 'es']);
  assert.deepEqual(matrix.languages.filter(item => item.scope === 'current').map(item => item.code), ['en', 'es']);
  assert.equal(languages.filter(item => item.scope === 'future').length, 9, 'Eight languages, with two Chinese scripts.');
  // A deferred language is still a valid saved choice, so nothing a family saved is lost when it returns.
  assert.ok(validateAppData(save({ languages: { reading: 'ht', home: 'pt' } }, { session: { language: 'fr' } })));
  for (const cell of matrix.cells) assert.equal(cell.scope, ['en', 'es'].includes(cell.language) ? 'current' : 'future', cell.language);
});
