import { createAudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';
import { cursor, speedFor, type Clip, type SoundEvents } from './audio-plan.ts';

// Browsers need a user gesture. Native playback instead activates the audio
// session after speech recognition has fully released its microphone.
export function prepareSound() { return playClips; }

export function playClips(clips: Clip[], rate: number, events: SoundEvents) {
  let closed = false;
  let dispose = () => {};
  let index = 0;
  let watchdog: ReturnType<typeof setTimeout>;
  function stop() {
    if (closed) return;
    closed = true;
    clearTimeout(watchdog);
    dispose();
  }
  function fail() {
    if (closed) return;
    stop();
    events.fail();
  }
  function deadline() {
    clearTimeout(watchdog);
    watchdog = setTimeout(fail, 12000);
  }
  function next() {
    if (closed) return;
    dispose();
    if (index === clips.length) { stop(); events.end(); return; }
    deadline();
    const clip = clips[index++];
    const player = createAudioPlayer(clip.source, { updateInterval: 50 });
    let seeking = false, running = false, released = false;
    let lastTime = -1, lastChar = -1;
    let timer: ReturnType<typeof setInterval> | undefined;
    let listener: {remove: () => void} | undefined;
    dispose = () => {
      if (released) return;
      released = true;
      if (timer) clearInterval(timer);
      listener?.remove();
      try { player.pause(); } catch { /* Interrupted session */ }
      try { player.remove(); } catch { /* Already released by the OS. */ }
    };
    const advance = () => { try { next(); } catch { fail(); } };
    const start = async () => {
      if (seeking || released || closed) return;
      seeking = true;
      try {
        // A cold AVPlayer can ignore a seek requested before readyToPlay.
        if (clip.start > 0) await player.seekTo(clip.start, 0, 0);
        if (closed || released) return;
        player.muted = false;
        player.volume = 1;
        player.shouldCorrectPitch = true;
        player.setPlaybackRate(speedFor(rate), 'high');
        running = true;
        player.play();
      } catch { if (!released) fail(); }
    };
    listener = player.addListener('playbackStatusUpdate', status => {
      if (closed || released) return;
      if (status.error) { fail(); return; }
      if (running && status.didJustFinish) { advance(); return; }
      if (status.isLoaded) void start();
    });
    timer = setInterval(() => {
      if (released || closed) return;
      try {
        if (!running) { if (player.isLoaded) void start(); return; }
        const time = player.currentTime;
        if (time >= clip.end) { advance(); return; }
        if (!player.playing) return;
        if (lastTime !== time) { lastTime = time; deadline(); }
        const char = cursor(clip, time);
        if (char !== undefined && char !== lastChar) { lastChar = char; events.position(char); }
      } catch { fail(); }
    }, 30);
    if (player.isLoaded) void start();
  }
  deadline();
  void (async () => {
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false,
      shouldPlayInBackground: false, shouldRouteThroughEarpiece: false, interruptionMode: 'doNotMix' });
    if (closed) return;
    await setIsAudioActiveAsync(true);
    if (!closed) next();
  })().catch(fail);
  return stop;
}
