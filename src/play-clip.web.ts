import { cursor, speedFor, type Clip, type SoundEvents } from './audio-plan.ts';

let context: AudioContext | undefined;
let cache: { url: string; buffer: AudioBuffer } | undefined;

/** Called directly from the press handler, before awaiting microphone shutdown.
 * iOS can otherwise lose user activation before the first recording starts. */
export function prepareSound() {
  try {
    const session = (navigator as Navigator & {audioSession?: {type: string}}).audioSession;
    if (session) session.type = 'playback';
  } catch { /* The browser controls its own audio route. */ }
  try {
    if (!context || context.state === 'closed') {
      const Audio = globalThis.AudioContext ??
        (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (Audio) context = new Audio();
    }
    if (context && context.state !== 'running') void context.resume().catch(() => {});
  } catch { context = undefined; }
}

export function playClips(clips: Clip[], rate: number, events: SoundEvents) {
  let stopped = false, index = 0;
  const abort = new AbortController();
  const audio = context;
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
  function follow(clip: Clip, position: () => number) {
    let last = -1;
    const tick = () => {
      const char = cursor(clip, position());
      if (char !== undefined && char !== last) { last = char; events.position(char); }
    };
    tick();
    timer = setInterval(tick, 30);
  }
  const speed = speedFor(rate);
  function next() {
    if (stopped) return;
    clear();
    if (index >= clips.length) { stop(); events.end(); return; }
    const clip = clips[index++];
    const url = String(clip.source);
    const duration = clip.end - clip.start;
    timeout = setTimeout(fail, 15000);
    // Browsers without Web Audio can still play recordings using a media tag.
    function media() {
      if (stopped) return;
      const player = new Audio(url);
      release = () => {
        player.onended = player.onerror = player.onplaying = player.onloadedmetadata = null;
        player.pause();
        player.removeAttribute('src');
      };
      player.onloadedmetadata = () => { player.currentTime = clip.start; };
      player.onended = next;
      player.onerror = fail;
      player.playbackRate = speed;
      player.onplaying = () => {
        clearTimeout(timeout);
        timeout = setTimeout(fail, 12000 + duration / speed * 1000);
        if (timer) clearInterval(timer);
        timer = setInterval(() => {
          if (player.currentTime >= clip.end) { next(); return; }
          const char = cursor(clip, player.currentTime);
          if (char !== undefined) events.position(char);
        }, 30);
      };
      void player.play().catch(() => { if (!stopped && player.onerror) fail(); });
    }
    if (!audio) { media(); return; }
    // Decode one whole local track. This avoids byte-range seeking on private
    // hosts, and stops a sentence at its sample boundary rather than on a timer.
    async function decoded(ctx: AudioContext) {
      let buffer = cache?.url === url ? cache.buffer : undefined;
      if (!buffer) {
        const res = await fetch(url, { credentials: 'same-origin', signal: abort.signal });
        if (!res.ok || res.headers.get('content-type')?.includes('text/html')) throw Error('audio');
        buffer = await ctx.decodeAudioData(await res.arrayBuffer());
        if (stopped) return;
        cache = { url, buffer };
      }
      if (ctx.state !== 'running') await ctx.resume();
      if (stopped) return;
      if (buffer.duration <= clip.start) throw Error('time');
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.value = speed;
      source.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime;
      const length = Math.min(duration, buffer.duration - clip.start);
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
      timeout = setTimeout(fail, 6000 + length / speed * 1000);
      if (clip.cues) follow(clip, () => clip.start + (ctx.currentTime - start) * speed);
    }
    void decoded(audio).catch(() => {
      if (stopped) return;
      clear();
      timeout = setTimeout(fail, 15000);
      try { media(); } catch { fail(); }
    });
  }
  next();
  return stop;
}
