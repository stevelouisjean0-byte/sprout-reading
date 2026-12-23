import test from 'node:test';
import assert from 'node:assert/strict';
import { clipPlayer, type SoundPlayer } from '../src/clip-player.ts';
import type { Clip } from '../src/audio-plan.ts';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * A stand-in iPhone with the rules of expo-audio 58 (AudioModule.swift). A player that pauses asks for the sound session
 * to close 100 ms later. It stays open only if a player is playing by then, or one that has played still holds it.
 * Closing the session silences whatever plays, and that player does not start again by itself.
 */
function phone({ load = 20, starts = 60 } = {}) {
  let open = false;
  const holders = new Set<object>(), players = new Set<FakePlayer>(), heard: string[] = [];
  const close = () => { setTimeout(() => {
    if (!open || holders.size || [...players].some(player => player.sounding)) return;
    open = false;
    for (const player of players) player.cut();
  }, 100); };
  class FakePlayer implements SoundPlayer {
    muted = true; volume = 0; shouldCorrectPitch = false;
    isLoaded = false; sounding = false;
    private at = 0; private from = 0; private timer?: ReturnType<typeof setTimeout>;
    private source: string;
    constructor(source: string) { this.source = source; players.add(this); setTimeout(() => { this.isLoaded = true; }, load); }
    get currentTime() { return this.sounding ? this.at + (Date.now() - this.from) / 1000 : this.at; }
    setPlaybackRate() {}
    async seekTo(seconds: number) { await sleep(5); this.at = seconds; }
    play() {
      if (this.sounding || this.timer) return;
      open = true;
      // The device needs a moment between the request and the first sound.
      this.timer = setTimeout(() => {
        this.timer = undefined;
        if (!open) return;
        this.sounding = true; this.from = Date.now();
        heard.push(`${this.source}@${this.at}`);
      }, starts);
      holders.add(this);
    }
    cut() { clearTimeout(this.timer); this.timer = undefined; this.at = this.currentTime; this.sounding = false; }
    pause() { this.cut(); if (!holders.has(this)) close(); }
    remove() { this.cut(); players.delete(this); if (holders.delete(this)) close(); }
    addListener() { return { remove() {} }; }
  }
  return {
    heard, players,
    interrupt() { open = false; for (const player of players) player.cut(); },
    get open() { return open; },
    device: { open: async () => { open = true; }, wake: async () => { open = true; }, load: (source: number | string) => new FakePlayer(String(source)) },
  };
}
const clip = (source: string, start: number, seconds = .12): Clip => ({ source, start, end: start + seconds });
const run = (play: ReturnType<typeof clipPlayer>, clips: Clip[]) => new Promise<string>(resolve =>
  play(clips, .82, { position() {}, end: () => resolve('end'), fail: () => resolve('fail') }));

test('a direction and its word both play, one right after the other', async () => {
  const iphone = phone(), play = clipPlayer(iphone.device);
  assert.equal(await run(play, [clip('direction', 3.4), clip('mat', 20), clip('sat', 21)]), 'end');
  assert.deepEqual(iphone.heard, ['direction@3.4', 'mat@20', 'sat@21']);
});

test('the sound session stays open after a line, so the next tap is heard at once', async () => {
  const iphone = phone(), play = clipPlayer(iphone.device);
  await run(play, [clip('mat', 1)]);
  await sleep(160);
  assert.equal(iphone.open, true);
  for (const word of ['cap', 'pig', 'log']) assert.equal(await run(play, [clip(word, 1)]), 'end');
  assert.deepEqual(iphone.heard, ['mat@1', 'cap@1', 'pig@1', 'log@1']);
  assert.equal(iphone.players.size, 1, 'only the last player is kept');
});

test('a tap that interrupts a line is heard, however quickly it comes', async () => {
  for (const after of [0, 10, 40, 90, 110, 180]) {
    const iphone = phone(), play = clipPlayer(iphone.device);
    let ended = false;
    const stop = play([clip('question', 2, .5), clip('choices', 9, .5)], .82, { position() {}, end: () => { ended = true; }, fail: () => { ended = true; } });
    await sleep(100 + after);
    stop();
    assert.equal(await run(play, [clip('answer', 4)]), 'end', `after ${after} ms`);
    assert.equal(iphone.heard.at(-1), 'answer@4');
    await sleep(250);
    assert.equal(ended, false, 'a stopped line never reports an end');
    assert.ok(iphone.players.size <= 1);
  }
});

test('a line the device silences starts again by itself', async () => {
  const iphone = phone(), play = clipPlayer(iphone.device);
  const done = run(play, [clip('story', 1, .3)]);
  await sleep(140);
  iphone.interrupt();
  assert.equal(await done, 'end');
  assert.equal(iphone.heard.length, 2);
});

test('a recording that cannot play is given up, and the next one still works', async () => {
  const iphone = phone(), broken = { ...iphone.device, load: (source: number | string) => {
    const player = iphone.device.load(source);
    const silent: SoundPlayer['addListener'] = (_event, tell) => { setTimeout(() => tell({ error: 'no file' }), 5); return { remove() {} }; };
    return source === 'missing' ? Object.assign(player, { addListener: silent }) : player;
  } };
  const play = clipPlayer(broken);
  assert.equal(await run(play, [clip('missing', 1)]), 'fail');
  assert.equal(await run(play, [clip('mat', 1)]), 'end');
});

test('the words light up in time with the recording', async () => {
  const iphone = phone(), play = clipPlayer(iphone.device), seen: number[] = [];
  await new Promise<void>(resolve => play([{ source: 'page', start: 1, end: 1.4, cues: [{ time: 1, char: 0 }, { time: 1.15, char: 4 }, { time: 1.3, char: 9 }] }], .82,
    { position: char => seen.push(char), end: resolve, fail: resolve }));
  assert.deepEqual(seen, [0, 4, 9]);
});
