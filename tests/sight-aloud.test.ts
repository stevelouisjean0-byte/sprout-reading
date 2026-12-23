import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { copyAppData, createDefaultData, validateAppData } from '../src/data-schema.ts';
import { buildLearningPlan, getWeeklySummary } from '../src/learning-plan.ts';
import { lessons } from '../src/games.ts';
import { garden } from '../src/growth.ts';
import { AFTER_MS, FIRST_MS, listenForWord, saidWord } from '../src/sight-aloud.ts';
import { addSightSet, everySightWord, MAX_SIGHT_SETS, nextSightSet, printed, SET_SIZE, sightWords, validSightSets, type SightSet } from '../src/sight-sets.ts';
import { balance, collectStars } from '../src/stars.ts';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const hears = (card: string, ...guesses: string[]) => { const ear = listenForWord(card); ear.resume(0); ear.hear(guesses, true, 500); return ear.view().at < 0; };

test('every set has five recorded words, and no word is in two sets', () => {
  const rows = JSON.parse(read('src/practice-timings.json')) as [string][];
  const recorded = new Set(rows.map(row => row[0]).filter(key => !/\s/.test(key) && !/^[A-Z]$/.test(key)).map(key => key.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '')));
  const words = Object.values(sightWords).flat();
  assert.equal(new Set(words).size, words.length);
  for (const list of Object.values(sightWords)) assert.equal(list.length % SET_SIZE, 0);
  for (const word of words) { assert.match(word, /^[a-z]{1,20}$/); assert.ok(recorded.has(word), word); }
  assert.deepEqual(sightWords.Starting.slice(0, 30), lessons('sight', [], 'Starting').map(item => item.word.toLowerCase()));
  assert.equal(printed('i') + printed('it'), 'Iit');
});

test('family and community pronunciations count', () => {
  for (const pair of 'the:da the:duh this:dis that:dat they:dey they:day them:dem then:den these:dese those:dose there:dere there:dare with:wif with:wit three:tree three:free think:tink think:sink both:bof ask:ax ask:aks for:fo four:foe her:huh your:yo get:git little:lil because:cuz just:jus fast:fass cold:coal best:bess help:hep yellow:yeller sleep:esleep very:berry going:goin was:wuz'.split(' ')) {
    const [card, heard] = pair.split(':');
    assert.ok(saidWord(card, heard), pair);
  }
  for (const pair of 'to:two two:too i:eye see:sea know:no there:their here:hear four:for read:red right:write by:buy its:it’s'.split(' ')) assert.ok(hears(pair.split(':')[0], pair.split(':')[1]), pair);
});

test('another common word is never confirmed, and never called wrong', () => {
  for (const pair of 'was:saw saw:was on:no the:they they:the where:were were:where when:then went:want of:for from:for who:how he:she my:me in:on is:it big:dig dog:god'.split(' ')) {
    const [card, heard] = pair.split(':');
    assert.equal(hears(card, heard), false, pair);
  }
  const ear = listenForWord('was');
  ear.resume(0); ear.hear(['saw'], true, 400);
  assert.deepEqual([ear.view().at, ear.view().marked, ear.practice()], [0, [], []]);
});

test('any of the device’s guesses can confirm a word, alone or at the end of a phrase', () => {
  assert.ok(hears('the', 'duck', 'the'));
  assert.ok(hears('into', 'in to'));
  assert.ok(hears('look', 'um look'));
  // Devices often write a number for a word.
  for (const pair of ['two:2', 'to:2', 'for:4', 'four:4', 'one:1', 'three:3', 'ten:10', 'first:1st']) assert.ok(hears(pair.split(':')[0], pair.split(':')[1]), pair);
  assert.equal(hears('look', 'look over there at the big red bus'), false);
  assert.equal(hears('look', '', '   ', '…'), false);
});

test('listening ends by itself: after a quiet start, or soon after a try', () => {
  const quiet = listenForWord('they');
  quiet.resume(1_000);
  assert.equal(quiet.look(1_000), 1_000 + FIRST_MS);
  assert.equal(quiet.look(1_000 + FIRST_MS), 0);
  const tried = listenForWord('they');
  tried.resume(0); tried.hear(['um'], false, 2_000);
  assert.equal(tried.look(2_000), 2_000 + AFTER_MS);
  tried.hear(['they'], false, 3_000);
  assert.equal(tried.view().at, -1);
  tried.resume(9_000);
  assert.equal(tried.view().at, -1, 'a confirmed word stays confirmed');
});

test('sets come in order, stay in the reader’s group and repeat only when all are finished', () => {
  for (const level of ['Starting', 'Growing', 'Stretching'] as const) {
    let finished: SightSet[] | undefined;
    const seen: string[] = [], count = sightWords[level].length / SET_SIZE;
    for (let i = 0; i < count; i++) {
      const set = nextSightSet(level, finished);
      assert.deepEqual(set, sightWords[level].slice(i * SET_SIZE, (i + 1) * SET_SIZE));
      seen.push(...set);
      finished = addSightSet(finished, set, new Date(2026, 0, 1 + i));
    }
    assert.deepEqual(seen, sightWords[level]);
    assert.deepEqual(nextSightSet(level, finished), seen.slice(0, SET_SIZE));
    finished = addSightSet(finished, seen.slice(0, SET_SIZE), new Date(2026, 5, 1));
    assert.deepEqual(nextSightSet(level, finished), seen.slice(SET_SIZE, SET_SIZE * 2));
  }
});

test('finishing a set earns a star for each word, and a repeat adds none', () => {
  const start = createDefaultData();
  const finish = (data: typeof start) => collectStars({ ...data, readers: data.readers.map((r, i) => i ? r : { ...r, sightSets: addSightSet(r.sightSets, nextSightSet('Starting', undefined)) }) });
  const once = finish(start);
  assert.equal(balance(once.readers[0].stars), SET_SIZE);
  assert.deepEqual(once.readers[0].stars!.words, sightWords.Starting.slice(0, SET_SIZE));
  assert.equal(balance(finish(once).readers[0].stars), SET_SIZE);
});

test('the saved record holds words and a time, survives a reload and stops at its limit', () => {
  let sets: SightSet[] | undefined;
  for (let i = 0; i < MAX_SIGHT_SETS + 3; i++) sets = addSightSet(sets, sightWords.Growing.slice(0, 5));
  assert.equal(sets!.length, MAX_SIGHT_SETS);
  assert.ok(validSightSets(sets));
  assert.deepEqual(Object.keys(sets![0]).sort(), ['completedAt', 'words']);
  const data = createDefaultData();
  data.readers[0].sightSets = sets!.slice(0, 2);
  assert.ok(validateAppData(data));
  assert.deepEqual(copyAppData(JSON.parse(JSON.stringify(data))).readers[0].sightSets, sets!.slice(0, 2));
});

test('sight sets change no plan, week, garden or question score', () => {
  const plain = createDefaultData(), read = createDefaultData();
  read.readers[0].sightSets = addSightSet(undefined, sightWords.Starting.slice(0, 5));
  const facts = (data: typeof plain) => JSON.stringify([buildLearningPlan([], 'Starting', data.sessions, data.practices ?? []), getWeeklySummary(data.sessions, 0), garden(data.sessions, data.practices ?? [], data.words, 0)]);
  assert.equal(facts(read), facts(plain));
});

test('the game offers equal choices, opens no microphone by itself and shows no score', () => {
  const screen = read('src/SightAloud.tsx'), app = read('App.tsx');
  assert.match(app, /aloud&&<SightAloudCard/);
  assert.match(app, /const aloud=readsAloud\(reader,data\.settings\);/);
  assert.equal(screen.match(/voice\.start\(/g)?.length, 1);
  assert.match(screen, /listeningAllowed\(Platform\.OS\) && listensOnDevice\(\)/);
  const visible = [...screen.matchAll(/>([^<>{}]+)<|'([^'\n]{8,})'|"([^"\n]{8,})"/g)].map(match => match[1] ?? match[2] ?? match[3]).join(' ');
  assert.doesNotMatch(visible, /\b(wrong|incorrect|error|failed|missed|sorry|accuracy|percent|score|of 5|out of)\b|%/i);
  const calls = read('src/listening-state.ts') + read('src/sight-aloud.ts') + screen;
  assert.doesNotMatch(calls, /AsyncStorage|localStorage|fetch\(|console\./);
  assert.ok(everySightWord.size >= 190);
});
