import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { AppData } from './types';
import { copyAppData, createDefaultData, validateAppData } from './data-schema';

export { createDefaultData, validateAppData } from './data-schema';

const STORAGE_KEY = 'sprout-reading-v1';
const MAX_STORED_LENGTH = 3_000_000;
// Also serializes pending writes across a development remount of the app.
let storageWriteChain: Promise<void> = Promise.resolve();

type SaveAttempt = { snapshot: string; revision: number; saved: boolean };

export function useAppData(): {
  data: AppData;
  setData: Dispatch<SetStateAction<AppData>>;
  ready: boolean;
  saveError: string | null;
  resetData: () => void;
} {
  const [data, setData] = useState<AppData>(createDefaultData);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const mounted = useRef(false);
  const blocked = useRef(false);
  const lastQueued = useRef<SaveAttempt | null>(null);
  const generation = useRef(0);
  const writeNumber = useRef(0);

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    const initialGeneration = generation.current;
    void (async () => {
      try {
        await storageWriteChain;
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        let restored = createDefaultData();
        if (raw !== null) {
          if (raw.length > MAX_STORED_LENGTH) throw new Error('Save exceeds limits');
          const parsed: unknown = JSON.parse(raw);
          if (!validateAppData(parsed)) throw new Error('Invalid saved data');
          restored = copyAppData(parsed);
        }
        if (cancelled || generation.current !== initialGeneration) return;
        lastQueued.current = { snapshot: JSON.stringify(restored), revision: writeNumber.current, saved: true };
        setData(restored);
      } catch {
        if (cancelled || generation.current !== initialGeneration) return;
        blocked.current = true;
        setSaveError('Saved progress could not be loaded. Changes are temporary until you reset device data in Grown-ups. Your existing saved copy has not been replaced.');
      } finally {
        if (!cancelled && generation.current === initialGeneration) setReady(true);
      }
    })();
    return () => { cancelled = true; mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!ready || blocked.current) return;
    // Even a rejected snapshot supersedes errors/successes from earlier writes.
    const currentWrite = ++writeNumber.current;
    let snapshot: string;
    try {
      if (!validateAppData(data)) throw new Error('Invalid data');
      snapshot = JSON.stringify(copyAppData(data));
      if (snapshot.length > MAX_STORED_LENGTH) throw new Error('Save exceeds limits');
    } catch {
      setSaveError('Progress could not be saved because this device’s reading data is invalid or too large.');
      return;
    }
    if (snapshot === lastQueued.current?.snapshot) {
      // Reuse a pending identical write, but let its outcome serve this revision.
      lastQueued.current.revision = currentWrite;
      if (lastQueued.current.saved) setSaveError(null);
      return;
    }
    const attempt: SaveAttempt = { snapshot, revision: currentWrite, saved: false };
    lastQueued.current = attempt;
    storageWriteChain = storageWriteChain.then(async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, snapshot);
        attempt.saved = true;
        if (mounted.current && attempt.revision === writeNumber.current) setSaveError(null);
      } catch {
        if (lastQueued.current === attempt) lastQueued.current = null;
        if (mounted.current && attempt.revision === writeNumber.current) {
          setSaveError('Progress could not be saved on this device. Free some storage or allow local storage, then try again.');
        }
      }
    });
  }, [data, ready]);

  const resetData = useCallback(() => {
    generation.current += 1; // A delayed load must not undo an explicit reset.
    writeNumber.current += 1;
    blocked.current = false;
    lastQueued.current = null;
    setSaveError(null);
    setData(createDefaultData());
    setReady(true);
  }, []);

  return { data, setData, ready, saveError, resetData };
}
