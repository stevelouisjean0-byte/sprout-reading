import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { answers, APP_VERSION, grownUpQuestion, pages } from '../src/about.ts';
import { createDefaultData } from '../src/data-schema.ts';
import { onlineApproval, readsAloud } from '../src/reading-aloud.ts';

const source = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('reading out loud is on from the first story, and a grown-up can turn it off for one reader', () => {
  const fresh = createDefaultData();
  assert.equal(readsAloud(fresh.readers[0]), true, 'a new family starts with the microphone on');
  assert.equal(readsAloud({ readWithMe: true }), true);
  assert.equal(readsAloud({ readWithMe: false }), false);
});

test('no PIN stands between a child and a microphone that keeps speech on the device', () => {
  const app = source('App.tsx'), page = source('src/ReaderScreen.tsx');
  assert.match(app, /withMe=\{aloud&&listensOnDevice\(\)\} online=\{aloud&&!listensOnDevice\(\)\}/);
  // The page can reach a grown-up's approval in one place only: a device that sends speech online.
  assert.match(page, /const older = online && showListening && !together;/);
  assert.match(page, /const canListen = older && settings\.voiceEnabled;/);
  assert.equal(page.match(/onAskToListen\(\)/g)?.length, 1);
  assert.match(page, /if \(!canListen\) onAskToListen\(\);/);
  assert.match(page, /\{older && <ReaderControl label=/);
  assert.doesNotMatch(page + source('src/SightAloud.tsx'), /ParentGate|parentLock|\bPIN\b/);
  // The device's own question comes before the first page, not over it.
  assert.match(page, /microphoneAccess\(\)\.then\(now => now === 'ask' \? askForMicrophone\(\) : now\)/);
  assert.match(page, /const waiting = suspended \|\| busy \|\| mic === 'asking';/);
});

test('a device that can only recognize speech online still waits for a grown-up and says so', () => {
  const app = source('App.tsx');
  const gate = app.slice(app.indexOf("{parentGate==='listening'&&<ParentGate"), app.indexOf("{parentGate==='settings'&&<ParentGate"));
  assert.match(gate, /intro=\{onlineIntro\} confirm=\{onlineApproval\}/);
  assert.doesNotMatch(gate, /open=|onSwitch|sendGrownUp/, 'the ten-minute switch never turns on a microphone or opens settings');
  assert.match(app, /setParentGate\(null\);\s+void askForMicrophone\(\);/, 'the device asks while the grown-up is there');
  assert.match(onlineApproval.description, /may process speech online/);
  assert.doesNotMatch(onlineApproval.description, /only|never/);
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
  const gate = source('src/GrownUpQuestion.tsx');
  assert.ok(gate.indexOf('if (!answers(question, typed))') < gate.indexOf('await pass()'), 'the answer is checked first');
  assert.match(source('src/AboutSprout.tsx'), /<GrownUpQuestion [^>]*pass=\{\(\) => open\(page\)\}/);
  // No other screen may leave the app. The device settings button is not a web page.
  const files = ['App.tsx', ...readdirSync(new URL('../src/', import.meta.url)).filter(name => /\.tsx?$/.test(name)).map(name => 'src/' + name)];
  for (const file of files) if (file !== 'src/GrownUpQuestion.tsx') assert.doesNotMatch(source(file), /openURL\(|window\.location\s*=|location\.href\s*=/, file);
});

test('the version a grown-up sees is the version in the store', () => {
  assert.equal(APP_VERSION, JSON.parse(source('app.json')).expo.version);
  assert.match(source('src/ParentPanel.tsx'), /Version \{APP_VERSION\}/);
});
