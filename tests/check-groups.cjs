// Optional browser check of Groups for today against a running web export. See docs/SMALL-GROUPS.md.
// Every reader here is invented. The script uses temporary browser profiles only.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { chromium, webkit } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const preview = process.env.PAPER === '1'; // The export was built with EXPO_PUBLIC_PAPER_CHECK_PREVIEW=1.
const shots = process.env.SHOTS; // Optional folder for screenshots.
const KEY = 'sprout-reading-v1', PIN = '2468', salt = 'ab'.repeat(16);
const lock = { salt, hash: createHash('sha256').update(salt + ':' + PIN).digest('hex') };
const ENTRY = /^Groups for today\s+See who/; // The button is named by its visible words.
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });

const today = new Date();
const day = (ago, hour = 9) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago, hour);
const dateKey = ago => { const d = day(ago); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
let count = 0;
const lesson = (readerId, unit, form, right, ago) => ({ id: 'p' + ++count, readerId, activity: 'path', total: 2, correct: right ? 2 : 1,
  attempts: [{ key: `${unit}.${form}.spell`, right }, { key: `${unit}.${form}.meaning`, right: true }], completedAt: day(ago).toISOString() });
const note = (task, word, result, ago) => ({ unit: 'sh', task, word, result, date: dateKey(ago) });
const reader = (id, name, more = {}) => ({ id, name, level: 'Starting', goal: 10, avatar: 'sprout', ...more });
const save = (readers, practices = [], more = {}) => ({ schema: 1, activeReaderId: readers[0].id, readers, sessions: [], words: [], bookmarks: [], practices,
  favorites: [], customStories: [], settings: { textSize: 26, voiceEnabled: false, speechRate: 0.82 }, parentLock: lock, ...more });
const classroom = () => save([
  reader('reader-1', 'Sunny'), reader('reader-k', 'Kai'), reader('reader-m', 'Mia', { carry: [note('spell', 'wish', 'alone', 0), note('read', 'dish', 'not-yet', 0)] }),
  reader('reader-l', 'Leo'), reader('reader-a', 'Ada'), reader('reader-b', 'Bo', { paper: [{ unit: 'sh', independent: true, date: dateKey(0) }] }),
], [lesson('reader-1', 'sh', 0, false, 3), lesson('reader-k', 'sh', 0, true, 3), lesson('reader-k', 'sh', 1, true, 1), lesson('reader-m', 'sh', 0, true, 4),
  lesson('reader-m', 'sh', 1, true, 2), lesson('reader-l', 'a', 0, true, 1), lesson('reader-b', 'sh', 1, true, 4), lesson('reader-b', 'sh', 0, true, 2)]);

async function start(browser, data, { width = 390, height = 844, script, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...options });
  const page = await context.newPage();
  const problems = [], origin = new URL(url).origin;
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('request', request => { if (/^https?:/.test(request.url()) && !request.url().startsWith(origin)) problems.push('Outside request: ' + request.url()); });
  await page.addInitScript(([key, value]) => {
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, value); sessionStorage.setItem('seeded', '1'); }
    window.listened = 0; window.prints = [];
    window.print = () => window.prints.push(document.getElementById('sprout-groups')?.innerText ?? '');
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { window.listened++; throw new Error('No microphone'); };
    window.SpeechRecognition = window.webkitSpeechRecognition = class { constructor() { window.listened++; } };
  }, [KEY, JSON.stringify(data)]);
  if (script) await page.addInitScript(script);
  await page.goto(url);
  await button(page, 'Start Reading').click();
  return Object.assign(page, { problems });
}
async function unlock(page, pin = PIN) {
  await button(page, /^Open grown-up area/).first().click();
  await page.getByLabel('Enter grown-up PIN').fill(pin);
  await button(page, 'Open parent area').click();
}
async function groups(page) {
  await unlock(page);
  await button(page, ENTRY).click();
  await page.getByRole('heading', { name: 'Groups for today' }).waitFor();
}
async function finish(page) {
  assert.deepEqual(page.problems, []);
  assert.equal(await page.evaluate(() => window.listened), 0, 'The microphone must never be requested.');
  await page.context().close();
}
const dialog = page => page.getByRole('dialog');
const says = async (page, text) => assert.ok((await dialog(page).innerText()).includes(text), 'Missing: ' + text);
const silent = async (page, text) => assert.ok(!(await dialog(page).innerText()).includes(text), 'Should not show: ' + text);
const focused = page => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.innerText);

/** Nothing is cut off or runs past the panel, and every control is at least 44 by 44. */
async function fits(page, label) {
  const issues = await button(page, 'Back to family settings').evaluate(back => {
    const panel = back.parentElement.parentElement, box = panel.getBoundingClientRect(), out = [];
    if (box.left < 0 || box.right > innerWidth) out.push('The panel runs off the screen');
    for (const el of panel.querySelectorAll('*')) {
      const r = el.getBoundingClientRect(), name = (el.getAttribute('aria-label') ?? el.innerText ?? el.tagName).slice(0, 50);
      if (!r.width || !r.height) continue;
      if (r.left < box.left - 1 || r.right > box.right + 1) out.push('outside: ' + name);
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (own && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') out.push('cut off: ' + name);
      if ((el.getAttribute('role') === 'button' || el.tagName === 'BUTTON') && (r.height < 44 || r.width < 44)) out.push(`small: ${name} ${r.width}x${r.height}`);
    }
    return out;
  });
  assert.deepEqual(issues, [], label);
}
/** Browser text settings scale type and line height together. This imitates that at a fixed viewport. */
const enlarge = (page, factor) => page.evaluate(scale => {
  const text = [...document.querySelectorAll('[role="dialog"] *')].filter(el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  for (const [el, size, line] of text.map(el => [el, parseFloat(getComputedStyle(el).fontSize), parseFloat(getComputedStyle(el).lineHeight)])) {
    el.style.setProperty('font-size', size * scale + 'px', 'important');
    if (line) el.style.setProperty('line-height', line * scale + 'px', 'important');
  }
}, factor);

const checks = {
  async 'one profile has no groups page, and adding a second opens it with an honest empty state'(browser) {
    const page = await start(browser, save([reader('reader-1', 'Sunny')]));
    await unlock(page);
    await says(page, 'Family settings');
    assert.equal(await button(page, ENTRY).count(), 0);
    await page.getByLabel('New reader nickname').fill('Kai');
    await button(page, 'Add').click();
    await button(page, ENTRY).click();
    for (const text of ['No groups suggested today', 'No evidence yet', 'Sunny', 'Kai', 'This is missing information, not a weakness.']) await says(page, text);
    assert.equal(await button(page, 'Print').count(), 0);
    await finish(page);
  },
  async 'the PIN protects the page every time'(browser) {
    const page = await start(browser, classroom());
    await unlock(page, '1111');
    await page.getByText('That PIN did not match. Please try again.').waitFor();
    assert.equal(await page.getByText('Groups for today').count(), 0);
    await button(page, 'Back to reading').first().click();
    await groups(page);
    await page.keyboard.press('Escape');
    await button(page, 'Lock parent area').click();
    await button(page, /^Open grown-up area/).first().click();
    await page.getByLabel('Enter grown-up PIN').waitFor();
    assert.equal(await page.getByText('Groups for today').count(), 0);
    assert.equal(await page.locator('#sprout-groups').count(), 0);
    await finish(page);
  },
  async 'after one PIN entry a grown-up switches views in one tap, until Lock, ten minutes or a reset'(browser) {
    const page = await start(browser, classroom());
    const inside = page.getByRole('heading', { name: 'Family settings' }), pin = page.getByLabel('Enter grown-up PIN');
    await unlock(page);
    for (let i = 0; i < 2; i++) {
      await button(page, /^Switch to reader view/).click();
      await inside.waitFor({ state: 'detached' });
      await button(page, /^Open grown-up area .*no PIN needed now$/).click();
      await inside.waitFor();
      assert.equal(await pin.count(), 0);
    }
    // Deleting everything still asks for the PIN when a switch opened the area.
    await button(page, 'Reset this device').click();
    await button(page, 'Delete data and reset this device').click();
    await pin.waitFor();
    await button(page, 'Keep everything').last().click();
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).readers.length, KEY), 6);
    await button(page, 'Lock parent area').click();
    await button(page, /^Open grown-up area/).first().click();
    await pin.waitFor();
    await finish(page);
    const later = await start(browser, classroom(), { script: () => { const real = Date.now, set = setTimeout; window.skip = 0; Date.now = () => real() + window.skip; window.setTimeout = (f, ms, ...a) => set(f, ms > 500000 ? 900 : ms, ...a); } });
    await unlock(later);
    await button(later, /^Switch to reader view/).click();
    await button(later, /^Open grown-up area for [^,]*$/).waitFor();
    await button(later, /^Open grown-up area/).first().click();
    await later.getByLabel('Enter grown-up PIN').waitFor();
    await finish(later);
  },
  async 'each suggestion shows its reason, plan and source, and a reader without evidence is listed apart'(browser) {
    const page = await start(browser, classroom());
    await groups(page);
    const text = await dialog(page).innerText();
    const card = (need, next) => text.slice(text.indexOf(need), text.indexOf(next, text.indexOf(need)));
    const teach = card('Teach together', 'Check on paper'), check = card('Check on paper', 'Not in a group today');
    assert.match(teach, /Sunny\s+Needed help to spell the word last time\s+Word lesson · “ship”/);
    assert.match(teach, /Tap and blend “shop”[^]*Build “shut” with letters[^]*Each child writes “shed”/);
    assert.match(check, /Kai\s+Correct on two days with both word sets/);
    assert.match(text.slice(text.indexOf('No evidence yet')), /Ada\s+No finished word lessons/);
    assert.ok(!teach.includes('Ada') && !check.includes('Ada'));
    if (preview) {
      assert.match(teach, /Mia\s+Not yet reading a new word on paper\s+Paper check · “dish”/);
      assert.match(check, /Start the paper check for this pattern/);
      await silent(page, 'Paper results do not change these groups yet');
    } else {
      assert.match(check, /Mia\s+Correct on two days/);
      assert.match(check, /Bo[^]*Worksheet note, [^]*: wrote it independently/);
      assert.match(check, /Cover the screen\. Say “shed” without spelling it/);
      await says(page, 'Paper results do not change these groups yet');
      for (const hidden of ['Paper check ·', 'Not yet', 'dish', 'wish']) await silent(page, hidden);
    }
    for (const hidden of ['reader-', '%', 'Starting']) await silent(page, hidden);
    await finish(page);
  },
  async 'a lesson finished in the app changes the groups right away, and so does a paper check'(browser) {
    const page = await start(browser, save([reader('reader-1', 'Sunny'), reader('reader-k', 'Kai')]));
    const spell = async tiles => { for (const tile of tiles) await button(page, 'Add ' + tile).first().click(); await button(page, 'Check my word').click(); };
    await button(page, 'Practice').first().click();
    await button(page, 'Open word lesson').click();
    await button(page, 'Build with me').click();
    await spell(['s', 'a', 't']);
    await button(page, 'Try on my own').click();
    await spell(['p', 'a', 'c']); // The first try needs help.
    await button(page, 'Clear').click();
    await spell(['c', 'a', 'p']);
    await button(page, 'Read a tiny story').click();
    await button(page, 'The cat was in his cap.').click();
    await button(page, 'Finish lesson').click();
    await groups(page);
    assert.match(await dialog(page).innerText(), /Short a\s+Teach together\s+Sunny\s+Needed help to spell the word last time\s+Word lesson · “cap”/);
    await button(page, 'Back to family settings').click();
    // The paper-check screens arrive with Task 4 (#11).
    if (preview && await button(page, 'Start paper check').count()) {
      await button(page, 'Start paper check').click();
      for (const step of ['Record reading', 'Not yet', 'Record spelling', 'Alone', 'Back to family settings', ENTRY]) await button(page, step).click();
      assert.match(await dialog(page).innerText(), /Teach together\s+Sunny\s+Not yet reading a new word on paper\s+Paper check · /);
      for (const step of ['Back to family settings', 'Start paper check', 'Record reading', 'Alone', 'Record spelling', 'Alone', 'Back to family settings', ENTRY]) await button(page, step).click();
      assert.match(await dialog(page).innerText(), /No groups suggested today[^]*Not in a group today\s+Sunny\s+Read and spelled new words alone on paper/);
      console.log('  included the paper-check screens');
    }
    await finish(page);
  },
  async 'copy gives the same facts, and a blocked clipboard still leaves a way to copy'(browser) {
    let page = await start(browser, classroom(), { script: () => { navigator.clipboard.writeText = async text => { window.copied = text; }; } });
    const before = await page.evaluate(key => localStorage.getItem(key), KEY);
    await groups(page);
    await button(page, 'Copy').click();
    await page.getByText('Copied. Check who can see it before you paste.').waitFor();
    const text = await page.evaluate(() => window.copied);
    assert.match(text, /^Groups for today\n/);
    assert.match(text, /\nThe sh sound\. Teach together\.\n• Sunny: Needed help/);
    assert.doesNotMatch(text, /reader-|%/);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), KEY), before, 'Looking at groups must not change the save.');
    await finish(page);
    page = await start(browser, classroom(), { script: () => { navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError'); }; } });
    await groups(page);
    await button(page, 'Copy').click();
    await page.getByText('This browser blocked copying. Select the text below, or choose Print.').waitFor();
    await says(page, '• Sunny: Needed help to spell the word last time');
    await fits(page, 'blocked copy');
    await button(page, 'Print').click();
    assert.equal(await page.getByText('This browser blocked copying.').count(), 0);
    await finish(page);
  },
  async 'print shows the groups alone, stays current overnight and explains a missing print window'(browser) {
    const page = await start(browser, classroom());
    await page.clock.setFixedTime(day(0, 16));
    await groups(page);
    const label = ago => page.evaluate(time => new Date(time).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }), day(ago, 8).getTime());
    await says(page, await label(0));
    assert.equal(await page.locator('#sprout-groups').isVisible(), false);
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('#sprout-groups').isVisible(), true);
    assert.equal(await page.locator('body > *:not(#sprout-groups):visible').count(), 0);
    await page.emulateMedia({ media: 'screen' });
    await page.clock.setFixedTime(day(-1, 8));
    await button(page, 'Print').click();
    const [printed, ...rest] = await page.evaluate(() => window.prints);
    assert.equal(rest.length, 0);
    assert.ok(printed.includes(await label(-1)) && printed.includes('Sunny') && !printed.includes('Back to family settings') && !printed.includes('Copy'));
    await says(page, await label(-1));
    await page.clock.setFixedTime(day(-2, 8));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.getByText(await label(-2)).first().waitFor();
    await page.evaluate(() => { window.print = () => { throw new Error('Turned off'); }; });
    await button(page, 'Print').click();
    await page.getByText('This browser could not open its print window. Choose Copy instead.').waitFor();
    await button(page, 'Back to family settings').click();
    assert.equal(await page.locator('#sprout-groups, #sprout-groups-style').count(), 0);
    await finish(page);
  },
  async 'keyboard users arrive at the title, stay in the panel and return to the same button'(browser) {
    const page = await start(browser, classroom(), { width: 1366, height: 768 });
    await unlock(page);
    await page.getByText('Family settings', { exact: true }).waitFor();
    // The panel takes focus once it has finished sliding in.
    await page.waitForFunction(() => !!document.activeElement?.closest('[role="dialog"]'));
    for (let i = 0; i < 12 && !ENTRY.test(await focused(page)); i++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Groups for today');
    await page.keyboard.press('Tab');
    assert.equal(await focused(page), 'Print');
    await page.keyboard.press('Tab');
    assert.equal(await focused(page), 'Copy');
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => !!document.activeElement.closest('[role="dialog"]') || document.activeElement.getAttribute('role') === 'none'), 'Focus left the panel');
    }
    await page.keyboard.press('Escape');
    await page.getByText('Family settings', { exact: true }).waitFor();
    await page.waitForFunction(() => /^Groups for today\s+See who/.test(document.activeElement?.innerText));
    await finish(page);
  },
  async 'eight readers split into labeled groups, extra groups open on request and twins stay apart'(browser) {
    const names = ['Sam', 'Kai', 'Mia', 'Leo', 'Ada', 'Bo', 'sam', 'A much longer nickname to test'];
    const readers = names.map((name, i) => reader('reader-' + i, name));
    const data = save(readers, [...readers.map(r => lesson(r.id, 'sh', 0, false, 1)), lesson('reader-0', 'ch', 0, false, 1), lesson('reader-1', 'oa', 0, false, 1)]);
    const page = await start(browser, data, { width: 320, height: 640 });
    await groups(page);
    for (const text of ['Teach together · Group 1 of 2', 'Teach together · Group 2 of 2', 'Sam (profile 1)', 'sam (profile 7)']) await says(page, text);
    await silent(page, 'Long o with oa');
    await fits(page, '320 wide, eight readers');
    await button(page, 'Show 1 more group').click();
    await says(page, 'Long o with oa');
    await button(page, 'Show fewer groups').click();
    await silent(page, 'Long o with oa');
    await finish(page);
  },
  async 'resetting the device removes the readers and the groups page'(browser) {
    const page = await start(browser, classroom());
    await unlock(page);
    await button(page, 'Reset this device').click();
    await button(page, 'Delete data and reset this device').click();
    await button(page, /^Open grown-up area/).first().click();
    await page.getByLabel('Create grown-up PIN, 4 to 6 digits').fill(PIN);
    await page.getByLabel('Confirm grown-up PIN').fill(PIN);
    await button(page, 'Set PIN and continue').click();
    await says(page, '1 of 8 profiles');
    assert.equal(await button(page, ENTRY).count(), 0);
    await finish(page);
  },
  async 'the page fits phones, tablets, laptops, landscape, larger text and reduced motion'(browser) {
    for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1366, 768], [844, 390]]) {
      const page = await start(browser, classroom(), { width, height, reducedMotion: width === 768 ? 'reduce' : 'no-preference' });
      await unlock(page);
      await button(page, ENTRY).waitFor();
      if (shots && width === 390) { await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/groups-settings-${width}.jpg`, quality: 88, type: 'jpeg' }); }
      await button(page, ENTRY).click();
      await page.getByRole('heading', { name: 'Groups for today' }).waitFor();
      if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/groups-today-${width}.jpg`, quality: 88, type: 'jpeg' }); }
      await fits(page, `${width} by ${height}`);
      await enlarge(page, 1.3);
      await fits(page, `${width} by ${height} with 130% text`);
      await finish(page);
    }
  },
  async 'the worksheet button opens the matching page'(browser) {
    const page = await start(browser, classroom(), { script: () => { window.open = (...args) => { window.opened = args; return null; }; } });
    await groups(page);
    await button(page, 'Open worksheet page 6, The sh sound').first().click();
    assert.deepEqual(await page.evaluate(() => window.opened), ['/Sprout-Reading-at-home.pdf#page=6', '_blank', 'noopener,noreferrer']);
    const pack = await page.request.get(new URL('/Sprout-Reading-at-home.pdf', url).href);
    assert.equal(pack.status(), 200);
    await finish(page);
  },
};

async function run() {
  const browser = await engine.launch({ executablePath: process.env.BROWSER_PATH });
  let failed = 0;
  try {
    for (const [name, check] of Object.entries(checks)) {
      try { await check(browser); console.log('✔ ' + name); }
      catch (error) { failed++; console.log('✖ ' + name); console.error(error); }
    }
  } finally { await browser.close(); }
  console.log(`${Object.keys(checks).length - failed} of ${Object.keys(checks).length} checks passed · ${preview ? 'paper-check preview' : 'standard'} build`);
  if (failed) process.exitCode = 1;
}
run().catch(error => { console.error(error); process.exitCode = 1; });
