import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BROWSER_WARNING, MAX_STORED_LENGTH, STORAGE_KEY, restoreProgress } from '../src/progress-storage.ts';
import { createDefaultData, validateAppData } from '../src/data-schema.ts';

function store(raw?: string) {
  const values = new Map<string, string>();
  if (raw !== undefined) values.set(STORAGE_KEY, raw);
  return {
    values,
    async getItem(key: string) { return values.get(key) ?? null; },
    async setItem(key: string, value: string) { values.set(key, value); },
    async removeItem(key: string) { values.delete(key); },
  };
}

test('reading a browser save cleans up the write probe without rewriting progress', async () => {
  for (const raw of [undefined, JSON.stringify(createDefaultData(), null, 2)]) {
    const storage = store(raw);
    const before = new Map(storage.values);
    assert.deepEqual(await restoreProgress(storage, true), { data: createDefaultData(), warning: null });
    assert.deepEqual(storage.values, before);
  }
});

test('blocked reads warn about browser settings without probing or overwriting the saved copy', async () => {
  const storage = store('keep');
  let writes = 0;
  storage.getItem = async () => { throw new Error('Access denied'); };
  storage.setItem = async () => { writes++; };
  assert.deepEqual(await restoreProgress(storage, true), { data: null, warning: BROWSER_WARNING });
  assert.equal(writes, 0);
  assert.equal(storage.values.get(STORAGE_KEY), 'keep');
});

test('when writes throw or silently disappear a readable profile is still available', async () => {
  const expected = createDefaultData();
  expected.readers[0].name = 'Cloud';
  for (const silent of [false, true]) {
    const storage = store(JSON.stringify(expected));
    storage.setItem = async () => { if (!silent) throw new Error('Write denied'); };
    assert.deepEqual(await restoreProgress(storage, true), { data: expected, warning: BROWSER_WARNING });
    assert.equal(storage.values.get(STORAGE_KEY), JSON.stringify(expected));
  }
});

test('native loads skip the browser probe and keep the device message on errors', async () => {
  const storage = store();
  let writes = 0;
  storage.setItem = async () => { writes++; };
  assert.deepEqual(await restoreProgress(storage, false), { data: createDefaultData(), warning: null });
  assert.equal(writes, 0);
  storage.getItem = async () => { throw new Error('Device error'); };
  const result = await restoreProgress(storage, false);
  assert.equal(result.data, null);
  assert.match(result.warning!, /existing saved copy/);
});

test('corrupt, invalid and oversized saves remain untouched and distinct from denied storage', async () => {
  for (const raw of ['{', '{"schema":2}', ' '.repeat(MAX_STORED_LENGTH) + JSON.stringify(createDefaultData())]) {
    const storage = store(raw);
    const { data, warning } = await restoreProgress(storage, true);
    assert.equal(data, null);
    assert.match(warning!, /existing saved copy/);
    assert.equal(storage.values.get(STORAGE_KEY), raw);
  }
});

test('new paper checks reject impossible calendar dates but accept a leap day', () => {
  const data = createDefaultData();
  data.readers[0].carry = [{ unit: 'sh', task: 'read', word: 'shed', result: 'help', date: '2024-02-29' }];
  assert.ok(validateAppData(data));
  for (const date of ['2026-02-29', '2026-02-30', '2026-04-31', '2026-13-01']) {
    data.readers[0].carry[0].date = date;
    assert.equal(validateAppData(data), false);
  }
});

test('Expo single-page template links a standalone manifest with both exact-size PNG icons', () => {
  const asset = (path: string) => readFileSync(new URL('../public' + path, import.meta.url));
  const html = asset('/index.html').toString();
  assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest"/);
  assert.doesNotMatch(html, /serviceWorker\.register/);
  const manifest = JSON.parse(asset('/manifest.webmanifest').toString());
  assert.equal(manifest.name, 'Sprout Reading');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.theme_color, '#0F3D2C');
  assert.equal(manifest.background_color, '#FBF6EB');
  for (const size of [192, 512]) {
    const icon = manifest.icons.find((item: {sizes: string}) => item.sizes === size + 'x' + size);
    assert.equal(icon.type, 'image/png');
    const png = asset(icon.src);
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});
