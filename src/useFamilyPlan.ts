import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { FAMILY_PLAN, purchaseNote, type Access, type Offer } from './family-plan';
import { store } from './store';

export type FamilyPlan = Access & {
  offer?: Offer;
  step: 'idle' | 'loading' | 'buying' | 'restoring';
  note: string;
  load: () => Promise<void>;
  buy: () => Promise<void>;
  restore: () => Promise<void>;
  manage: () => Promise<void>;
};

/** Whether the plan is active comes from the App Store each time. Sprout keeps no copy of it, so there is nothing to fall out of date. */
export function useFamilyPlan(): FamilyPlan {
  const [active, setActive] = useState<boolean>();
  const [offer, setOffer] = useState<Offer>();
  const [step, setStep] = useState<FamilyPlan['step']>('idle');
  const [note, setNote] = useState('');
  const busy = useRef(false);

  const check = useCallback(async () => {
    try {
      const now = !!await store?.active(FAMILY_PLAN.id);
      setActive(now);
      return now;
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
    const found = await store!.offer(FAMILY_PLAN.id);
    setOffer(found ?? undefined);
    return found ? '' : purchaseNote.unavailable;
  }), [run]);
  const buy = useCallback(() => run('buying', async () => {
    const result = await store!.buy(FAMILY_PLAN.id);
    if (result === 'bought') { setActive(true); void check(); }
    return purchaseNote[result];
  }), [run, check]);
  const restore = useCallback(() => run('restoring', async () => {
    await store!.restore();
    return await check() ? 'Your plan is back. Every story is open.' : 'No active plan was found for this Apple Account.';
  }), [run, check]);
  const manage = useCallback(async () => { try { await store?.manage(); } catch { setNote(purchaseNote.failed); } void check(); }, [check]);

  return { selling: !!store, active, offer, step, note, load, buy, restore, manage };
}
