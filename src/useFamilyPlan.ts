import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { FAMILY_PLAN, planKinds, purchaseNote, type Access, type Offer, type PlanKind } from './family-plan';
import { store } from './store';
import { reminders, trialTimer, type PlanStatus } from './trial';

export type FamilyPlan = Access & {
  /** What the App Store sells right now. One plan can be missing without hiding the other. */
  offers: Partial<Record<PlanKind, Offer>>;
  /** The plan that is on, when one is. */
  current?: PlanKind;
  /** When it ends and whether it is the free trial, for the plan that is on or the last one that was. */
  status?: PlanStatus;
  /** The small timer, once a trial has begun. */
  timer?: ReturnType<typeof trialTimer>;
  now: number;
  /** Notices before the trial ends are set on this device. */
  reminding: boolean;
  remind: () => Promise<void>;
  step: 'idle' | 'loading' | 'buying' | 'restoring';
  note: string;
  load: () => Promise<void>;
  buy: (kind: PlanKind) => Promise<void>;
  restore: () => Promise<void>;
  manage: () => Promise<void>;
};

/** Whether the plan is active comes from the App Store each time. Sprout keeps no copy of it, so there is nothing to fall out of date. */
export function useFamilyPlan(): FamilyPlan {
  const [active, setActive] = useState<boolean>();
  const [offers, setOffers] = useState<FamilyPlan['offers']>({});
  const [current, setCurrent] = useState<PlanKind>();
  const [status, setStatus] = useState<PlanStatus>();
  const [reminding, setReminding] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [step, setStep] = useState<FamilyPlan['step']>('idle');
  const [note, setNote] = useState('');
  const busy = useRef(false);

  const check = useCallback(async () => {
    try {
      let on: PlanKind | undefined, last: PlanStatus | undefined;
      for (const kind of planKinds) {
        const found = await store?.active(FAMILY_PLAN.ids[kind]);
        // The plan that is on counts. With none on, the one that ended last does.
        if (found?.on && !on) { on = kind; last = found; } else if (found && !on && (found.ends ?? 0) > (last?.ends ?? 0)) last = found;
      }
      setNow(Date.now()); setStatus(last); setCurrent(on); setActive(!!on);
      return last;
    } catch { return undefined; }
  }, []);
  useEffect(() => {
    if (!store) return;
    void check();
    const changed = store.addListener('change', () => { void check(); });
    // A plan can end or be canceled in Settings while Sprout is in the background.
    const app = AppState.addEventListener('change', state => { if (state === 'active') void check(); });
    return () => { changed.remove(); app.remove(); };
  }, [check]);

  // The timer moves on by itself, and the stories lock the moment the plan is over, even if Sprout stays open.
  const ends = status?.on ? status.ends : undefined;
  useEffect(() => {
    if (!status?.ends) return;
    const tick = setInterval(() => setNow(Date.now()), 60_000);
    const wait = ends ? ends - Date.now() + 1500 : 0;
    const over = wait > 0 && wait < 2 ** 31 ? setTimeout(() => { void check(); }, wait) : undefined;
    return () => { clearInterval(tick); clearTimeout(over); };
  }, [ends, status?.ends, check]);
  /** Sets the notices again whenever the plan changes, so one never comes after a grown-up has paid or canceled. */
  const plan = useCallback(async (about: PlanStatus | undefined, ask: boolean) => {
    try { setReminding(!!await store?.remind(reminders(about, Date.now()).map(item => ({ ...item, at: String(item.at) })), ask)); }
    catch { setReminding(false); }
  }, []);
  useEffect(() => { if (active !== undefined) void plan(status, false); }, [active, status?.ends, status?.trial, status?.renews, plan]);
  const remind = useCallback(() => plan(status, true), [plan, status]);

  /** One request at a time, whatever a grown-up taps. */
  const run = useCallback(async (next: FamilyPlan['step'], work: () => Promise<string>) => {
    if (!store || busy.current) return;
    busy.current = true; setStep(next); setNote('');
    try { setNote(await work()); }
    catch { setNote(purchaseNote.failed); }
    finally { busy.current = false; setStep('idle'); }
  }, []);

  const load = useCallback(() => run('loading', async () => {
    const found: FamilyPlan['offers'] = {};
    for (const kind of planKinds) { const offer = await store!.offer(FAMILY_PLAN.ids[kind]); if (offer) found[kind] = offer; }
    setOffers(found);
    return Object.keys(found).length ? '' : purchaseNote.unavailable;
  }), [run]);
  const buy = useCallback((kind: PlanKind) => run('buying', async () => {
    const result = await store!.buy(FAMILY_PLAN.ids[kind]);
    if (result === 'bought') {
      setActive(true); setCurrent(kind);
      // A grown-up has just started the free days, so this is the moment to offer the notices.
      const about = await check();
      if (about?.on && about.trial) void plan(about, true);
    }
    return purchaseNote[result];
  }), [run, check, plan]);
  const restore = useCallback(() => run('restoring', async () => {
    await store!.restore();
    return (await check())?.on ? 'Your plan is back. Every story is open.' : 'No active plan was found for this Apple Account.';
  }), [run, check]);
  const manage = useCallback(async () => { try { await store?.manage(); } catch { setNote(purchaseNote.failed); } void check(); }, [check]);

  return { selling: !!store, active, offers, current, status, timer: trialTimer(status, now), now, reminding, remind, step, note, load, buy, restore, manage };
}
