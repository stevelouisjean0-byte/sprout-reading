import { createAudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';
import { clipPlayer } from './clip-player.ts';

export const playClips = clipPlayer({
  open: async () => {
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false,
      shouldPlayInBackground: false, shouldRouteThroughEarpiece: false, interruptionMode: 'doNotMix' });
    await setIsAudioActiveAsync(true);
  },
  wake: () => setIsAudioActiveAsync(true),
  load: source => createAudioPlayer(source, { updateInterval: 50, keepAudioSessionActive: true }),
});

// Browsers need a user gesture. Native playback instead activates the audio
// session after speech recognition has fully released its microphone.
export function prepareSound() { return playClips; }
