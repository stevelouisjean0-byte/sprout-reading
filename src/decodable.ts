/**
 * A spelling check for authored lesson passages. It asks whether each word can be
 * split into letters and patterns taught so far. It cannot hear a word: "said" is spelled
 * with taught letters but is not regular, so irregular words must be listed by a person.
 */
const single = 'abcdefghijklmnopqrstuvwxyz'.split('');
const teams = ['sh','ch','th','wh','ng','ck','ff','ll','ss','zz','tch','dge','igh','ee','ai','oa','oo','ea','ay','oi','oy','ou','ow','aw','au','ar','or','er','ir','ur','ew','ie','ue','kn','wr','ph'];

export function canDecode(word: string, taught: readonly string[]): boolean {
  const w = word.toLowerCase();
  const known = new Set([...single, ...taught]);
  // A team that is not taught yet must not be read as two separate letters.
  const blocked = teams.filter(t => !known.has(t));
  if (blocked.some(t => w.includes(t))) return false;
  // Vowel, consonant, silent e: "make" needs the a_e pattern.
  const split = /^(?:[a-z]*[^aeiou])?([aiou])[^aeiouwxy]e$/.exec(w);
  if (split && !known.has(split[1] + '_e')) return false;
  return /[aeiouy]/.test(w);
}

export function passageReport(text: string, taught: readonly string[], irregular: readonly string[]) {
  const words = text.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
  const listed = new Set(irregular.map(w => w.toLowerCase()));
  const outside = [...new Set(words.filter(w => !listed.has(w) && !canDecode(w.replace(/'/g, ''), taught)))];
  const misses = words.filter(w => outside.includes(w)).length;
  return { total: words.length, percent: words.length ? Math.round(100 * (words.length - misses) / words.length) : 0, outside };
}
