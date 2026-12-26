/**
 * The ten languages the owner's master handoff requires. This list is the required scope.
 * It does not say a language works: `offered` does, and a language joins it only after every
 * cell of its row in docs/audit/LANGUAGE-MATRIX.md is complete. A translated screen is not enough.
 * Mandarin has two scripts, so the ten languages have eleven codes. `row` is the matrix row.
 *
 * On December 26, 2026 the owner narrowed active work and acceptance to English and Spanish. The other
 * eight stay listed with scope 'future': nothing is deleted, and none can be offered until the owner
 * brings it into scope and its matrix row is complete.
 */
export const languages = [
  { code: 'en', row: 'en', scope: 'current', name: 'English', own: 'English', script: 'Latin', rtl: false },
  { code: 'es', row: 'es', scope: 'current', name: 'Spanish', own: 'Español', script: 'Latin', rtl: false },
  { code: 'fr', row: 'fr', scope: 'future', name: 'French', own: 'Français', script: 'Latin', rtl: false },
  { code: 'ht', row: 'ht', scope: 'future', name: 'Haitian Creole', own: 'Kreyòl ayisyen', script: 'Latin', rtl: false },
  { code: 'pt', row: 'pt', scope: 'future', name: 'Portuguese', own: 'Português', script: 'Latin', rtl: false },
  { code: 'zh-Hans', row: 'zh', scope: 'future', name: 'Mandarin Chinese (Simplified)', own: '简体中文', script: 'Han, Simplified', rtl: false },
  { code: 'zh-Hant', row: 'zh', scope: 'future', name: 'Mandarin Chinese (Traditional)', own: '繁體中文', script: 'Han, Traditional', rtl: false },
  { code: 'ar', row: 'ar', scope: 'future', name: 'Arabic', own: 'العربية', script: 'Arabic', rtl: true },
  { code: 'vi', row: 'vi', scope: 'future', name: 'Vietnamese', own: 'Tiếng Việt', script: 'Latin', rtl: false },
  { code: 'hi', row: 'hi', scope: 'future', name: 'Hindi', own: 'हिन्दी', script: 'Devanagari', rtl: false },
  { code: 'tl', row: 'tl', scope: 'future', name: 'Tagalog', own: 'Tagalog', script: 'Latin', rtl: false },
] as const;

export type LanguageCode = typeof languages[number]['code'];
export const BASE: LanguageCode = 'en';
export const isLanguage = (value: unknown): value is LanguageCode => languages.some(({ code }) => code === value);
/** True for the languages being built and accepted now. A saved choice in a deferred language is still kept. */
export const inScope = (code: LanguageCode) => languages.some(item => item.code === code && item.scope === 'current');
/** The entry for a code. A reader with no saved choice reads in English, as every reader does today. */
export const languageOf = (code?: LanguageCode) => languages.find(item => item.code === (code ?? BASE))!;

/**
 * The languages a family may choose to read in. English is what Sprout teaches today.
 * tests/languages.test.ts refuses any other code here until its matrix row is complete.
 */
export const offered: readonly LanguageCode[] = [BASE];

/**
 * A reader's language choices. Each part is optional and a missing part means English.
 * reading: stories, practice and coaching. screen: buttons and directions.
 * report: what a grown-up reads. home: the language for an explanation when the reader asks for one.
 */
export type LanguageChoices = { reading?: LanguageCode; screen?: LanguageCode; report?: LanguageCode; home?: LanguageCode };
const parts = ['reading', 'screen', 'report', 'home'] as const;

export const validChoices = (value: unknown): value is LanguageChoices =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
  && parts.every(part => { const code = (value as Record<string, unknown>)[part]; return code === undefined || isLanguage(code); });
/** Keeps the four known parts and drops absent ones, so an older save gains nothing. */
export const copyChoices = (choices: LanguageChoices): LanguageChoices =>
  Object.fromEntries(parts.filter(part => choices[part] !== undefined).map(part => [part, choices[part]]));
