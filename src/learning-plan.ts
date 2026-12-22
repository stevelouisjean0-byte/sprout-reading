import type { Level, Session, Story } from './types';
import { localDateKey, readingRecommendation } from './reading-engine.ts';

type Practice = { activity: string; correct: number; total: number; completedAt: string };
type Scored = { correct: number; total: number };
export type LearningPlan = {
  headline: string; reason: string; storyId: string;
  focus: 'comprehension' | 'vocabulary' | 'phonics' | 'reading';
  practiceActivity: string; readyToExploreNextBand: boolean;
};
export type WeekSummary = {
  startDate: string; endDate: string; lessons: number; stories: number;
  daysPracticed: number; seconds: number; correct: number; total: number;
  comprehensionPercent: number | null;
};
const bands: Level[] = ['Starting', 'Growing', 'Stretching'];
const validScore = (x: Scored) => Number.isInteger(x.total) && x.total > 0
  && Number.isInteger(x.correct) && x.correct >= 0 && x.correct <= x.total;
const sumScores = (items: Scored[]) => items.reduce((sum, x) =>
  ({ correct: sum.correct + x.correct, total: sum.total + x.total }), { correct: 0, total: 0 });
function recent<T extends { completedAt: string }>(items: T[], now = new Date()): T[] {
  return items.filter(x => Number.isFinite(Date.parse(x.completedAt)) && Date.parse(x.completedAt) <= now.getTime())
    .sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
}
function uniqueSessions(sessions: Session[], now = new Date()): Session[] {
  const seen = new Set<string>();
  return recent(sessions, now).filter(s => {
    if (seen.has(s.id)) return false;
    seen.add(s.id); return true;
  });
}

/** Pass one reader's history. Suggestions describe observed practice, never a diagnosis or grade. */
export function buildLearningPlan(stories: Story[], level: Level, sessions: Session[], practices: Practice[]): LearningPlan {
  const history = uniqueSessions(sessions).filter(validScore);
  const recommendation = readingRecommendation(stories, level, history);
  const currentIds = new Set(stories.filter(s => s.level === level).map(s => s.id));
  const lastThree = history.filter(s => currentIds.has(s.storyId)).slice(0, 3);
  const score = sumScores(lastThree);
  const nextBand = bands[bands.indexOf(level) + 1];
  const ready = lastThree.length === 3 && score.correct / score.total >= 0.8
    && new Set(lastThree.map(s => s.storyId)).size >= 2
    && !!nextBand && stories.some(s => s.level === nextBand);
  const base: LearningPlan = {
    headline: 'Choose a story to begin',
    reason: recommendation ? 'Try one story and its questions. Your completed practice will help shape the next suggestion.' : 'Add a story to begin a reading plan.',
    storyId: recommendation?.id ?? '', focus: 'reading',
    practiceActivity: level === 'Starting' ? 'phonics' : 'vocabulary', readyToExploreNextBand: ready,
  };
  if (!recommendation) return base;
  if (lastThree.length > 0 && score.correct / score.total < 0.8) {
    const revisit = [...lastThree].sort((a, b) => a.correct / a.total - b.correct / b.total)[0];
    return { ...base, headline: 'Let’s look back together', storyId: revisit.storyId,
      focus: 'comprehension', practiceActivity: 'sentences',
      reason: `You answered ${score.correct} of ${score.total} questions correctly in your last ${lastThree.length} ${level} ${lastThree.length === 1 ? 'lesson' : 'lessons'}. Listen to this story, reread it, and find the words that support each answer.` };
  }
  const practiceNames = { phonics: 'word-sound', vocabulary: 'word-meaning', sentences: 'sentence-building' };
  const practiceOptions = Object.entries(practiceNames).map(([activity, label]) => {
    const attempts = recent(practices).filter(p => p.activity === activity && validScore(p)).slice(0, 3);
    return { activity, label, attempts, score: sumScores(attempts) };
  }).filter(p => p.score.total > 0 && p.score.correct / p.score.total < 0.8)
    .sort((a, b) => a.score.correct / a.score.total - b.score.correct / b.score.total);
  if (practiceOptions.length > 0) {
    const p = practiceOptions[0];
    return { ...base, headline: 'A little extra practice', practiceActivity: p.activity,
      focus: p.activity === 'sentences' ? 'comprehension' : p.activity as 'phonics' | 'vocabulary',
      reason: `In your last ${p.attempts.length} ${p.label} ${p.attempts.length === 1 ? 'activity' : 'activities'}, you answered ${p.score.correct} of ${p.score.total} correctly. Try another short ${p.label} activity, then enjoy a story.` };
  }
  if (ready) return { ...base, headline: 'Curious about a new reading group?',
    reason: `You answered ${score.correct} of ${score.total} questions correctly across your last 3 ${level} lessons, including at least 2 different stories. A grown-up can explore ${nextBand} with you. Your selected group stays ${level}.` };
  const unread = !history.some(s => s.storyId === recommendation.id);
  return { ...base, headline: unread ? 'A new story is waiting' : 'Make a favorite feel familiar',
    reason: lastThree.length === 0 ? base.reason
      : `Your last ${lastThree.length} ${level} ${lastThree.length === 1 ? 'lesson included' : 'lessons included'} ${score.correct} correct answers out of ${score.total}. ${unread ? 'Try a different story' : 'Revisit a familiar story'} and talk about what happens. Suggestions use completed practice; a grown-up chooses your reading group.` };
}

/** Last seven local calendar days including today, compared with the seven before them. */
export function getWeeklySummary(sessions: Session[], wordsCount: number, now = new Date()) {
  const validNow = Number.isFinite(now.getTime()) ? now : new Date();
  const dateAt = (offset: number) => {
    const d = new Date(validNow.getFullYear(), validNow.getMonth(), validNow.getDate(), 12);
    d.setDate(d.getDate() + offset); return localDateKey(d);
  };
  const history = uniqueSessions(sessions, validNow);
  const summarize = (startDate: string, endDate: string): WeekSummary => {
    const items = history.filter(s => { const day = localDateKey(new Date(s.completedAt)); return day >= startDate && day <= endDate; });
    const score = sumScores(items.filter(validScore));
    return {
      startDate, endDate, lessons: items.length, stories: new Set(items.map(s => s.storyId)).size,
      daysPracticed: new Set(items.map(s => localDateKey(new Date(s.completedAt)))).size,
      seconds: items.reduce((sum, s) => sum + (Number.isFinite(s.seconds) && s.seconds > 0 ? s.seconds : 0), 0),
      ...score, comprehensionPercent: score.total > 0 ? Math.round(score.correct / score.total * 100) : null,
    };
  };
  const thisWeek = summarize(dateAt(-6), dateAt(0));
  const previousWeek = summarize(dateAt(-13), dateAt(-7));
  return {
    thisWeek, previousWeek,
    change: { lessons: thisWeek.lessons - previousWeek.lessons, seconds: thisWeek.seconds - previousWeek.seconds,
      correct: thisWeek.correct - previousWeek.correct, total: thisWeek.total - previousWeek.total,
      daysPracticed: thisWeek.daysPracticed - previousWeek.daysPracticed },
    wordsCount: Number.isFinite(wordsCount) ? Math.max(0, Math.floor(wordsCount)) : 0,
  };
}
