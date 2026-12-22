// Optional smoke test against a running web export. See docs/VERIFICATION-SAVE-FOUNDATION.md.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });

async function welcome(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
  await page.goto(url);
  await button(page, 'Start Reading').waitFor();
  const start = await button(page, 'Start Reading').boundingBox();
  assert.ok(start.x >= 0 && start.y >= 0 && start.x + start.width <= width && start.y + start.height <= height);
  if (width > height) {
    assert.ok(start.x + start.width < width / 2);
    await page.waitForFunction(() => Array.from(document.images).some(i => i.src.includes('trio-welcome-wide') && i.naturalWidth));
    assert.equal(await page.locator('video').count(), 0);
  } else {
    await page.waitForFunction(() => document.querySelector('video')?.currentTime > .2);
    const size = await page.locator('video').boundingBox();
    assert.deepEqual([size.width, size.height], [width, height]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('video').waitFor({ state: 'detached' });
    await page.waitForFunction(() => Array.from(document.images).some(i => i.src.includes('trio-welcome-hero') && i.naturalWidth));
  }
  await page.close();
}

async function readWithBlockedStorage(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Denied', 'SecurityError'); } });
  });
  await page.route('**/*.mp4', route => route.abort());
  await page.goto(url);
  await page.getByRole('alert').waitFor();
  assert.match(await page.getByRole('alert').innerText(), /This browser is not saving progress/);
  await page.waitForFunction(() => Array.from(document.images).some(i => i.src.includes('trio-welcome-hero') && i.naturalWidth));
  await button(page, 'Start Reading').click();
  await button(page, /^Read A Light on the Path,/).click();
  await button(page, 'Hear this page').click();
  await button(page, 'Stop reading to me').waitFor();
  // Test the actual rendered background, including in-progress CSS transitions.
  const words = new Set();
  for (let i = 0; i < 20; i++) {
    const spoken = await page.locator('[aria-label^="Read from "]').evaluateAll(nodes =>
      nodes.filter(el => !['transparent', 'rgba(0, 0, 0, 0)'].includes(getComputedStyle(el).backgroundColor))
        .map(el => el.textContent));
    assert.ok(spoken.length <= 1, 'More than one highlighted word: ' + spoken.join(', '));
    if (spoken.length) words.add(spoken[0]);
    await page.waitForTimeout(100);
  }
  assert.ok(words.size > 1, 'The spoken highlight should advance.');
  await button(page, 'Stop reading to me').click();
  await page.getByTestId('next-page').click();
  await page.getByText('Page 2 of 5', { exact: true }).waitFor();
  await page.close();
}

async function run() {
  const browser = await engine.launch({ executablePath: process.env.BROWSER_PATH });
  try {
    for (const [width, height] of [[390, 844], [820, 1180], [844, 390], [1366, 768], [1920, 1080]]) {
      await welcome(browser, width, height);
      console.log('Welcome passed at ' + width + ' × ' + height);
    }
    await readWithBlockedStorage(browser);
    console.log('Blocked storage, still picture, narration, highlighting and page turn passed.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
