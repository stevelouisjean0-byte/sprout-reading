import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import type {Story} from '../src/types.ts';
import type {StoryNarrationAsset} from '../src/story-audio.ts';
import {currentWordIndex} from '../src/reading-flow.ts';
import {cursor, storyRange} from '../src/audio-plan.ts';
import {normalize} from '../src/reading-engine.ts';
import {narrationOffsets, narrationStop, wordAtTime} from '../src/narration-timing.ts';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const stories: Story[] = ['stories','stories-starting','stories-growing','stories-stretching']
  .flatMap(file => read('../src/' + file + '.json'));
const timings = (id: string): StoryNarrationAsset & {storyId:string} =>
  read('../assets/audio/' + id + '.timings.json');

test('each story has its own recording, narrator and complete ordered paragraph timings', () => {
  for (const story of stories) {
    const data = timings(story.id);
    assert.equal(data.storyId, story.id);
    assert.ok(statSync(new URL('../assets/audio/' + story.id + '.mp3', import.meta.url)).size > 0);
    assert.ok(story.narrator, story.id);
    assert.equal(data.paragraphs.length, story.paragraphs.length, story.id);
    let last = 0;
    for (const [i, p] of data.paragraphs.entries()) {
      assert.equal(p.paragraph, i, story.id);
      assert.ok(p.start >= last && p.start < p.end && p.end <= data.duration, story.id + ' page ' + (i+1));
      last = p.end;
    }
  }
  for (const level of ['Starting','Growing','Stretching']) {
    assert.equal(new Set(stories.filter(s => s.level === level).map(s => s.narrator)).size, 4);
  }
});

test('every highlighted word matches the corresponding text and has a unique interval', () => {
  for (const story of stories) {
    for (const [i, p] of timings(story.id).paragraphs.entries()) {
      const text = story.paragraphs[i].trim();
      const tokens = text.split(/\s+/u);
      const offsets = narrationOffsets(text);
      assert.equal(p.words.length, tokens.length, story.id);
      let previous = p.start;
      for (const [k, word] of p.words.entries()) {
        const label = [story.id, i, k, word.word].join(' ');
        assert.equal(normalize(word.word), normalize(tokens[k]), label);
        assert.ok(text.startsWith(tokens[k], offsets[k]), label);
        assert.ok(previous <= word.start && word.start < word.end && word.end <= p.end, label);
        assert.equal(wordAtTime(p, word.start), k, label);
        previous = word.end;
      }
    }
  }
});

test('page playback includes the final word and leaves the next page silent', () => {
  for (const story of stories) {
    const {paragraphs} = timings(story.id);
    for (const [i, p] of paragraphs.entries()) {
      const until = narrationStop(paragraphs, i);
      assert.ok(until >= p.end);
      if (paragraphs[i+1]) assert.ok(until < paragraphs[i+1].start, story.id);
    }
  }
  const {paragraphs} = timings('what-makes-a-shadow');
  assert.equal(wordAtTime(paragraphs[3], 22.5), -1);
  assert.equal(wordAtTime(paragraphs[3], 22.94), 0);
  assert.equal(wordAtTime(paragraphs[3], 24.7), 7);
  assert.ok(narrationStop(paragraphs, 2) < 22.8);
});

test('the pilot keeps the grade, benchmarks and named recording', () => {
  const pilot = stories.find(s => s.id === 'water-for-the-little-plant')!;
  assert.equal(pilot.gradeLevel, 'Florida Grade 1');
  assert.deepEqual(pilot.benchmarks, ['ELA.1.R.1.1','ELA.1.R.2.2','ELA.1.V.1.3']);
  assert.equal(pilot.narrator, 'Warm & Friendly');
});

test('Adjoa’s and yard highlight separately, with no color on intervening spaces', () => {
  const story = stories.find(s=>s.id==='a-home-for-pip')!;
  const page = story.paragraphs[0];
  const tokens = [...page.matchAll(/\S+/gu)].map(m=>({text:m[0], start:m.index, end:m.index+m[0].length}));
  const clip = storyRange(timings(story.id),0,page)!;
  const at = (time:number) => tokens[currentWordIndex(tokens,cursor(clip,time)??null)]?.text;
  assert.equal(at(2.38),'Adjoa’s');
  assert.equal(at(2.979),'Adjoa’s');
  assert.equal(at(2.98),'yard');
  assert.equal(at(3.3),'in');
  assert.equal(currentWordIndex(tokens,page.indexOf(' yard')),-1);
  assert.equal(currentWordIndex(tokens,null),-1);
});
