import type { Grade, Level, Story } from './types';
import { gradeLabel } from './reader-profile.ts';

/**
 * What a grown-up sees on a book or an exercise: its topic, about which grade it reads at, and the Florida
 * B.E.S.T. benchmarks it connects to. The labels change no story, score or suggestion.
 *
 * The grades are estimates. Each passage was measured with the Flesch-Kincaid formula and kept inside the range of
 * its reading group: Starting K to 2, Growing 2 to 4, Stretching 4 to 5. `docs/BOOK-LABELS.md` explains the method
 * and what still needs a teacher's review.
 */
const byGrade: Record<Grade, string> = {
  K: 'light-on-the-path room-on-the-bench a-home-for-pip',
  '1': 'the-red-kite the-missing-mitten maxs-first-swim the-color-hunt the-rainy-day-band the-little-boat a-kind-hello',
  '2': 'tiny-seeds-big-change a-moonlit-look the-busy-bee the-library-cat a-snack-to-share what-makes-a-shadow a-nest-in-the-tree meet-the-penguins the-lost-button wheels-that-help',
  '3': 'a-better-route the-map-in-the-attic the-secret-of-the-tide-pool the-robot-with-a-job the-soup-day-surprise the-snow-day-invention',
  '4': 'the-garden-sign the-night-the-lights-went-out a-bridge-for-beetles how-butterflies-grow a-letter-for-grandpa the-tree-that-shares the-rooftop-garden the-great-paper-plane-test the-owl-after-dark milo-and-the-museum the-team-with-no-captain where-rain-comes-from the-neighborhood-radio a-market-full-of-math the-invention-club the-chessboard-at-the-park',
  '5': 'the-silent-rehearsal what-the-rain-revealed the-last-seat-on-the-ferry a-message-in-two-languages the-baobabs-long-story the-water-watchers a-story-worth-saving why-the-coral-reef-matters the-garden-on-the-bus following-the-monarchs the-day-the-river-changed the-museum-of-small-things how-a-city-stays-cool the-long-way-home stars-over-the-desert the-sound-of-a-team the-book-bicycle a-fair-test',
};
const grades = new Map(Object.entries(byGrade).flatMap(([grade, ids]) => ids.split(' ').map(id => [id, grade as Grade] as const)));
export const allGrades: Grade[] = ['K', '1', '2', '3', '4', '5'];

type Labelled = Pick<Story, 'id' | 'category'> & Partial<Pick<Story, 'genre' | 'gradeLevel' | 'benchmarks'>>;
/** A family's own story has no grade. */
export function gradeOf(story: Labelled): Grade | undefined {
  return allGrades.find(grade => story.gradeLevel === gradeLabel(grade)) ?? grades.get(story.id);
}
export const shortGrade = (grade: Grade) => grade === 'K' ? 'Kindergarten' : 'Grade ' + grade;

/** Prose and poetry for a made-up story, central idea for a true one, and finding a word's meaning for both. */
export function benchmarksOf(story: Labelled): string[] {
  if (story.benchmarks?.length) return story.benchmarks;
  const grade = gradeOf(story);
  if (!grade) return [];
  return [`ELA.${grade}.R.${story.genre === 'Nonfiction' ? '2.2' : '1.1'}`, grade === 'K' ? 'ELA.K.V.1.2' : `ELA.${grade}.V.1.3`];
}

/** Six shelves, in the order the library shows them. */
export const bookTopics = {
  'Friends and feelings': ['Friendship', 'Kindness', 'Teamwork', 'Courage', 'Perspective', 'Communication'],
  'Family and community': ['Family', 'Community', 'Family and memory', 'Inclusive design'],
  'Adventure and mystery': ['Adventure', 'Mystery', 'Discovery', 'Observation'],
  'Animals and nature': ['Nature facts', 'Animal facts', 'Ocean facts', 'Nature', 'Nature and care'],
  'Science and space': ['Science adventure', 'Space facts', 'Everyday science', 'Weather facts', 'Science facts', 'Everyday math'],
  'Making and solving': ['Problem solving', 'Making things', 'Creativity', 'Creative thinking'],
} as const;
export type BookTopic = keyof typeof bookTopics | 'Family stories';
export const topicOrder = [...Object.keys(bookTopics), 'Family stories'] as BookTopic[];
const topicFor = new Map(Object.entries(bookTopics).flatMap(([topic, list]) => list.map(category => [category as string, topic as BookTopic] as const)));
export const topicOf = (story: Pick<Story, 'category'>): BookTopic => topicFor.get(story.category) ?? 'Family stories';

const reading: Record<Level, string> = { Starting: '1', Growing: '2', Stretching: '3' };
/** The benchmark an exercise connects to. */
export function exerciseBenchmark(id: string, level: Level = 'Starting'): string {
  switch (id) {
    case 'alphabet': case 'blend': case 'path': return 'ELA.K.F.1.3';
    case 'sight': return 'ELA.K.F.1.4';
    case 'phonics': return level === 'Starting' ? 'ELA.K.F.1.3' : 'ELA.1.F.1.3';
    case 'sentences': return `ELA.${reading[level]}.C.3.1`;
    case 'vocabulary': case 'builder': case 'review': return `ELA.${reading[level]}.V.1.3`;
    case 'counting': return 'MA.K.NSO.1.1';
    case 'tens': return 'MA.K.NSO.2.2';
    case 'patterns': return 'MA.1.NSO.1.1';
    case 'sums': return 'MA.1.NSO.2.2';
    default: return '';
  }
}
/** "Grade 1 · ELA.1.F.1.3", from the code itself so the two always agree. */
export const exerciseLine = (id: string, level?: Level) => {
  const code = exerciseBenchmark(id, level);
  return code ? `${shortGrade(code.split('.')[1] as Grade)} · ${code}` : '';
};
