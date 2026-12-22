import { useCallback, useEffect, useRef, useState } from 'react';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { STORY_NARRATION } from './story-audio';

export type StoryNarration = {
  /** True when this story has recorded narration. */
  available: boolean;
  /** True while recorded narration is playing. */
  speaking: boolean;
  /** Character offset of the word being spoken, within the current page text. */
  spokenCharIndex: number | null;
  /** Play or pause the recorded narration for one paragraph (page). */
  toggle: (pageText: string, paragraphIndex: number) => void;
  /** Stop playback and clear the highlight. */
  stop: () => void;
  /** Restart playback from the word at a character offset in the page text. */
  seekToChar: (pageText: string, paragraphIndex: number, charIndex: number) => void;
};

const tokensOf = (text: string) => [...text.matchAll(/\S+/gu)].map((m) => ({ start: m.index ?? 0 }));

/**
 * Recorded-narration playback with word-by-word highlighting.
 * Timings come from the narration timing file (forced alignment of the
 * recorded audio), never from the device text-to-speech engine.
 */
export function useStoryNarration(storyId: string): StoryNarration {
  const asset = STORY_NARRATION[storyId];
  const player = useAudioPlayer(asset ? asset.audio : null, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const [activeParagraph, setActiveParagraph] = useState<number | null>(null);
  const [spokenCharIndex, setSpokenCharIndex] = useState<number | null>(null);
  const pageTextRef = useRef('');

  const stop = useCallback(() => {
    try { player.pause(); } catch { /* No media loaded yet. */ }
    setActiveParagraph(null);
    setSpokenCharIndex(null);
  }, [player]);

  useEffect(() => { setActiveParagraph(null); setSpokenCharIndex(null); }, [storyId]);

  // Follow playback: highlight the current word; stop at the paragraph's end.
  useEffect(() => {
    if (!asset || activeParagraph === null) return;
    const para = asset.paragraphs[activeParagraph];
    if (!para) return;
    if (status.didJustFinish || status.currentTime >= para.end - 0.02) {
      if (status.playing || status.didJustFinish) {
        try { player.pause(); } catch { /* Already stopped. */ }
        setActiveParagraph(null);
        setSpokenCharIndex(null);
      }
      return;
    }
    if (!status.playing) return;
    let wordIndex = -1;
    for (let i = 0; i < para.words.length; i += 1) {
      if (para.words[i].start <= status.currentTime) wordIndex = i;
      else break;
    }
    if (wordIndex < 0) return;
    const tokens = tokensOf(pageTextRef.current);
    const token = tokens[wordIndex];
    if (token) setSpokenCharIndex(token.start);
  }, [asset, activeParagraph, status.currentTime, status.playing, status.didJustFinish, player]);

  const toggle = useCallback((pageText: string, paragraphIndex: number) => {
    if (!asset) return;
    const para = asset.paragraphs[paragraphIndex];
    if (!para) return;
    if (activeParagraph === paragraphIndex && status.playing) {
      try { player.pause(); } catch { /* Already stopped. */ }
      setActiveParagraph(null);
      setSpokenCharIndex(null);
      return;
    }
    pageTextRef.current = pageText;
    setActiveParagraph(paragraphIndex);
    void player.seekTo(Math.max(0, para.start + 0.01)).then(() => player.play()).catch(() => player.play());
  }, [asset, activeParagraph, status.playing, player]);

  const seekToChar = useCallback((pageText: string, paragraphIndex: number, charIndex: number) => {
    if (!asset) return;
    const para = asset.paragraphs[paragraphIndex];
    if (!para) return;
    const tokens = tokensOf(pageText);
    let wordIndex = 0;
    tokens.forEach((token, i) => { if (token.start <= charIndex) wordIndex = i; });
    const word = para.words[Math.min(wordIndex, para.words.length - 1)];
    if (!word) return;
    pageTextRef.current = pageText;
    setActiveParagraph(paragraphIndex);
    void player.seekTo(Math.max(0, word.start + 0.01)).then(() => player.play()).catch(() => player.play());
  }, [asset, player]);

  if (!asset) {
    return { available: false, speaking: false, spokenCharIndex: null, toggle: () => {}, stop: () => {}, seekToChar: () => {} };
  }
  return {
    available: true,
    speaking: activeParagraph !== null && status.playing,
    spokenCharIndex,
    toggle,
    stop,
    seekToChar,
  };
}
