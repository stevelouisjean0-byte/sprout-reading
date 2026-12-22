import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readingClockRuns, readingSentences, readingStep, pagePosition, sentenceAt, formatMinutes, readingTime } from '../src/reading-flow.ts';
import { storyMatches } from '../src/reading-engine.ts';
import { copyAppData, createDefaultData, validateAppData, validCustomStory } from '../src/data-schema.ts';
import type { Story } from '../src/types.ts';

const stories: Story[] = ['stories', 'stories-starting', 'stories-growing', 'stories-stretching']
  .flatMap(name => JSON.parse(readFileSync(new URL('../src/' + name + '.json', import.meta.url), 'utf8')));
const clean = (s: string) => s.trim().replace(/\s+/gu, ' ');

test('every passage survives sentence segmentation and each step is reversible up to the quiz', t => {
  let total = 0, pageCount = 0;
  for (const story of stories) {
    const pages = story.paragraphs.map(readingSentences);
    let p = 0, s = 0, fraction = 0;
    pageCount += pages.length;
    assert.equal(readingStep(pages, p, s, true, -1).disabled, true);
    for (const [i, sentences] of pages.entries()) {
      assert.equal(clean(sentences.join(' ')), clean(story.paragraphs[i]), story.title);
      for (const j of sentences.keys()) {
        total++;
        assert.deepEqual([p, s], [i, j]);
        const progress = pagePosition(p, pages.length, s, sentences.length, true);
        assert.ok(progress > fraction && progress <= 1);
        fraction = progress;
        const next = readingStep(pages, p, s, true, 1);
        assert.equal(next.quiz, i === pages.length - 1 && j === sentences.length - 1);
        if (!next.quiz) {
          const prev = readingStep(pages, next.page, next.sentence, true, -1);
          assert.deepEqual([prev.page, prev.sentence], [i, j]);
          p = next.page;
          s = next.sentence;
        }
      }
    }
    assert.equal(fraction, 1);
  }
  t.diagnostic([stories.length, pageCount, total].join(' / ') + ' stories / pages / sentences');
});
test('full-page readers advance one page and finish on the last page', () => {
  const pages = [['One.', 'Two.'], ['Three.', 'Four.']];
  assert.equal(readingStep(pages, 0, 0, false, 1).page, 1);
  assert.equal(readingStep(pages, 1, 0, false, 1).quiz, true);
  assert.equal(readingStep(pages, 1, 0, true, 1).quiz, false);
  assert.equal(readingStep(pages, 1, 500, true, 1).sentence, 1);
});
test('daily reading can stop only on the forward turn after a complete page', () => {
  const pages = [['One.', 'Two.'], ['Three.', 'Four.']];
  for (const focus of [true, false]) {
    assert.equal(readingStep(pages, 0, 0, focus, -1).endsPage, false);
    assert.equal(readingStep(pages, 1, 0, focus, -1).endsPage, false);
    const turn = readingStep(pages, 0, focus ? 1 : 0, focus, 1);
    assert.equal(turn.endsPage, true);
    assert.equal(turn.quiz, false);
    assert.deepEqual([turn.page, turn.sentence], [1, 0]);
  }
  assert.equal(readingStep(pages, 0, 0, true, 1).endsPage, false);
  assert.equal(readingStep(pages, 1, 0, true, 1).endsPage, false);
  assert.equal(readingStep(pages, 1, 1, true, -1).endsPage, false);
});

test('a stop before the questions preserves the last readable position, including one-page stories', () => {
  for (const pages of [[['One.']], [['One.'], ['Two.', 'Three.']]]) {
    const page = pages.length - 1;
    for (const focus of [true, false]) {
      const sentence = focus ? pages[page].length - 1 : 0;
      const step = readingStep(pages, page, sentence, focus, 1);
      assert.equal(step.endsPage, true);
      assert.deepEqual([step.page, step.sentence], [page, sentence]);
      // The same step still reaches the quiz during unrestricted reading.
      assert.equal(step.quiz, true);
      assert.equal(step.disabled, false);
      assert.equal(step.label, 'Story questions');
    }
  }
});

test('older engines preserve quoted punctuation and an unfinished last sentence', () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Segmenter');
  try {
    Object.defineProperty(Intl, 'Segmenter', {value: undefined, configurable: true});
    assert.deepEqual(readingSentences('“Ready?”  Yes!  One more'), ['“Ready?”','Yes!', 'One more']);
  } finally { if (descriptor) Object.defineProperty(Intl, 'Segmenter', descriptor); }
});
test('word help uses the tapped occurrence and tolerates spaces and line breaks', () => {
  const text = 'I see a star.   I see a moon.\nA star falls.';
  const words = readingSentences(text);
  assert.equal(sentenceAt(text, words, text.lastIndexOf('star')), 'A star falls.');
  assert.equal(sentenceAt(text, words, text.indexOf('moon')), 'I see a moon.');
});
test('an older bookmark and a focused bookmark round-trip for different readers', () => {
  const data = createDefaultData();
  data.readers.push({...data.readers[0], id:'reader-2', comfort:{sentenceFocus:true}});
  data.bookmarks = [{readerId:'reader-1', storyId:'same', page:3, seconds:20},
    {readerId:'reader-2',storyId:'same',page:1,seconds:30,sentence:2}];
  assert.ok(validateAppData(data));
  assert.deepEqual(copyAppData(JSON.parse(JSON.stringify(data))).bookmarks, data.bookmarks);
  for (const sentence of [-1, 0.5, '0', 10001]) {
    assert.equal(validateAppData({...data, bookmarks:[{...data.bookmarks[0], sentence}]}), false);
  }
});
test('search works across title, place, genre and region without fusing words', () => {
  const x = {...stories[0], title:'The green fox', region:'Caribbean', setting:'Café Luna', genre:'Nonfiction' as const};
  for (const q of ['fox cafe','carib green', 'Nonfiction', 'luna Fox', '']) assert.ok(storyMatches(x,q));
  assert.ok(!storyMatches(x,'greenfox'));
  assert.ok(!storyMatches(x,'fiction'));
  assert.ok(stories.every(story => storyMatches(story, story.title)));
});
test('partial minutes cannot round up to a completed daily goal', () => {
  assert.deepEqual([0, 1, 59, 60, 599, 600].map(formatMinutes), ['0','<1','<1','1','9','10']);
  assert.deepEqual([0, 15, 60, 95].map(readingTime), ['0 sec','15 sec','1 min','1 min 35 sec']);
});
test('custom story admission follows local save limits', () => {
  const story = {...stories[0], paragraphs:Array(100).fill('One short page.')};
  assert.equal(validCustomStory(story), true);
  assert.equal(validCustomStory({...story, paragraphs:[...story.paragraphs, 'Another.']}), false);
  assert.equal(validCustomStory({...story, title:'Bad\ntitle'}), false);
});

test('reading time excludes overlays, transitions, permissions and playback', () => {
  const reading = {paused:false, comfortOpen:false, takingBreak:false, active:true, anySpeaking:false, busy:false, requesting:false};
  assert.ok(readingClockRuns('reading',reading));
  for (const flag of Object.keys(reading) as (keyof typeof reading)[]) {
    assert.equal(readingClockRuns('reading',{...reading,[flag]:!reading[flag]}),false,flag);
  }
  assert.equal(readingClockRuns('quiz',reading),false);
  assert.equal(readingClockRuns('result',reading),false);
});
