/**
 * A letter tile says its sound, never the name of its letter. The key cannot match a printed word, so the
 * short sound of a is never used for the word "a". One sound can have two spellings, such as c and ck.
 */
const same: Record<string, string> = { c: 'k', ck: 'k' };
export const soundKey = (tile: string) => 'sound:' + (same[tile] ?? tile);
