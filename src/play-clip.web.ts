import { cursor, speedFor, type Clip, type SoundEvents } from './audio-plan.ts';
import { recordedWave } from './recorded-wave.ts';

let context: AudioContext | undefined;
let cache: { url: string; buffer: AudioBuffer } | undefined;

// iOS grants playback to an individual media element during a user gesture.
// Prime that exact element on the tap, before awaiting the microphone lock or
// a download. Never put speech into this short, zero-amplitude warm-up.
function unlockMedia() {
  if (typeof Audio === 'undefined') return;
  try {
    const player = new Audio();
    player.preload = 'auto';
    player.muted = false;
    const silence = recordedWave(new Float32Array(400), 8000);
    player.src = 'data:audio/wav;base64,' + btoa(String.fromCharCode(...new Uint8Array(silence)));
    void player.play().catch(() => {});
    return player;
  } catch { return; }
}

export function prepareSound() {
  try {
    const session = (navigator as Navigator & {audioSession?: {type: string}}).audioSession;
    if (session) session.type = 'playback';
  } catch { /* The browser controls routing. */ }
  const player = unlockMedia();
  try {
    if (!context || context.state === 'closed') {
      const AudioEngine = globalThis.AudioContext ??
        (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (AudioEngine) {
        try { context = new AudioEngine({sampleRate: 24000}); }
        catch { context = new AudioEngine(); }
      }
    }
    // A suspended context can decode a track even when resume never resolves.
    if (context && context.state !== 'running') void context.resume().catch(() => {});
  } catch { context = undefined; }
  return (clips: Clip[], rate: number, events: SoundEvents) => playClips(clips, rate, events, player);
}

export function playClips(clips: Clip[], rate: number, events: SoundEvents, player?: HTMLAudioElement) {
  let stopped = false, index = 0;
  const abort = new AbortController();
  const audio = context;
  const speed = speedFor(rate);
  let timer: ReturnType<typeof setInterval> | undefined;
  let timeout: ReturnType<typeof setTimeout>;
  let release = () => {};
  function clear() {
    clearTimeout(timeout);
    if (timer) clearInterval(timer);
    release();
    release = () => {};
  }
  function stop() {
    if (stopped) return;
    stopped = true;
    abort.abort();
    clear();
  }
  function fail() {
    if (stopped) return;
    stop();
    events.fail();
  }
  function follow(clip: Clip, position: () => number, stalled: () => void, direct = false) {
    let last = -1, lastTime = -1, lastMove = Date.now();
    const tick = () => {
      const time = position();
      if (direct && time >= clip.end) { next(); return; }
      if (time > lastTime) { lastTime = time; lastMove = Date.now(); }
      else if (Date.now() - lastMove >= 1800) { stalled(); return; }
      const char = cursor(clip, time);
      if (char !== undefined && char !== last) { last = char; events.position(char); }
    };
    timer = setInterval(tick, 40);
    tick();
  }

  // Independent backup for browsers that disallow blob media, block play(),
  // or leave the media clock frozen. Do not wait indefinitely on resume().
  async function webAudio(clip: Clip, buffer: AudioBuffer) {
    clear();
    if (stopped) return;
    if (!audio) { fail(); return; }
    timeout = setTimeout(fail, 2000);
    if (audio.state !== 'running') await audio.resume();
    if (stopped) return;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    source.connect(gain);
    gain.connect(audio.destination);
    const start = audio.currentTime;
    const length = Math.min(clip.end, buffer.duration) - clip.start;
    const finish = start + length / speed;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(1, start + .004);
    gain.gain.setValueAtTime(1, Math.max(start + .004, finish - .009));
    gain.gain.linearRampToValueAtTime(0, finish);
    source.onended = next;
    release = () => {
      source.onended = null;
      try { source.stop(); } catch { /* Already ended. */ }
      source.disconnect();
      gain.disconnect();
    };
    source.start(start, clip.start, length);
    clearTimeout(timeout);
    follow(clip, () => clip.start + (audio.currentTime - start) * speed, fail);
  }

  function media(clip: Clip, buffer?: AudioBuffer) {
    clear();
    if (stopped) return;
    let released = false;
    const fallback = () => {
      if (stopped || released) return;
      if (buffer) void webAudio(clip, buffer).catch(fail);
      else fail();
    };
    if (!player) { fallback(); return; }
    let objectUrl: string | undefined;
    release = () => {
      released = true;
      player.ontimeupdate = player.onplaying = player.onended = player.onerror = player.onloadedmetadata = null;
      player.pause();
      player.removeAttribute('src');
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    try {
      if (buffer) {
        // A zero-based file plays through the phone's media output. It cannot
        // accidentally leak adjacent answers, even if the tab is throttled.
        const channel = buffer.getChannelData(0);
        const slice = channel.subarray(Math.floor(clip.start * buffer.sampleRate), Math.ceil(clip.end * buffer.sampleRate));
        const wav = recordedWave(slice, buffer.sampleRate);
        objectUrl = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
      }
      player.onerror = fallback;
      player.onended = () => { if (!released) next(); };
      player.onplaying = () => {
        if (released) return;
        clearTimeout(timeout);
        if (timer) clearInterval(timer);
        follow(clip, () => player.currentTime + (objectUrl ? clip.start : 0), fallback, !objectUrl);
      };
      if (!objectUrl) {
        // If decoding is unavailable try a direct timed media URL.
        player.onloadedmetadata = () => { player.currentTime = clip.start; };
        player.ontimeupdate = () => { if (!released && player.currentTime >= clip.end) next(); };
      }
      player.src = objectUrl ?? String(clip.source) + '#t=' + clip.start + ',' + clip.end;
      player.muted = false;
      player.defaultPlaybackRate = player.playbackRate = speed;
      timeout = setTimeout(fallback, objectUrl ? 2200 : 8000);
      void player.play().catch(fallback);
    } catch { fallback(); }
  }

  async function start(clip: Clip) {
    if (!audio) { media(clip); return; }
    let delayed = false;
    // If decoding or fetching stalls, let the media element stream the MP3.
    timeout = setTimeout(() => { delayed = true; media(clip); }, 6500);
    const url = String(clip.source);
    let buffer = cache?.url === url ? cache.buffer : undefined;
    if (!buffer) {
      try {
        const res = await fetch(url, { credentials: 'same-origin', signal: abort.signal });
        if (!res.ok || res.headers.get('content-type')?.includes('text/html')) throw Error('audio');
        buffer = await audio.decodeAudioData(await res.arrayBuffer());
      } catch {
        if (delayed || stopped) return;
        clearTimeout(timeout);
        if (clip.fallback) void start(clip.fallback).catch(fail);
        else media(clip);
        return;
      }
      if (stopped || delayed) return;
      cache = {url, buffer};
    }
    if (buffer.duration <= clip.start) { fail(); return; }
    media(clip, buffer);
  }
  function next() {
    if (stopped) return;
    clear();
    if (index >= clips.length) { stop(); events.end(); return; }
    const clip = clips[index++];
    void start(clip).catch(fail);
  }
  next();
  return stop;
}
