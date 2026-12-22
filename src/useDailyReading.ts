import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { localDateKey } from './reading-engine';
import { currentLimit, dailyBoundary, dailyReading, type DailyReading } from './daily-reading';
import { sessionStep, type SessionStep } from './ten-minutes';
import { lessons } from './word-path';
import type { PracticeResult, Reader } from './types';

export function useDailyReading(reader: Reader, history: PracticeResult[], suggestedStory: string) {
  // Each profile can put a routine down and return in this app visit. Only
  // finished work, ordinary drafts and bookmarks survive an app restart.
  const [runs, setRuns] = useState(() => new Map<string, DailyReading>());
  const [view, setView] = useState<{ id: string; step: SessionStep }>();
  const screen = view?.id === reader.id ? view.step : undefined;
  const stored = runs.get(reader.id);
  const run = screen && stored ? { ...stored, plan: currentLimit(stored.plan, reader) }
    : dailyReading(reader, history, suggestedStory, stored);
  const seconds = useRef(0);
  const credited = useRef(false);
  const onTick = useCallback(() => { seconds.current += 1; }, []);
  const timeUp = () => sessionStep(run.plan, seconds.current).timeUp;

  // A grown-up can switch profiles without closing the story first.
  useEffect(() => {
    if (!view || view.id === reader.id) return;
    const elapsed = seconds.current;
    setRuns(old => {
      const previous = old.get(view.id);
      return previous ? new Map(old).set(view.id, dailyBoundary(previous, 'pause', elapsed)) : old;
    });
    setView(undefined);
  }, [reader.id, view]);

  // Refresh an idle Today card at local midnight or after sleep. An open
  // activity always stays on screen until the child chooses to leave.
  const [today, setToday] = useState(() => localDateKey());
  useEffect(() => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const refresh = () => setToday(localDateKey());
    const timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 50);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [today]);

  function save(next: DailyReading) {
    setRuns(old => new Map(old).set(reader.id, next));
  }
  function open() {
    if (run.step === 'done') return;
    seconds.current = run.seconds;
    credited.current = false;
    save(run);
    setView({ id: reader.id, step: run.step });
  }
  function pause() {
    save(dailyBoundary(run, 'pause', seconds.current));
    setView(undefined);
  }
  function completed(step: 'word' | 'story') {
    // Keep the feedback visible until the reader chooses to move on.
    save(dailyBoundary(run, step, seconds.current));
  }
  function advance() {
    const next = dailyBoundary(run, 'limit', seconds.current);
    save(next);
    setView({ id: reader.id, step: next.step });
  }
  function finish(award: () => void) {
    if (credited.current || screen !== 'paper' || run.step !== 'paper') return;
    credited.current = true;
    save(dailyBoundary(run, 'paper', seconds.current));
    setView({ id: reader.id, step: 'done' });
    award();
  }
  const lesson = lessons.find(l => l.id === run.draft.unit)!;
  return {
    screen, run, lesson, open, pause, completed, finish,
    resume: !!stored && stored.plan.startedAt === run.plan.startedAt,
    controls: { onTick, timeUp, onPaper: advance, onStory: advance },
    reset: () => { setRuns(new Map()); setView(undefined); },
  };
}
