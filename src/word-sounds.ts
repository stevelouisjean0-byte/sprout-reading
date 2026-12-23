import { wordSounds } from './word-sounds-data.ts';

/**
 * Could the word the device heard be the printed word, said the way a family or
 * community says it?
 *
 * The device returns whole words. A child who reads "with" as "wif" may come back as
 * "whiff", and "test" as "tess". Both are the word on the page. These rules compare
 * sounds, not spelling, and lean toward yes. They are never a pronunciation score.
 *
 * They cover patterns common in African American, Southern and Caribbean English, in
 * English shaped by Spanish, Haitian Creole and other home languages, and in young
 * children's speech. No reader is asked about or labeled with any of them.
 */

const vowels = 'a@AcWYERIieoOUux';
const isVowel = (sound: string | undefined) => !!sound && vowels.includes(sound);
const voiced = 'bdDgvzZJmnGlrwy';

/** Printed sound, then the sounds that can stand in for it anywhere in a word. */
const swaps: Record<string, string> = {
  T: 'tfsd', D: 'dvzt', v: 'bwf', b: 'v', w: 'v', f: 'p', p: 'b', C: 'S', S: 'Cs', J: 'yZC', y: 'J', z: 's', Z: 'SJ', l: 'r', r: 'l',
  I: 'i', i: 'I', U: 'u', u: 'U', a: 'cA', c: 'ao', A: 'ac', '@': 'aAE', E: 'e', e: 'E', o: 'c', W: 'a', O: 'co', R: 'AEUx',
};
/** The last sound of a word often loses its voice, as in "bed" said like "bet". */
const lastSwaps: Record<string, string> = { b: 'p', d: 't', g: 'k', v: 'f', J: 'C', n: 'G', m: 'n', G: 'n', R: 'x' };

function swapped(printed: string, i: number, heard: string, vowelCount: number) {
  const sound = printed[i], next = printed[i + 1], last = i === printed.length - 1;
  // An unstressed vowel can turn into any other, unless it is the only one: "the" and "duh".
  if (sound === 'x') return vowelCount > 1 ? isVowel(heard) : 'AaIEU'.includes(heard);
  if (swaps[sound]?.includes(heard)) return true;
  if (last && lastSwaps[sound]?.includes(heard)) return true;
  // pen and pin, ten and tin
  if (sound === 'E' && heard === 'I') return 'nmG'.includes(next ?? '-');
  // ride said like "rad", my said like "ma"
  if (sound === 'Y') return 'a@'.includes(heard) && (last || voiced.includes(next));
  if (sound === 'I' && heard === '@') return next === 'G' && printed[i - 1] === 'T';
  // young readers: rabbit and wabbit, light and yight, car and tar
  if (next && isVowel(next) && ((sound === 'r' && heard === 'w') || (sound === 'l' && 'wy'.includes(heard))
    || (i === 0 && ((sound === 'k' && heard === 't') || (sound === 'g' && heard === 'd') || (sound === 's' && heard === 'T'))))) return true;
  // water and better, where t and d sound the same
  if ('td'.includes(sound) && 'td'.includes(heard)) return i > 0 && isVowel(next) && (isVowel(printed[i - 1]) || 'rn'.includes(printed[i - 1]));
  return heard === 'x' && isVowel(sound) && vowelCount > 1;
}

function mayDrop(printed: string, i: number, word: string) {
  const sound = printed[i], before = printed[i - 1], next = printed[i + 1];
  const consonantsAfter = ![...printed.slice(i + 1)].some(isVowel);
  // test, cold, desk, months, friends
  if (i > 0 && !isVowel(before) && !isVowel(sound) && consonantsAfter && 'tdkpszTDfJ'.includes(sound)) return true;
  if ('td'.includes(sound) && before === 'n') return true;
  // sister, four, help, school
  if ((sound === 'r' || sound === 'l') && isVowel(before) && !isVowel(next)) return true;
  if (sound === 'h' && i === 0) return true;
  if (sound === 'y' && (next === 'u' || next === 'U' || (i === 0 && 'iI'.includes(next)))) return true;
  // about and "bout"
  if (sound === 'x' && i === 0) return true;
  // two dogs, she walks, he jumped
  if (/[^aiu]s$/.test(word) && word.length > 3 && 'sz'.includes(sound) && !next) return true;
  if (/e[sd]$/.test(word) && 'Ix'.includes(sound) && 'zd'.includes(next ?? '-') && i === printed.length - 2) return true;
  return false;
}

function mayAdd(printed: string, i: number, heard: string, j: number) {
  const sound = heard[j];
  // school and "eschool"
  if (i === 0 && j === 0 && isVowel(sound)) return printed[0] === 's' && !isVowel(printed[1]);
  if (i === 0 && j === 0 && sound === 'h') return isVowel(printed[0]);
  if (sound === 'y') return heard[j + 1] === 'u';
  // he walk and "he walks"
  if (i === printed.length && j === heard.length - 1) return 'sz'.includes(sound) && !'szSCJZ'.includes(printed[i - 1]);
  return sound === 'r' && heard[j - 1] === 'c' && printed[i] === 'S';
}

/** How many accepted changes separate two pronunciations. Infinity means a different word. */
export function changes(printed: string, heard: string, word: string, guessed = false) {
  const vowelCount = [...printed].filter(isVowel).length;
  const width = heard.length + 1;
  const best = new Array<number>((printed.length + 1) * width).fill(Infinity);
  best[0] = 0;
  const reach = (i: number, j: number, cost: number) => {
    const at = i * width + j;
    if (cost < best[at]) best[at] = cost;
  };
  for (let i = 0; i <= printed.length; i++) for (let j = 0; j <= heard.length; j++) {
    const cost = best[i * width + j];
    if (cost === Infinity) continue;
    if (i < printed.length && j < heard.length) {
      if (printed[i] === heard[j]) reach(i + 1, j + 1, cost);
      else if (swapped(printed, i, heard[j], vowelCount) || (guessed && isVowel(printed[i]) && isVowel(heard[j]))) reach(i + 1, j + 1, cost + 1);
      // ask and "aks"
      if (printed.startsWith('sk', i) && heard.startsWith('ks', j)) reach(i + 2, j + 2, cost + 1);
    }
    if (i < printed.length && mayDrop(printed, i, word)) reach(i + 1, j, cost + 1);
    if (j < heard.length && mayAdd(printed, i, heard, j)) reach(i, j + 1, cost + 1);
  }
  return best[best.length - 1];
}

let table: Map<string, string[]> | undefined;
function soundsOf(word: string): string[] {
  table ??= new Map(wordSounds.split('\n').map(row => {
    const [name, ...sounds] = row.split(' ');
    return [name, sounds];
  }));
  const known = table.get(word);
  if (known) return known;
  // rinsed from rinse, sunnier from sunny
  const possible = [guess(word)];
  for (const [ending, stems, tail] of [['ed', ['', 'e'], 'd'], ['ing', ['', 'e'], 'IG'], ['es', ['', 'e'], 'Iz'], ['s', [''], 'z'], ['er', ['', 'e'], 'R']] as const) {
    if (!word.endsWith(ending)) continue;
    for (const stem of stems) {
      const base = word.length > 4 && table.get(word.slice(0, -ending.length) + stem);
      if (base) possible.push(...base.map(sounds => sounds + tail));
    }
  }
  return possible;
}

// The common sound for each spelling, longest first. Used only for words the list lacks,
// such as a name in a family story or "mouf" from the device.
const spellings: [string, string][] = ([
  ['tch', 'C'], ['dge', 'J'], ['igh', 'Y'], ['ch', 'C'], ['sh', 'S'], ['th', 'T'], ['ph', 'f'], ['wh', 'w'], ['qu', 'kw'], ['ck', 'k'], ['ng', 'G'], ['nk', 'Gk'], ['ah', 'a'], ['wa', 'wa'],
  ['ee', 'i'], ['ea', 'i'], ['ie', 'i'], ['oo', 'u'], ['ew', 'u'], ['ue', 'u'], ['ai', 'e'], ['ay', 'e'], ['ey', 'e'], ['oa', 'o'], ['oe', 'o'], ['ow', 'o'], ['ou', 'W'],
  ['oi', 'O'], ['oy', 'O'], ['au', 'c'], ['aw', 'c'], ['ar', 'ar'], ['or', 'cr'], ['er', 'R'], ['ir', 'R'], ['ur', 'R'],
  ['a', '@'], ['e', 'E'], ['i', 'I'], ['o', 'a'], ['u', 'A'], ['c', 'k'], ['j', 'J'], ['q', 'k'], ['x', 'ks'],
]);
const longVowel: Record<string, string> = { a: 'e', e: 'i', i: 'Y', o: 'o', u: 'u' };
function guess(word: string) {
  let rest = word.replace(/([^aeiou])\1/g, '$1'), sounds = '';
  while (rest) {
    const silentE = /^([aeiou])([^aeiouxy])e$/.exec(rest);
    if (silentE) { sounds += longVowel[silentE[1]] + guess(silentE[2]); break; }
    if (sounds && /^[^aeiou]?le$/.test(rest)) { sounds += rest.slice(0, -2) + 'xl'; break; }
    if ([...sounds].some(isVowel)) {
      if (rest === 'e') break;
      if (rest === 'ed') { sounds += /[td]$/.test(sounds) ? 'Id' : 'd'; break; }
      if (rest === 'es') { sounds += /[szSCJ]$/.test(sounds) ? 'Iz' : 'z'; break; }
    }
    if (sounds && (rest === 'a' || rest === 'o' || rest === 'y')) { sounds += rest === 'a' ? 'x' : rest === 'o' ? 'o' : 'i'; break; }
    const [letters, sound] = spellings.find(([spelling]) => rest.startsWith(spelling)) ?? [rest[0], rest[0]];
    sounds += sound;
    rest = rest.slice(letters.length);
  }
  return sounds;
}

// Everyday spellings the device writes for relaxed speech, and a few swaps no sound rule covers.
const familiar: Record<string, string> = {
  the: 'da de tha duh thee a', of: 'a o uh ov off', and: 'an n in', them: 'em', because: 'cause cuz cus coz', ask: 'axe ax acts', asked: 'ax axed ast',
  going: 'gone goin', nothing: 'nuttin nuthin', something: 'sumthin sumptin', little: 'lil', children: 'chirren', library: 'liberry', probably: 'prolly',
  your: 'yo ya', you: 'ya yuh', for: 'fo fer', to: 'ta tuh', my: 'mah', isnt: 'aint', wasnt: 'wadnt', yes: 'yeah yep', get: 'git', just: 'jus jist',
  pretty: 'purdy purty', aunt: 'ant auntie', grandma: 'gramma granma', grandpa: 'grampa granpa', mama: 'momma mamma', mister: 'mr', street: 'skreet',
  these: 'dese deez dees', those: 'dose doze', there: 'deir dere', their: 'deir dere', they: 'dey', both: 'bof boff', from: 'fum frum',
  okay: 'ok', oh: 'o', our: 'are', are: 'our', were: 'was', until: 'til till', though: 'tho', through: 'thru', was: 'wuz',
};
const spelledOut: Record<string, string> = Object.fromEntries(('im:iam ill:iwill id:iwould ive:ihave its:itis thats:thatis whats:whatis heres:hereis theres:thereis lets:letus hes:heis shes:sheis '
  + 'were:weare theyre:theyare youre:youare well:wewill hell:hewill shell:shewill theyll:theywill youll:youwill itll:itwill dont:donot cant:cannot wont:willnot didnt:didnot doesnt:doesnot '
  + 'isnt:isnot arent:arenot wasnt:wasnot werent:werenot couldnt:couldnot wouldnt:wouldnot shouldnt:shouldnot hasnt:hasnot havent:havenot').split(' ').map(pair => pair.split(':')));

/** Both words are lowercase letters and numbers only, as normalize() returns them. */
export function soundsLike(printed: string, heard: string): boolean {
  if (!printed || !heard) return false;
  if (printed === heard || spelledOut[printed] === heard || spelledOut[heard] === printed) return true;
  if (familiar[printed]?.split(' ').includes(heard)) return true;
  const page = soundsOf(printed), said = soundsOf(heard);
  // Letters only hint at the vowels in a name or a rare word.
  const guessed = !table!.has(printed) || !table!.has(heard);
  return page.some(p => said.some(h => {
    if (Math.abs(p.length - h.length) > 3) return false;
    // One change in a tiny word already makes another word. Longer words have more room.
    const room = p.length <= 3 ? 1 : p.length <= 5 ? 2 : 3;
    return changes(p, h, printed, guessed) <= room;
  }));
}

/** Two spellings of one sound, such as "two" and "to". */
export const sameSound = (a: string, b: string) => a === b || soundsOf(a).some(sounds => soundsOf(b).includes(sounds));
