import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import type {Story} from '../src/types.ts';
import {normalize,tokenize} from '../src/reading-engine.ts';
const read=(path:string)=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const stories:Story[]=['stories.json','stories-starting.json','stories-growing.json','stories-stretching.json'].flatMap(file=>read('../src/'+file));
const manifest=read('../src/catalog-expansion.json') as {id:string;level:string;setting:string;region:string;genre:string}[];

test('the multicultural catalog contains exactly61 distinct stories, with21 Starting and20 in each of the other groups',()=>{
 assert.equal(stories.length,61);assert.equal(new Set(stories.map(s=>s.id)).size,61);
 for(const level of ['Growing','Stretching'])assert.equal(stories.filter(s=>s.level===level).length,20,level);assert.equal(stories.filter(s=>s.level==='Starting').length,21,'Starting');
 assert.equal(manifest.length,54);
 for(const m of manifest){const found=stories.find(s=>s.id===m.id);assert.ok(found,m.id);assert.equal(found.level,m.level,m.id);assert.ok(m.setting&&m.region&&m.genre,m.id);}
});

test('all183 questions have distinct choices, valid answers, and supporting text from their passage',()=>{
 let count=0;
 for(const s of stories){
  assert.equal(s.questions.length,3,s.id);
  const passage=s.paragraphs.join(' ').replace(/\s+/g,' ');
  for(const q of s.questions){
   count++;assert.ok(q.question.trim().endsWith('?'),`${s.id}: question`);
   assert.ok(q.options.length>=3&&q.options.length<=4,s.id);
   assert.equal(new Set(q.options.map(x=>x.trim().toLowerCase())).size,q.options.length,`${s.id}: distinct options`);
   assert.ok(Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<q.options.length,s.id);
   assert.ok(passage.includes(q.evidence.replace(/\s+/g,' ')),`${s.id}: evidence ${q.evidence}`);
   assert.ok(q.explanation.trim().length>15,`${s.id}: explanation`);
  }
 }
 assert.equal(count,183);
});

test('all244 vocabulary entries occur in their story and include a definition and help',()=>{
 let count=0;
 for(const s of stories){
  assert.equal(s.vocabulary.length,4,s.id);
  const words=new Set(tokenize(s.paragraphs.join(' ')).map(normalize));
  assert.equal(new Set(s.vocabulary.map(v=>normalize(v.word))).size,4,s.id);
  for(const v of s.vocabulary){count++;assert.ok(words.has(normalize(v.word)),`${s.id}: ${v.word}`);assert.ok(v.definition.trim().length>=4&&v.hint.trim().length>=8,`${s.id}: ${v.word}`);}
 }
 assert.equal(count,244);
});

test('story word counts, estimated minutes and bounded pages match actual content',()=>{
 for(const s of stories){
  const count=tokenize(s.paragraphs.join(' ')).length;
  assert.equal(s.wordCount,count,`${s.id}: wordCount`);
  assert.equal(s.readingMinutes,Math.max(1,Math.ceil(count/60)),`${s.id}: estimate`);
  assert.ok(s.paragraphs.length>=3&&s.paragraphs.length<=8,s.id);
  for(const paragraph of s.paragraphs){assert.ok(paragraph.trim().length>0,s.id);assert.ok(tokenize(paragraph).length<=80,`${s.id}: long page`);}
 }
});

test('all61 stories have their own packaged cover asset',()=>{
 const covers=readFileSync(new URL('../src/story-covers.ts',import.meta.url),'utf8');
 for(const s of stories){
  assert.ok(covers.includes(`'${s.id}': require(`),s.id);
  assert.ok(existsSync(new URL(`../assets/illustrations/${s.id}.jpg`,import.meta.url)),s.id);
 }
});
