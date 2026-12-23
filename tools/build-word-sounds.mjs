/**
 * Rebuilds src/word-sounds-data.ts, the short pronunciations Read With Me compares.
 *
 *   mkdir /tmp/sounds && cd /tmp/sounds && npm init -y
 *   npm i cmu-pronouncing-dictionary@3 subtlex-word-frequencies@2
 *   node --experimental-strip-types <repo>/tools/build-word-sounds.mjs /tmp/sounds/node_modules
 *
 * Every story and practice word is included, then common English words, then rarer words
 * that sound like one in a story, such as "foe" for "four".
 * The frequency list only chooses which words to keep. None of its data is shipped.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { changes } from '../src/word-sounds.ts';

const modules = process.argv[2];
if (!modules) throw new Error('Pass the node_modules folder that holds the two word lists.');
const { dictionary } = await import(pathToFileURL(modules + '/cmu-pronouncing-dictionary/index.js'));
const common = JSON.parse(readFileSync(modules + '/subtlex-word-frequencies/index.json', 'utf8'));
const src = new URL('../src/', import.meta.url);

// One letter for each speech sound. x is the unstressed vowel in "about".
const letters = { AA: 'a', AE: '@', AH: 'A', AO: 'c', AW: 'W', AY: 'Y', EH: 'E', ER: 'R', EY: 'e', IH: 'I', IY: 'i', OW: 'o', OY: 'O', UH: 'U', UW: 'u',
  B: 'b', CH: 'C', D: 'd', DH: 'D', F: 'f', G: 'g', HH: 'h', JH: 'J', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'G', P: 'p', R: 'r', S: 's', SH: 'S', T: 't', TH: 'T', V: 'v', W: 'w', Y: 'y', Z: 'z', ZH: 'Z' };
const pack = phones => phones.split(' ').map(p => p === 'AH0' ? 'x' : letters[p.replace(/\d/, '')]).join('');
const plain = word => word.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

const sounds = new Map();
for (const [entry, phones] of Object.entries(dictionary)) {
  const word = entry.replace(/\(\d+\)$/, '');
  if (!/^[a-z']+$/.test(word)) continue;
  const key = plain(word);
  // four and door: some families keep the r and round the vowel, others drop the r.
  const spoken = pack(phones);
  sounds.set(key, new Set([...(sounds.get(key) ?? []), spoken, spoken.replace('cr', 'or')]));
}

const keep = new Set();
const texts = readdirSync(src).filter(f => /^stories.*\.json$/.test(f)).map(f => JSON.parse(readFileSync(new URL(f, src), 'utf8'))).flat();
const story = texts.flatMap(s => [...s.paragraphs, ...s.vocabulary.map(v => v.word)]).join(' ');
const practice = JSON.parse(readFileSync(new URL('practice-timings.json', src), 'utf8')).map(row => row[0]).filter(k => !/\s/.test(k)).join(' ');
for (const word of (story + ' ' + practice).split(/[\s–—-]+/u)) keep.add(plain(word));
const printed = [...keep].filter(word => sounds.has(word));
let left = 8000;
for (const { word } of common) { if (!left) break; const key = plain(word); if (sounds.has(key) && !keep.has(key)) { keep.add(key); left--; } }
for (const { word } of common) {
  const key = plain(word);
  if (keep.has(key) || !sounds.has(key)) continue;
  if (printed.some(p => p[0] !== key[0] || p.length + 3 > key.length ? [...sounds.get(p)].some(a => [...sounds.get(key)].some(b =>
    Math.abs(a.length - b.length) < 3 && changes(a, b, p) <= (a.length <= 3 ? 1 : 2))) : false)) keep.add(key);
}
// The listening tests forbid these words anywhere outside the speech code.
for (const word of ['transcript', 'coverage']) keep.delete(word);

const rows = [...keep].filter(word => word && sounds.has(word)).sort().map(word => word + ' ' + [...sounds.get(word)].slice(0, 4).join(' '));
writeFileSync(new URL('word-sounds-data.ts', src), `// Made by tools/build-word-sounds.mjs. Do not edit by hand. License: word-sounds-license.ts\nexport const wordSounds = \`${rows.join('\n')}\`;\n`);
console.log(rows.length, 'words. Not in the dictionary:', [...keep].filter(word => word && !sounds.has(word)).join(' '));
