/**
 * Recorded narration assets, keyed by story id. Mirrors story-covers.ts.
 * A story listed here is read aloud from its recorded narration (with
 * word-by-word timing) instead of the device text-to-speech voice.
 * Stories not listed keep the existing device-voice behavior.
 */
export type NarrationWord = { word: string; start: number; end: number };
export type NarrationParagraph = { paragraph: number; start: number; end: number; words: NarrationWord[] };
export type StoryNarrationAsset = { audio: number; duration: number; paragraphs: NarrationParagraph[] };

const waterForTheLittlePlantTimings = require('../assets/audio/water-for-the-little-plant.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

export const STORY_NARRATION: Record<string, StoryNarrationAsset> = {
  'water-for-the-little-plant': {
    audio: require('../assets/audio/water-for-the-little-plant.mp3'),
    duration: waterForTheLittlePlantTimings.duration,
    paragraphs: waterForTheLittlePlantTimings.paragraphs,
  },
};
