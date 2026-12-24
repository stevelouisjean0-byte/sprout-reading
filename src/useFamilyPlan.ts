import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { FAMILY_PLAN, planKinds, purchaseNote, type Access, type Offer, type PlanKind } from './family-plan';
import { store } from './store';

export type FamilyPlan = Access & {
  /** What the App Store sells right now. One plan can be missing without hiding the other. */
  offers: Partial<Record<PlanKind, Offer>>;
  /** The plan that is on, when one is. */
  current?: PlanKind;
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
  const [step, setStep] = useState<FamilyPlan['step']>('idle');
  const [note, setNote] = useState('');
  const busy = useRef(false);

  const check = useCallback(async () => {
    try {
      let on: PlanKind | undefined;
      for (const kind of planKinds) if (!on && await store?.active(FAMILY_PLAN.ids[kind])) on = kind;
      setCurrent(on); setActive(!!on);
      return !!on;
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
    if (result === 'bought') { setActive(true); setCurrent(kind); void check(); }
    return purchaseNote[result];
  }), [run, check]);
  const restore = useCallback(() => run('restoring', async () => {
    await store!.restore();
    return await check() ? 'Your plan is back. Every story is open.' : 'No active plan was found for this Apple Account.';
  }), [run, check]);
  const manage = useCallback(async () => { try { await store?.manage(); } catch { setNote(purchaseNote.failed); } void check(); }, [check]);

  return { selling: !!store, active, offers, current, step, note, load, buy, restore, manage };
}
