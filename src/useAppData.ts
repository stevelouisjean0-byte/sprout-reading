import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { AppData } from './types';
import { copyAppData, createDefaultData, validateAppData } from './data-schema';
import { BROWSER_WARNING, MAX_STORED_LENGTH, restoreProgress, STORAGE_KEY } from './progress-storage';

export { createDefaultData, validateAppData } from './data-schema';

const web = Platform.OS === 'web';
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
      await storageWriteChain;
      const { data: restored, warning } = await restoreProgress(AsyncStorage, web);
      if (cancelled || generation.current !== initialGeneration) return;
      blocked.current = restored === null;
      setSaveError(warning);
      if (restored) {
        lastQueued.current = { snapshot: JSON.stringify(restored), revision: writeNumber.current, saved: !warning };
        setData(restored);
      }
      setReady(true);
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
        if (web && await AsyncStorage.getItem(STORAGE_KEY) !== snapshot) throw new Error('Write was not retained');
        attempt.saved = true;
        if (mounted.current && attempt.revision === writeNumber.current) setSaveError(null);
      } catch {
        if (lastQueued.current === attempt) lastQueued.current = null;
        if (mounted.current && attempt.revision === writeNumber.current) {
          setSaveError(web ? BROWSER_WARNING : 'Progress could not be saved on this device. Free some storage or allow local storage, then try again.');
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
