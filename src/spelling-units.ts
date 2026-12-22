/** One tile is one sound. "a_e" is one vowel tile wrapped around the next sound: c.a_e.k spells cake. */
export function spellUnits(word: string): string {
  const parts = word.split('.');
  let out = '';
  for (let i = 0; i < parts.length; i++) {
    const split = /^([aeiou])_e$/.exec(parts[i]);
    if (split && parts[i + 1]) { out += split[1] + parts[i + 1] + 'e'; i++; } else out += parts[i];
  }
  return out;
}
export const isTile = (t: unknown): t is string => typeof t === 'string' && /^(?:[a-z]{1,3}|[aeiou]_e)$/.test(t);
