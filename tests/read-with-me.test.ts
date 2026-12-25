import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { normalize, tokenize } from '../src/reading-engine.ts';
import { PAUSE_MS, QUIET_MS, readWithMe, SILENT_MS, storyNames } from '../src/read-with-me.ts';

type Follow = ReturnType<typeof readWithMe>;
const page = 'The big brown horse ran to the old barn. It was a long way home.';
const src = new URL('../src/', import.meta.url);
const stories: { id: string; paragraphs: string[] }[] = readdirSync(src).filter(f => /^stories.*\.json$/.test(f))
  .flatMap(f => JSON.parse(readFileSync(new URL(f, src), 'utf8')));

/** A stand-in for the phone. Newer iPhones start a fresh phrase after a breath. Older ones repeat everything. */
function device(follow: Follow, start = 1000, pace = 350) {
  let now = start;
  let all = '';
  follow.resume(now);
  return {
    get now() { return now; },
    say(text: string, { older = false, end = true } = {}) {
      const words = text.split(' ');
      const before = older && all ? all + ' ' : '';
      words.forEach((_, i) => {
        now += pace;
        follow.hear([before + words.slice(0, i + 1).join(' ')], false, now);
        follow.look(now);
      });
      all = before + text;
      if (end && !older) { now += 400; follow.hear([text], true, now); }
      return this;
    },
    wait(ms: number) {
      const until = now + ms;
      while (now < until) {
        const next = follow.look(now);
        if (!next) break;
        now = Math.min(until, Math.max(next, now + 1));
      }
      follow.look(now);
      return this;
    },
  };
}
const words = (follow: Follow) => follow.practice().map(item => item.word + ':' + item.why).join(' ');

test('the place follows the voice one word at a time on newer and older phones', () => {
  for (const older of [false, true]) {
    const follow = readWithMe(page);
    assert.deepEqual(follow.view(), { at: 0, done: 0, marked: [], missed: [], waiting: false, started: false, silent: false });
    const phone = device(follow);
    phone.say('the big', { older });
    assert.equal(follow.view().at, 2);
    phone.say('brown horse ran', { older });
    assert.equal(follow.view().at, 5);
    phone.say('to the old barn', { older }).say('it was a long way home', { older });
    assert.deepEqual(follow.view(), { at: -1, done: 15, marked: [], missed: [], waiting: false, started: true, silent: false });
    assert.deepEqual(follow.practice(), []);
  }
});

test('every page of every story can be read straight through with nothing collected', () => {
  let pages = 0;
  for (const story of stories) {
    const names = storyNames(story.paragraphs);
    for (const text of story.paragraphs) for (const older of [false, true]) {
      const follow = readWithMe(text, names);
      const phone = device(follow);
      // Breathe at each sentence, the way a reader does.
      for (const line of text.split(/(?<=[.!?]["”’]?)\s+/u)) {
        const spokenLine = tokenize(line.replace(/[-–—]/gu, ' ')).map(w => w.replace(/[^\p{L}\p{N}'’]/gu, '').toLowerCase()).filter(Boolean).join(' ');
        if (spokenLine) phone.say(spokenLine, { older }).wait(700);
      }
      assert.equal(follow.view().at, -1, story.id + ': ' + text);
      assert.deepEqual(follow.practice(), [], story.id);
      pages++;
    }
  }
  assert.ok(pages > 600, String(pages));
});

test('a skipped word is collected only after the child reads on', () => {
  const follow = readWithMe(page);
  const phone = device(follow);
  phone.say('the big horse', { end: false });
  assert.deepEqual(follow.view().marked, []);
  phone.say('the big horse ran', { end: false }).wait(1300);
  assert.equal(follow.view().at, 5);
  assert.deepEqual(follow.view().marked, [2]);
  assert.equal(words(follow), 'brown:skipped');
});

test('another word in its place is collected, without keeping the word that was heard', () => {
  const follow = readWithMe(page);
  device(follow).say('the big brown house ran to');
  assert.equal(words(follow), 'horse:changed');
  assert.equal(follow.view().at, 6);
  assert.doesNotMatch(JSON.stringify([follow.view(), follow.practice()]), /house/);
});

test('fixing a word, right away or by going back, clears it', () => {
  const now = readWithMe(page);
  device(now).say('the big brown house horse ran to the');
  assert.equal(words(now), '');
  const later = readWithMe(page);
  const phone = device(later);
  phone.say('the big brown house ran to');
  assert.equal(words(later), 'horse:changed');
  phone.say('horse the horse ran to the old barn');
  assert.equal(words(later), '');
  assert.deepEqual(later.view().marked, []);
  assert.equal(later.view().at, 9);
});

test('a long quiet moment inside a sentence offers the next word, but a breath does not', () => {
  const follow = readWithMe(page);
  const phone = device(follow);
  phone.say('the big').wait(PAUSE_MS - 900);
  assert.equal(follow.view().waiting, false);
  phone.wait(1000);
  assert.equal(follow.view().waiting, true);
  assert.equal(words(follow), 'brown:paused');
  // Reading it after the pause clears the mark. The reader worked it out.
  phone.say('brown horse');
  assert.deepEqual([follow.view().waiting, words(follow)], [false, '']);

  // Between sentences, before the first word and after the last one, quiet means nothing.
  const between = readWithMe(page);
  device(between).say('the big brown horse ran to the old barn').wait(PAUSE_MS + 2000);
  assert.deepEqual([between.view().waiting, words(between)], [false, '']);
  const before = readWithMe(page);
  device(before).wait(PAUSE_MS + 2000);
  assert.deepEqual([before.view().started, words(before)], [false, '']);
  const last = readWithMe(page);
  device(last).say('the big brown horse ran to the old barn it was a long way').wait(PAUSE_MS + 2000);
  assert.equal(words(last), '');
});

test('trying a word out loud is never treated as a pause', () => {
  const follow = readWithMe(page);
  device(follow).say('the big brown uh hmm helicopter').wait(PAUSE_MS + 2000);
  assert.deepEqual([follow.view().at, follow.view().waiting, words(follow)], [3, false, '']);
});

test('a small word before a hard one passes the pause to the hard one', () => {
  const follow = readWithMe('We went to the meadow after lunch.');
  device(follow).say('we went to').wait(PAUSE_MS + 100);
  assert.equal(words(follow), 'meadow:paused');
});

test('small words, names, lost lines and clipped starts are never collected', () => {
  const small = readWithMe(page);
  device(small).say('big brown horse ran old barn it was long way home');
  assert.equal(words(small), '');
  assert.equal(small.view().at, -1);

  const story = ['Mia and Niko found a kite.', 'Then Mia called Niko over.'];
  const names = storyNames(story);
  assert.deepEqual([...names].sort(), ['mia', 'niko']);
  const named = readWithMe(story[1], names);
  device(named).say('then meal called necklace over');
  assert.equal(words(named), '');

  const line = readWithMe('One red bird sat. Two green frogs sang loudly there. Three small mice ran under our porch steps.');
  device(line).say('one red bird sat').say('three small mice ran under our porch');
  assert.equal(words(line), '');
  assert.equal(line.view().at, 17);

  const clipped = readWithMe(page);
  const phone = device(clipped);
  phone.say('brown horse ran');
  assert.equal(words(clipped), '');
  clipped.resume(phone.now);
  phone.say('barn it was a long');
  assert.equal(words(clipped), '');
});

test('hearing a word first means it is not collected as skipped or changed', () => {
  const follow = readWithMe(page);
  const phone = device(follow);
  phone.say('the big');
  follow.helped(2);
  follow.resume(phone.now);
  phone.say('horse ran to the');
  assert.equal(words(follow), '');
  // A pause the child already had stays on the list for a grown-up.
  const paused = readWithMe(page);
  device(paused).say('the big').wait(PAUSE_MS + 100);
  paused.helped(2);
  assert.equal(words(paused), 'brown:paused');
});

test('a microphone that hears nothing says so once, soon, and only before the first word', () => {
  assert.ok(SILENT_MS <= 8_000, 'a few seconds, not a long wait');
  const follow = readWithMe(page), phone = device(follow);
  phone.wait(SILENT_MS - 500);
  assert.equal(follow.view().silent, false);
  phone.wait(600);
  assert.deepEqual([follow.view().silent, words(follow)], [true, ''], 'nothing is collected from a quiet page');
  phone.say('the big');
  assert.deepEqual([follow.view().silent, follow.view().at], [false, 2]);
  phone.wait(SILENT_MS + 2000);
  assert.equal(follow.view().silent, false, 'a pause after reading is thinking time');
  const noise = readWithMe(page);
  device(noise).say('mommy look').wait(SILENT_MS + 1000);
  assert.equal(noise.view().silent, false, 'any voice shows that the microphone works');
  const again = readWithMe(page), second = device(again).wait(SILENT_MS + 100);
  again.resume(second.now);
  assert.equal(again.view().silent, false, 'a new try starts fresh');
});

test('the place moves along with a finger that points at each word', () => {
  const follow = readWithMe(page), phone = device(follow);
  for (const word of [1, 2, 3]) { follow.helped(word); assert.equal(follow.view().at, word); follow.resume(phone.now); }
  assert.deepEqual([follow.view().done, words(follow)], [3, '']);
  phone.say('horse ran to');
  assert.equal(follow.view().at, 6, 'and the voice carries on from there');
  follow.helped(12);
  assert.equal(follow.view().at, 6, 'a word much further on is only a question');
  follow.helped(1);
  assert.equal(follow.view().at, 6, 'an earlier word is only a question');
});

test('one stray word, chatter or noise cannot carry the place away', () => {
  const follow = readWithMe(page);
  const phone = device(follow);
  phone.say('the big').say('barn').say('mom can i have a snack please').say('the the the').say('was');
  assert.ok(follow.view().at <= 3, String(follow.view().at));
  assert.equal(words(follow), '');
  // A word the device takes back does not leave the place too far ahead.
  const changed = readWithMe(page);
  changed.resume(0);
  changed.hear(['the big brown horse ran to'], false, 10);
  changed.hear(['the big frown'], false, 20);
  assert.ok(changed.view().at <= 6);
});

test('any of the device’s guesses can confirm a word', () => {
  const follow = readWithMe(page);
  follow.resume(0);
  follow.hear(['the big brown force ran to', 'the big brown horse ran to', 'the pig brown horse ran two'], true, 2000);
  assert.deepEqual([follow.view().at, words(follow)], [6, '']);
});

test('numbers, hyphens, joined words and punctuation on their own line up', () => {
  for (const [text, said] of [
    ['Thirty-two warm-up laps — then rest.', '32 warm up laps then rest'],
    ['A sunflower grew by the bookcase.', 'a sun flower grew by the book case'],
    ['We ate ice cream at noon.', 'we ate icecream at noon'],
    ['It’s time. I don’t know the 3rd rule.', 'it is time i do not know the third rule'],
    ['“Go!” said Ana. “… Now?”', 'go said anna now'],
  ]) {
    const follow = readWithMe(text);
    device(follow).say(said);
    assert.deepEqual([follow.view().at, words(follow)], [-1, ''], text);
  }
});

test('a finished phrase sent twice does not move the reader through a repeated line', () => {
  const follow = readWithMe('Go, go, go! Go, go, go! We won.');
  follow.resume(0);
  follow.hear(['go go go'], true, 500);
  follow.hear(['go go go'], true, 510);
  assert.equal(follow.view().at, 3);
});

test('silence closes the microphone, and an empty or finished page is safe', () => {
  const follow = readWithMe(page);
  follow.resume(100);
  assert.equal(follow.look(100 + QUIET_MS - 1), 100 + QUIET_MS);
  assert.equal(follow.look(100 + QUIET_MS), 0);
  for (const text of ['', '…', '—  —']) {
    const empty = readWithMe(text);
    empty.resume(0);
    empty.hear(['hello there'], true, 10);
    empty.look(20);
    assert.equal(empty.view().at, -1);
    assert.deepEqual(empty.practice(), []);
  }
  const done = readWithMe('Up we go.');
  device(done).say('up we go').say('up we go again and again').wait(PAUSE_MS * 2);
  assert.deepEqual([done.view().at, words(done)], [-1, '']);
});

test('five hundred noisy readings never collect a word that was read, a name or a small word', () => {
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const chatter = 'um uh wait mommy look what hello banana purple seven the a'.split(' ');
  for (let round = 0; round < 500; round++) {
    const story = stories[Math.floor(random() * stories.length)];
    const names = storyNames(story.paragraphs);
    const text = story.paragraphs[Math.floor(random() * story.paragraphs.length)];
    const printed = tokenize(text.replace(/[-–—]/gu, ' ')).map(normalize).filter(Boolean);
    const said: string[] = [], dropped = new Set<string>();
    for (const word of printed) {
      const luck = random();
      if (luck < .06) { dropped.add(word); continue; }
      if (luck < .12) { dropped.add(word); said.push(chatter[Math.floor(random() * chatter.length)]); continue; }
      if (luck < .16) said.push(chatter[Math.floor(random() * chatter.length)]);
      if (luck < .20) said.push(word);
      said.push(word);
    }
    const follow = readWithMe(text, names);
    const phone = device(follow, 1000, 250);
    for (let i = 0; i < said.length; i += 7) phone.say(said.slice(i, i + 7).join(' '), { older: round % 2 === 0 });
    phone.wait(2000);
    for (const { word } of follow.practice()) {
      const key = normalize(word);
      assert.ok(dropped.has(key) || !printed.includes(key), `${word} was read: ${text}`);
      assert.ok(!names.has(key) && !['the', 'a', 'and', 'of', 'to'].includes(key), word);
    }
  }
});

test('a word missed just before the end of a page is still offered', () => {
  const follow = readWithMe('Rain fell on the quiet garden path.');
  const phone = device(follow, 1000, 120);
  phone.say('rain fell on the garden path', { end: false });
  assert.deepEqual([follow.view().at, words(follow)], [-1, 'quiet:skipped']);
});

test('a word turns red when another word is heard or nothing is recognized, and clears when it is read', () => {
  const text = 'Nico and his grandmother mend a bright red kite.', names = new Set(['nico']);
  const right = readWithMe(text, names);
  assert.deepEqual([right.view().at, right.view().missed], [0, []], 'it starts yellow');
  device(right).say('nico and his grandmother').wait(1500);
  assert.deepEqual([right.view().at, right.view().missed], [4, []], 'read well, it goes back to the page color');

  const other = readWithMe(text, names), phone = device(other);
  phone.say('table');
  assert.deepEqual([other.view().at, other.view().missed], [0, [0]], 'a name turns red too');
  phone.say('nico and his');
  assert.deepEqual([other.view().at, other.view().missed, words(other)], [3, [], '']);

  // The child reads on. The word stays red behind them, and a name is still never collected.
  const past = readWithMe(text, names);
  device(past).say('table and his grandmother mend').wait(1500);
  assert.deepEqual([past.view().missed, words(past)], [[0], '']);

  const quiet = readWithMe(text, names);
  device(quiet).say('nico and his').wait(PAUSE_MS + 200);
  assert.deepEqual(quiet.view().missed, [3], 'nothing was recognized');

  // Half of a word is not a miss, and tapping the word to hear it gives a fresh try.
  const part = readWithMe(text, names);
  part.resume(0);
  part.hear(['nico and his grand'], false, 1000); part.look(1300);
  assert.deepEqual(part.view().missed, []);
  other.helped(3);
  assert.deepEqual(other.view().missed, []);
});

test('the microphone opening again by itself keeps the place, the red words and the quiet clock', () => {
  const follow = readWithMe(page), phone = device(follow);
  assert.equal(follow.steady, true);
  phone.say('the big brown house ran to').wait(1500);
  const before = follow.view();
  follow.resume(phone.now + 4000, true);
  assert.deepEqual([follow.view().at, follow.view().missed], [before.at, before.missed]);
  assert.equal(follow.look(phone.now + QUIET_MS + 1), 0, 'opening again does not keep a silent room open for good');
});
