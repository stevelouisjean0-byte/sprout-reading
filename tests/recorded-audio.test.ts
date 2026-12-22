import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import type {Story} from '../src/types.ts';
import type {StoryNarrationAsset} from '../src/story-audio.ts';
import {cursor, storyRange, findRange, speedFor} from '../src/audio-plan.ts';
import {readingSentences} from '../src/reading-flow.ts';
import {lessons, soundTip} from '../src/games.ts';
import {lessons as path, spelling} from '../src/word-path.ts';
import {activities} from '../src/growth.ts';

const read = (file: string) => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const catalog: Story[] = ['stories','stories-starting','stories-growing','stories-stretching']
  .flatMap(file=>JSON.parse(read('src/'+file+'.json')));
const asset = (id:string):StoryNarrationAsset=>({...JSON.parse(read('assets/audio/'+id+'.timings.json')),audio:id});
const promptRows = JSON.parse(read('src/practice-timings.json')) as [string,number,number,number][];
const prompts = new Set(promptRows.map(([key])=>key));
const check = (text: string) => assert.ok(prompts.has(text.trim().replace(/\s+/gu,' ')),text);

test('each reader entry pairs the original story file with that story’s own timing data', () => {
  const source = read('src/story-audio.ts');
  const timings = new Map([...source.matchAll(/const (\w+) = require\('\.\.\/assets\/audio\/([^']+)\.timings\.json'\)/g)]
    .map(([, variable, id]) => [variable, id]));
  const entries = [...source.matchAll(/'([^']+)':\s*\{\s*audio: require\('\.\.\/assets\/audio\/([^']+)\.mp3'\),\s*duration: (\w+)\.duration,\s*paragraphs: (\w+)\.paragraphs/g)];
  assert.deepEqual(entries.map(m => m[1]).sort(), catalog.map(story => story.id).sort());
  for (const [, id, audio, duration, paragraphs] of entries) {
    assert.equal(audio, id);
    assert.equal(timings.get(duration), id);
    assert.equal(timings.get(paragraphs), id);
  }
});

test('offline audio has direct native dependencies and no synthesized speech path', () => {
  const deps = JSON.parse(read('package.json')).dependencies;
  assert.ok(deps['expo-audio'] && deps['expo-asset']);
  for (const file of ['useReadingVoice.ts', 'play-clip.ts', 'play-clip.web.ts', 'spoken-library.ts', 'ReaderScreen.tsx', 'WelcomeScreen.tsx']) {
    assert.doesNotMatch(read('src/' + file), /\bSpeech\.speak|speechSynthesis|SpeechSynthesisUtterance|['"]expo-speech['"]/u, file);
  }
  assert.match(read('src/play-clip.ts'), /playsInSilentMode:\s*true/);
});

test('every page, sentence, repeated token and clue selects its own recorded passage',()=>{
  for (const story of catalog) {
    const audio = asset(story.id);
    for(const [page,text] of story.paragraphs.entries()){
      const p=audio.paragraphs[page];
      const whole=storyRange(audio,page,text)!;
      assert.equal(whole.source,story.id);
      assert.equal(whole.start,p.words[0].start);
      assert.equal(whole.cues!.length,p.words.length);
      let offset=0;
      for(const sentence of readingSentences(text)){
        const clip=storyRange(audio,page,sentence,offset)!;
        const tokens=[...sentence.matchAll(/\S+/gu)];
        assert.equal(clip.start,p.words[offset].start);
        for (const [i,word] of tokens.entries()){
          const tapped=storyRange(audio,page,sentence,offset,word.index)!;
          assert.equal(tapped.start,p.words[offset+i].start);
          assert.equal(cursor(tapped,tapped.start),word.index);
          assert.equal(cursor(tapped,tapped.end),undefined);
        }
        offset+=tokens.length;
        if(offset<p.words.length)assert.ok(clip.end<=p.words[offset].start);
      }
      assert.equal(offset,p.words.length);
    }
    for (const q of story.questions){
      const page=story.paragraphs.findIndex(p=>p.includes(q.evidence));
      assert.ok(findRange(audio,q.evidence,page),story.id+' '+q.evidence);
    }
  }
});

test('recorded quiz prompts have all answer options in display order',()=>{
  for (const story of catalog)for(const q of story.questions)
    check([q.question,...q.options.map((o,i)=>String.fromCharCode(65+i)+'. '+o)].join(' '));
});

test('practice track IDs resolve to packaged MP3s with positive, separated cues',()=>{
  const tracks = [...read('src/practice-audio.ts').matchAll(/require\('\.\.\/(assets\/spoken\/[^']+)'\)/gu)].map(m=>m[1]);
  assert.ok(tracks.length>0);
  for(const file of tracks)assert.ok(statSync(new URL('../'+file,import.meta.url)).size>0,file);
  assert.equal(prompts.size,promptRows.length);
  const last = new Map<number,number>();
  for(const [key,track,start,end] of promptRows){
    assert.ok(key&&tracks[track]&&start>(last.get(track)??0)&&end>start,key);
    last.set(track,end);
  }
  assert.equal(last.size,tracks.length);
});

test('built-in practice prompts use recordings across all bands',()=>{
  check('Welcome to Sprout Reading! A world in every story.');
  for(const item of lessons('alphabet',catalog,'Starting')){
    check(item.hint);check(item.word);check(soundTip(item.word));check(item.word+' as in '+item.example+'.');
  }
  for(const item of lessons('sight',catalog,'Starting')){
    check(item.word);check(item.example);check(item.word+'. '+item.example);
  }
  for(const item of lessons('counting',catalog,'Starting')){
    check(item.word);check('Tap the stars to count. '+item.hint+'.');
  }
  for (const level of ['Starting','Growing','Stretching'] as const)
    for(const item of lessons('builder',catalog,level)){
      check(item.word);check(item.hint);check(item.example);
    }
  for(const u of path){
    check(u.tip);check(spelling(u.model));check(spelling(u.guide));
    for(const form of u.forms){
      check(spelling(form.target));check(form.passage);check(form.question);form.choices.forEach(check);
    }
  }
  for (const topic of ['tens','sums','patterns'] as const) for(const q of activities(topic)){
    check(q.prompt+' '+q.display.replace(/\+/g,' plus ').replace(/=/g,' equals ').replace(/   /g,', '));check(q.clue);
  }
});

test('speed settings apply to recordings, and no device speech fallback ships',()=>{
  assert.ok(speedFor(.65)<speedFor(.82)&&speedFor(.82)<speedFor(1));
  assert.equal(speedFor(.82),1);
  assert.equal(JSON.parse(read('package.json')).dependencies['expo-speech'],undefined);
  assert.doesNotMatch(read('src/useReadingVoice.ts'),/Speech\.speak|speechSynthesis/);
  assert.doesNotMatch(read('src/ReaderScreen.tsx'),/Use device voice/);
});

test('every saved hint and spoken practice question has a matching clip',async()=>{
  const {practiceModel,practiceQuestions}=await import('../src/phonics-content.ts');
  for(const s of catalog) for(const v of s.vocabulary){check(v.word);check(v.definition);check(v.hint)}
  for(const level of ['Starting','Growing','Stretching'] as const)
    for(const topic of ['phonics','sentences','vocabulary'] as const){
      const model=practiceModel(topic,level);
      check(model.example+'. '+model.explanation);
    }
  for(const q of practiceQuestions){
    if(q.kind==='phonics'){
      check(q.word);
      q.families.forEach(f=>check(f.examples.join('. ')));
      check(q.families.map((f,i)=>'Family '+(i+1)+': '+f.examples.join(', ')+'.').join(' '));
    }else if(q.kind==='sentences'){
      check(q.answer);check(q.prompt);q.words.forEach(check);
      check('The words are: '+q.words.join('. ')+'.');
    }else{
      check(q.context+' '+q.prompt);
      check(q.options.map((option,i)=>'Choice '+(i+1)+': '+option+'.').join(' '));
    }
  }
});
