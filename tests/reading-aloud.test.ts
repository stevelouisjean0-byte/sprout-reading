import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { answers, APP_VERSION, grownUpQuestion, pages } from '../src/about.ts';
import { createDefaultData } from '../src/data-schema.ts';
import { approval, readsAloud } from '../src/reading-aloud.ts';

const source = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('reading out loud waits for a grown-up, and the choice for one reader comes first', () => {
  const fresh = createDefaultData();
  assert.equal(readsAloud(fresh.readers[0], fresh.settings), false, 'a new family starts with the microphone off');
  const on = { voiceEnabled: true }, off = { voiceEnabled: false };
  assert.equal(readsAloud({}, on), true, 'listening was already turned on for the whole device');
  assert.equal(readsAloud({ readWithMe: false }, on), false);
  assert.equal(readsAloud({ readWithMe: true }, off), true);
});

test('every story page has a microphone button in every state a phone can be in', () => {
  const page = source('src/ReaderScreen.tsx');
  // On, or waiting for a grown-up: the turn switch, or one button when a family story has no recording.
  assert.match(page, /const offer = canAsk && !together && showListening;/);
  assert.match(page, /\{\(together \|\| offer\) && !!recording && <View[^>]*><TurnSwitch /);
  assert.match(page, /\{offer && !recording && <ReaderControl label="I read" icon="mic"/);
  assert.match(page, /\{readerTurn && <ReaderControl label=/);
  // A phone that cannot listen by itself keeps the earlier button.
  assert.match(page, /\{showListening && !together && !offer && <ReaderControl label=/);
  assert.match(source('App.tsx'), /withMe=\{aloud&&listensOnDevice\(\)\} canAsk=\{!aloud&&listensOnDevice\(\)\}/);
});

test('turning the microphone on always asks for the PIN and says where speech goes', () => {
  const app = source('App.tsx');
  const gate = app.slice(app.indexOf("{parentGate==='listening'&&<ParentGate"), app.indexOf("{parentGate==='settings'&&<ParentGate"));
  assert.match(gate, /explainListening confirm=\{approval\(/);
  assert.doesNotMatch(gate, /open=|onSwitch|sendGrownUp/, 'the ten-minute switch never turns on a microphone or opens settings');
  assert.match(app, /setParentGate\(null\);\s+void askForMicrophone\(\);/, 'the device asks while the grown-up is there');
  const here = approval('Sunny', true), away = approval('Sunny', false);
  assert.match(here.title, /Sunny/);
  assert.match(here.description, /on this device only/);
  assert.match(here.description, /never records, saves or sends/);
  assert.match(away.description, /may process speech online/);
  assert.doesNotMatch(away.description, /only|never/);
});

test('the privacy policy and help are in the app, behind a question for grown-ups', () => {
  assert.match(source('src/ParentPanel.tsx'), /<AboutSprout\/>/);
  for (const { url } of Object.values(pages)) assert.match(url, /^https:\/\/sproutreadingai\.com\/[a-z]+$/);
  for (let i = 0; i < 400; i++) {
    const question = grownUpQuestion();
    const [a, b] = question.text.split(' × ').map(Number);
    assert.ok(a >= 6 && a <= 9 && b >= 6 && b <= 9);
    assert.equal(question.answer, a * b);
    assert.equal(answers(question, String(a * b)), true);
    for (const typed of ['', ' ', '0', String(a * b + 1), 'x', String(a + b)]) assert.equal(answers(question, typed), false, typed);
  }
  assert.equal(grownUpQuestion(() => .9999).text, '9 × 9');
  const about = source('src/AboutSprout.tsx');
  assert.ok(about.indexOf('if (!answers(question, typed))') < about.indexOf('Linking.openURL(url)'), 'the answer is checked first');
  // No other screen may leave the app. The device settings button is not a web page.
  const files = ['App.tsx', ...readdirSync(new URL('../src/', import.meta.url)).filter(name => /\.tsx?$/.test(name)).map(name => 'src/' + name)];
  for (const file of files) if (file !== 'src/AboutSprout.tsx') assert.doesNotMatch(source(file), /openURL\(|window\.location\s*=|location\.href\s*=/, file);
});

test('the version a grown-up sees is the version in the store', () => {
  assert.equal(APP_VERSION, JSON.parse(source('app.json')).expo.version);
  assert.match(source('src/ParentPanel.tsx'), /Version \{APP_VERSION\}/);
});
