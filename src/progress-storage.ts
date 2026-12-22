import { copyAppData, createDefaultData, validateAppData } from './data-schema.ts';
import type { AppData } from './types.ts';

export const STORAGE_KEY = 'sprout-reading-v1';
export const MAX_STORED_LENGTH = 3_000_000;
export const BROWSER_WARNING = 'This browser is not saving progress. Ask a grown-up to check private browsing or school settings.';
const LOAD_WARNING = 'Saved progress could not be loaded. Changes are temporary until you reset device data in Grown-ups. Your existing saved copy has not been replaced.';

type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};
type Restore = { data: AppData; warning: string | null } | { data: null; warning: string };

// Some browsers allow reads but reject or silently ignore writes. Never test
// using the progress key, and keep any readable progress available in memory.
async function canWrite(storage: Storage): Promise<boolean> {
  const probe = STORAGE_KEY + '-probe-' + Math.random().toString(36).slice(2);
  try {
    await storage.setItem(probe, '1');
    try {
      return await storage.getItem(probe) === '1';
    } finally {
      await storage.removeItem(probe);
    }
  } catch {
    return false;
  }
}

export async function restoreProgress(storage: Storage, web: boolean): Promise<Restore> {
  let raw: string | null;
  try {
    raw = await storage.getItem(STORAGE_KEY);
  } catch {
    return { data: null, warning: web ? BROWSER_WARNING : LOAD_WARNING };
  }

  // An unreadable or malformed save must never be replaced by the defaults.
  try {
    if (raw !== null && raw.length > MAX_STORED_LENGTH) return { data: null, warning: LOAD_WARNING };
    const saved: unknown = raw === null ? createDefaultData() : JSON.parse(raw);
    if (!validateAppData(saved)) return { data: null, warning: LOAD_WARNING };
    const warning = web && !(await canWrite(storage)) ? BROWSER_WARNING : null;
    return { data: copyAppData(saved), warning };
  } catch {
    return { data: null, warning: LOAD_WARNING };
  }
}
