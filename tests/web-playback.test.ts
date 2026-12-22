import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { prepareSound } from '../src/play-clip.web.ts';
import { recordedWave } from '../src/recorded-wave.ts';
import type { Clip } from '../src/audio-plan.ts';

let player: SimulatedMedia;
let state: 'running' | 'suspended' = 'suspended';
let backupStarts = 0;
let rejectMedia = false;
class SimulatedMedia {
  src = '';
  requests: string[] = [];
  paused = true;
  currentTime = 0;
  muted = true;
  playbackRate = 0;
  onplaying?: () => void;
  onended?: () => void;
  onerror?: () => void;
  onloadedmetadata?: () => void;
  constructor() { player = this; }
  play() {
    this.requests.push(this.src);
    if (rejectMedia && this.src.startsWith('blob:')) return Promise.reject(Error('blocked'));
    this.paused = false;
    return Promise.resolve();
  }
  pause() { this.paused = true; }
  removeAttribute(key: string) { if (key === 'src') this.src = ''; }
}

class SuspendedAudio {
  get state() { return state; }
  currentTime = 0;
  resume() { return new Promise<void>(() => {}); }
  async decodeAudioData() {
    const pcm = new Float32Array(24000).fill(-.6);
    pcm.fill(.3, 6000, 12000);
    return {duration: 1, sampleRate: 24000, getChannelData: () => pcm};
  }
  createBufferSource() {
    return {playbackRate: {}, start: () => { backupStarts++; }, stop() {}, connect() {}, disconnect() {}};
  }
  createGain() {
    return {gain: {setValueAtTime() {}, linearRampToValueAtTime() {}}, connect() {}, disconnect() {}};
  }
}

const request = globalThis.fetch;
const clip = (source: string): Clip => ({source, start: .25, end: .5, cues: [{time:.25, char:4}]});
function run(clips: Clip[]) {
  const events: (number|string)[] = [];
  const play = prepareSound();
  assert.match(player.requests[0], /^data:audio\/wav/);
  const stop = play(clips,.82,{end:()=>events.push('end'),fail:()=>events.push('fail'),position:c=>events.push(c)});
  return { events, stop };
}

test.beforeEach(() => {
  state = 'suspended';
  backupStarts = 0;
  rejectMedia = false;
  Object.assign(globalThis,{Audio:SimulatedMedia,AudioContext:SuspendedAudio,
    fetch:async()=>new Response(new Uint8Array([1]),{headers:{'content-type':'audio/mpeg'}})});
});
test.after(() => {
  Object.assign(globalThis, {fetch:request});
  Reflect.deleteProperty(globalThis, 'Audio');
  Reflect.deleteProperty(globalThis, 'AudioContext');
});

test('media plays the exact isolated cue even if Web Audio never resumes',async t=>{
  const {events,stop}=run([clip('welcome')]); t.after(stop);
  await tick();
  assert.equal(player.requests.length,2);
  assert.equal(player.muted,false);
  assert.equal(player.playbackRate,1);
  const url=player.src;
  const wav=await (await request(url)).arrayBuffer();
  const header = new DataView(wav);
  assert.equal(header.getUint32(24,true),24000);
  assert.equal(wav.byteLength,44+6000*2);
  assert.ok(new Int16Array(wav,44).every(v=>v>=0),'no neighboring speech');
  assert.ok(header.getInt16(2000,true)>9000,'audible samples');
  player.onplaying!();
  player.onended!();
  assert.deepEqual(events,[4,'end']);
  assert.equal(backupStarts,0);
  assert.ok(player.paused);
  await assert.rejects(request(url));
});

test('a multi-part question keeps using the media element activated by the tap',async t=>{
  const {events,stop}=run([clip('question'),clip('answer')]); t.after(stop);
  const first=player;
  await tick(); first.onplaying!(); first.onended!();
  await tick();
  assert.equal(player,first);
  assert.equal(first.requests.length,3);
  first.onplaying!(); first.onended!();
  assert.deepEqual(events,[4,4,'end']);
});

test('cancel while the download is pending prevents late speech',async()=>{
  let resolve!: (value:Response)=>void;
  globalThis.fetch=()=>new Promise<Response>(r=>{resolve=r;});
  const {events,stop}=run([clip('late')]);
  stop();
  resolve(new Response('late'));
  await tick();
  assert.equal(player.requests.length,1);
  assert.deepEqual(events,[]);
});

test('blocked media switches to Web Audio and stops without overlapping output',async t=>{
  state='running';rejectMedia=true;
  const {events,stop}=run([clip('blocked')]);t.after(stop);
  await tick();
  assert.equal(backupStarts,1);
  assert.ok(player.paused);
  assert.deepEqual(events,[4]);
  stop();
  assert.equal(player.onended,null);
});

test('a frozen media clock switches to the backup even when playing fired',async t=>{
  state='running';
  t.mock.timers.enable({apis:['Date','setInterval','setTimeout'],now:1});
  const {stop}=run([clip('stalled')]); t.after(stop);
  await tick();
  player.onplaying!();
  t.mock.timers.tick(2000);
  assert.equal(backupStarts,1);
  assert.ok(player.paused);
});

test('a browser that blocks both audio paths reports failure once and releases the player',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {events,stop}=run([clip('locked')]); t.after(stop);
  await tick();
  t.mock.timers.tick(2250);
  t.mock.timers.tick(2250);
  assert.deepEqual(events,['fail']);
  assert.ok(player.paused);
  assert.equal(player.onerror,null);
});

test('wave header and faded boundaries preserve the selected recording',()=>{
  const wav=recordedWave(new Float32Array(4800).fill(.25),24000);
  assert.equal(Buffer.from(wav).toString('ascii',0,4),'RIFF');
  const pcm=new Int16Array(wav,44);
  assert.equal(pcm[0],0);
  assert.equal(pcm[100],8192);
  assert.equal(pcm.at(-1),0);
});

test('a stalled download switches once to a timed MP3 and ignores late decoded data',async t=>{
  let resolve!: (value:Response)=>void;
  globalThis.fetch=()=>new Promise<Response>(r=>{resolve=r;});
  t.mock.timers.enable({apis:['setTimeout']});
  const {events,stop}=run([clip('slow.mp3')]);t.after(stop);
  t.mock.timers.tick(6600);
  assert.equal(player.src,'slow.mp3#t=0.25,0.5');
  player.onloadedmetadata!();
  assert.equal(player.currentTime,.25);
  player.onplaying!();
  resolve(new Response('late'));
  await tick();
  assert.equal(player.requests.length,2);
  player.onended!();
  assert.deepEqual(events,[4,'end']);
});
