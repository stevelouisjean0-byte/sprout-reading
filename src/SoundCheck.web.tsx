import React, {useEffect, useRef, useState} from 'react';
import {C} from './ui';

// Deliberately independent of the app's fetch, decoder and playback queue.
// A direct media control also gives the user a browser-owned volume control.
export function SoundCheck({playing, stop}: {playing: boolean; stop: () => void}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const player = audio.current;
    const pause = () => player?.pause();
    const visibility = () => { if (document.hidden) pause(); };
    document.addEventListener('visibilitychange', visibility);
    return () => { pause(); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => {
    if (playing) audio.current?.pause();
  }, [playing]);
  return <details onToggle={e => { if (!e.currentTarget.open) audio.current?.pause(); }}
    style={{width: '100%', maxWidth: 375, textAlign: 'center', borderRadius: 18, background: C.forest,
      color: C.white, fontFamily: 'system-ui, sans-serif', fontSize: 16, lineHeight: 1.45}}>
    <summary style={{padding: '11px 14px', cursor: 'pointer', fontWeight: 650}}>Sound check</summary>
    <div style={{padding: '0 16px 16px'}}>
      <div>Press play to hear a greeting and a short story.</div>
      <audio controls ref={audio} aria-label="Sprout voice sample" preload="none"
        onPlay={stop} onPlaying={() => setFailed(false)} onError={() => setFailed(true)}
        src="/sprout-listen.mp3" style={{display: 'block', margin: '12px auto', width: '100%'}}/>
      {failed ? <div role="alert">The sample couldn’t load. Reopen Sprout and check your connection.</div> :
        <div>If the timer moves but you hear nothing, turn up media volume and check which speaker or headphones are connected.</div>}
    </div>
  </details>;
}
