import { useCallback, useEffect, useRef, useState } from 'react';
import { useAudioPlayer } from 'expo-audio';
import { STORY_NARRATION } from './story-audio';
import { narrationOffsets, narrationStop, wordAtTime } from './narration-timing';

export function useStoryNarration(storyId: string) {
  const asset = STORY_NARRATION[storyId];
  const player = useAudioPlayer(asset?.audio ?? null);
  const [speaking, setSpeaking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [spokenCharIndex, setSpokenCharIndex] = useState<number | null>(null);
  const request = useRef(0);
  const subscription = useRef<{remove: () => void} | null>(null);
  const clock = useRef<ReturnType<typeof setInterval> | null>(null);

  // Invalidate pending seeks too. A late seek must never restart a closed page.
  const cancel = useCallback(() => {
    request.current += 1;
    if (clock.current !== null) clearInterval(clock.current);
    clock.current = null;
    subscription.current?.remove();
    subscription.current = null;
    try { player.pause(); } catch { /* The native player may already be released. */ }
  }, [player]);
  const stop = useCallback(() => {
    cancel();
    setSpeaking(false);
    setSpokenCharIndex(null);
    setFailed(false);
  }, [cancel]);
  useEffect(() => cancel, [cancel, storyId]);

  const play = useCallback((text: string, index: number, char = 0) => {
    const page = asset?.paragraphs[index];
    if (!page) return;
    stop();
    const id = request.current;
    const offsets = narrationOffsets(text);
    const next = offsets.findIndex(offset => offset > char);
    const target = page.words[Math.max(0, (next === -1 ? offsets.length : next) - 1)];
    if (!target || offsets.length !== page.words.length) { setFailed(true); return; }
    const end = narrationStop(asset.paragraphs, index);
    const fail = () => {
      if (id !== request.current) return;
      stop();
      setFailed(true);
    };
    setSpeaking(true);
    let started = false;
    let lastTime = -1, lastProgress = Date.now(), lastWord = -1;
    // Native players report completion only in the event, while a browser
    // may only expose it in the live clock status after its last timeupdate.
    subscription.current = player.addListener('playbackStatusUpdate', status => {
      if (id !== request.current) return;
      if (status.error) fail();
      else if (started && status.didJustFinish) stop();
    });
    // Browser timeupdate events can skip several short words. Read the actual
    // media clock while playing, updating React only when the word changes.
    clock.current = setInterval(() => {
      if (id !== request.current) return;
      if (Date.now() - lastProgress > 8000) { fail(); return; }
      if (!started) return;
      try {
        const time = player.currentTime;
        if (time >= end || (!player.playing && player.currentStatus.didJustFinish)) {
          stop();
          return;
        }
        if (!player.playing) return;
        if (time !== lastTime) { lastTime = time; lastProgress = Date.now(); }
        const word = wordAtTime(page, time);
        if (word !== lastWord) { lastWord = word; setSpokenCharIndex(offsets[word] ?? null); }
      } catch { fail(); }
    }, 35);
    const start = async () => {
      await player.seekTo(target.start, 0, 0);
      if (id !== request.current) return;
      started = true;
      player.play();
    };
    void start().catch(fail);
  }, [asset, player, stop]);

  const toggle = (text: string, index: number) => speaking ? stop() : play(text, index);
  return { available: !!asset, speaking, failed, spokenCharIndex, toggle, stop, seekToChar: play };
}
