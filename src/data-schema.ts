import {isDraft,copyDraft,validNotes} from './word-path.ts';
import {copyCarry,validCarry} from './carry-over.ts';
import {copyPracticeWords,validPracticeWords} from './practice-words.ts';
import {copySightSets,validSightSets} from './sight-sets.ts';
import {copyStars,validStars} from './stars.ts';
import {copyChoices,isLanguage,validChoices} from './languages.ts';
import type { AppData, Bookmark, Reader, ReadingComfort, SavedWord, Session } from './types';

export function createDefaultData(): AppData {
  return {
    schema: 1,
    activeReaderId: 'reader-1',
    readers: [{ name: 'Reader', id: 'reader-1', level: 'Starting', goal: 10, avatar: 'sprout' }],
    sessions: [], words: [], bookmarks: [], practices: [], favorites: [], customStories: [],
    settings: { textSize: 26, voiceEnabled: false, speechRate: 0.82 },
  };
}

const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const boundedText = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
// Labels stay single-line. Story prose may preserve ordinary pasted whitespace.
const text = (v: unknown, max: number) => boundedText(v, max) && !/[\u0000-\u001f\u007f-\u009f]/u.test(v);
const prose = (v: unknown, max: number) => boundedText(v, max) && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(v);
const number = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number) => number(v, min, max) && Number.isInteger(v);
const array = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;
const levels = ['Starting', 'Growing', 'Stretching'];
export const grades = ['K', '1', '2', '3', '4', '5'] as const;
const comfort = (v: unknown) => v === undefined || (record(v)
  && (v.textSize === undefined || number(v.textSize, 16, 48))
  && (v.speechRate === undefined || number(v.speechRate, .5, 1.5))
  && (v.theme === undefined || ['paper', 'cream', 'night'].includes(v.theme as string))
  && (v.font === undefined || ['book', 'simple'].includes(v.font as string))
  && (v.letterSpacing === undefined || number(v.letterSpacing, 0, 3))
  && (v.lineSpacing === undefined || number(v.lineSpacing, 1.2, 2.5))
  && (v.sentenceFocus === undefined || typeof v.sentenceFocus === 'boolean'));

export function validCustomStory(b: unknown): boolean {
  if (!record(b) || !text(b.id, 100) || !text(b.title, 80) || !text(b.subtitle, 200) || !levels.includes(b.level as string)
    || !text(b.category, 60) || !number(b.readingMinutes, 1, 60) || !text(b.themeColor, 20) || !integer(b.wordCount, 1, 1000)) return false;
  if (!array(b.paragraphs, 100) || b.paragraphs.length === 0 || !b.paragraphs.every(p => prose(p, 5000))) return false;
  if (!array(b.vocabulary, 100) || !b.vocabulary.every(w => record(w) && text(w.word, 80) && prose(w.definition, 1000) && prose(w.hint, 1000))) return false;
  return array(b.questions, 20) && b.questions.length > 0 && b.questions.every(q => record(q) && prose(q.question, 500)
    && array(q.options, 6) && q.options.length >= 2 && q.options.every(o => prose(o, 500)) && integer(q.correctIndex, 0, q.options.length - 1)
    && prose(q.evidence, 3000) && prose(q.explanation, 1500));
}

/** Reject malformed saves rather than quietly replacing or partially discarding them. */
export function validateAppData(value: unknown): value is AppData {
  if (!record(value) || value.schema !== 1 || !text(value.activeReaderId, 80)) return false;
  if (!array(value.readers, 8) || value.readers.length === 0 || !array(value.sessions, 5_000)
    || !array(value.words, 5_000) || !array(value.bookmarks, 100) || !record(value.settings)) return false;
  const readers = value.readers;
  if (!readers.every((r): r is Reader => record(r) && text(r.id, 80) && text(r.name, 30)
    && typeof r.level === 'string' && levels.includes(r.level) && integer(r.goal, 1, 60) && text(r.avatar, 40) && comfort(r.comfort)
    && (r.paper===undefined||validNotes(r.paper))
    && (r.carry===undefined||validCarry(r.carry))
    && (r.minutes===undefined||[5,10,15,20].includes(r.minutes as number))
    && (r.paperSteps===undefined||integer(r.paperSteps,0,Number.MAX_SAFE_INTEGER))
    && (r.path===undefined||isDraft(r.path))
    && (r.grade===undefined||(grades as readonly unknown[]).includes(r.grade))
    && (r.practiceWords===undefined||validPracticeWords(r.practiceWords))
    && (r.sightSets===undefined||validSightSets(r.sightSets))
    && (r.stars===undefined||validStars(r.stars))
    && (r.languages===undefined||validChoices(r.languages))
    && [r.quiet,r.spanish,r.groupShelf,r.readWithMe].every(v=>v===undefined||typeof v==='boolean'))) return false;
  const readerIds = new Set(readers.map(r => r.id));
  if (readerIds.size !== readers.length || !readerIds.has(value.activeReaderId as string)) return false;
  if (!value.sessions.every((s): s is Session => record(s) && text(s.id, 100)
    && typeof s.readerId === 'string' && readerIds.has(s.readerId) && text(s.storyId, 100)
    && text(s.completedAt, 48) && Number.isFinite(Date.parse(s.completedAt as string))
    && number(s.seconds, 0, 86_400) && integer(s.total, 1, 100) && integer(s.correct, 0, s.total as number)
    && array(s.answers, 100) && s.answers.length === s.total && s.answers.every(a => integer(a, 0, 20))
    && typeof s.usedListening === 'boolean' && (s.language === undefined || isLanguage(s.language)))) return false;
  if (!value.words.every((w): w is SavedWord => record(w) && typeof w.readerId === 'string' && readerIds.has(w.readerId)
    && text(w.storyId, 100) && text(w.word, 80) && prose(w.definition, 1_000) && prose(w.hint, 1_000)
    && (w.sentence === undefined || prose(w.sentence, 1_000)) && (w.own === undefined || typeof w.own === 'boolean')
    && typeof w.mastered === 'boolean' && (w.language === undefined || isLanguage(w.language)))) return false;
  if (!value.bookmarks.every((b): b is Bookmark => record(b) && typeof b.readerId === 'string'
    && readerIds.has(b.readerId) && text(b.storyId, 100) && integer(b.page, 0, 500)
    && (b.sentence === undefined || integer(b.sentence, 0, 10000))
    && (b.seconds === undefined || number(b.seconds, 0, 86_400)))) return false;
  const s = value.settings;
  if (!(number(s.textSize, 16, 48) && typeof s.voiceEnabled === 'boolean' && number(s.speechRate, 0.5, 1.5))) return false;
  if (value.parentLock !== undefined && (!record(value.parentLock) || typeof value.parentLock.salt !== 'string' || !/^[a-f0-9]{32}$/i.test(value.parentLock.salt)
    || typeof value.parentLock.hash !== 'string' || !/^[a-f0-9]{64}$/i.test(value.parentLock.hash))) return false;
  if (value.practices !== undefined && (!array(value.practices, 5000) || !value.practices.every(p => record(p) && text(p.id, 100)
    && typeof p.readerId === 'string' && readerIds.has(p.readerId) && ['phonics', 'sentences', 'vocabulary', 'alphabet', 'counting', 'sight', 'builder', 'blend', 'tens', 'patterns', 'sums', 'review', 'path', 'bigwords'].includes(p.activity as string)
    && (p.attempts === undefined || (array(p.attempts, 5) && p.attempts.length === p.total
      && p.attempts.every(a => record(a) && text(a.key, 104) && typeof a.right === 'boolean')
      && p.attempts.filter(a => record(a) && a.right).length === p.correct))
    && (p.language === undefined || isLanguage(p.language))
    && integer(p.total, 1, 100) && integer(p.correct, 0, p.total as number) && text(p.completedAt, 48) && Number.isFinite(Date.parse(p.completedAt as string))))) return false;
  if (value.favorites !== undefined && (!array(value.favorites, 1000) || !value.favorites.every(f => record(f) && typeof f.readerId === 'string'
    && readerIds.has(f.readerId) && text(f.storyId, 100)))) return false;
  if (value.customStories !== undefined && (!array(value.customStories, 100) || !value.customStories.every(validCustomStory))) return false;
  return true;
}

const comfortKeys = ['textSize', 'speechRate', 'theme', 'font', 'letterSpacing', 'lineSpacing', 'sentenceFocus'] as const;
function copyComfort(value: ReadingComfort): ReadingComfort {
  // An absent preference must not shadow a device default after restoration.
  return Object.fromEntries(comfortKeys.filter(key => value[key] !== undefined).map(key => [key, value[key]]));
}

/** Copy validated data, retaining known fields and dropping absent preference keys. */
export function copyAppData(data: AppData): AppData {
  return {
    schema: 1, activeReaderId: data.activeReaderId,
    readers: data.readers.map(({ id, name, level, goal, avatar, comfort, quiet, spanish, groupShelf, path, paper, carry, minutes, paperSteps, grade, readWithMe, practiceWords, sightSets, stars, languages }) =>
      ({ id, name, level, goal, avatar, ...(paper?{paper:paper.map(({unit,independent,date})=>({unit,independent,date}))}:{}), ...(carry?{carry:copyCarry(carry)}:{}), ...(minutes!==undefined?{minutes}:{}), ...(paperSteps!==undefined?{paperSteps}:{}), ...(path?{path:copyDraft(path)}:{}), ...(quiet!==undefined?{quiet}:{}), ...(spanish!==undefined?{spanish}:{}), ...(groupShelf!==undefined?{groupShelf}:{}), ...(grade!==undefined?{grade}:{}), ...(readWithMe!==undefined?{readWithMe}:{}), ...(practiceWords?{practiceWords:copyPracticeWords(practiceWords)}:{}), ...(sightSets?{sightSets:copySightSets(sightSets)}:{}), ...(stars?{stars:copyStars(stars)}:{}), ...(languages?{languages:copyChoices(languages)}:{}), ...(comfort ? { comfort: copyComfort(comfort) } : {}) })),
    sessions: data.sessions.map(({ id, readerId, storyId, completedAt, seconds, correct, total, answers, usedListening, language }) =>
      ({ id, readerId, storyId, completedAt, seconds, correct, total, answers: [...answers], usedListening, ...(language !== undefined ? { language } : {}) })),
    words: data.words.map(({ readerId, storyId, word, definition, hint, mastered, sentence, own, language }) =>
      ({ readerId, storyId, word, definition, hint, mastered, ...(sentence !== undefined ? { sentence } : {}), ...(own !== undefined ? { own } : {}), ...(language !== undefined ? { language } : {}) })),
    bookmarks: data.bookmarks.map(({ readerId, storyId, page, sentence, seconds }) => ({ readerId, storyId, page, ...(sentence !== undefined ? { sentence } : {}), seconds: seconds ?? 0 })),
    settings: { textSize: data.settings.textSize, voiceEnabled: data.settings.voiceEnabled, speechRate: data.settings.speechRate },
    ...(data.parentLock ? { parentLock: { salt: data.parentLock.salt, hash: data.parentLock.hash } } : {}),
    practices: (data.practices ?? []).map(({ id, readerId, activity, correct, total, completedAt, attempts, language }) => ({ id, readerId, activity, correct, total, completedAt, ...(attempts ? { attempts: attempts.map(({key,right}) => ({key,right})) } : {}), ...(language !== undefined ? { language } : {}) })),
    favorites: (data.favorites ?? []).map(({ readerId, storyId }) => ({ readerId, storyId })),
    customStories: (data.customStories ?? []).map(({ id, title, subtitle, level, category, readingMinutes, themeColor, paragraphs, vocabulary, questions, wordCount }) =>
      ({ id, title, subtitle, level, category, readingMinutes, themeColor, paragraphs: [...paragraphs],
        vocabulary: vocabulary.map(({ word, definition, hint }) => ({ word, definition, hint })),
        questions: questions.map(({ question, options, correctIndex, evidence, explanation }) => ({ question, options: [...options], correctIndex, evidence, explanation })), wordCount })),
  };
}
