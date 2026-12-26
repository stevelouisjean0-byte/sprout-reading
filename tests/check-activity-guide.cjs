// Optional check against a running web export: the learning line on two start pages at the smallest phone size.
// Needs Playwright.  node tests/check-activity-guide.cjs http://127.0.0.1:8081/
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 320, height: 568 } })).newPage();
  page.setDefaultTimeout(8000);
  await page.goto(url);
  await button(page, 'Start Reading').click();
  await button(page, 'Practice').last().click();

  // A number round: the line sits under the title and Start a round can still be reached.
  await button(page, /^Count to 20/).click();
  const line = page.getByText('You are learning to count to twenty.', { exact: true });
  await line.waitFor();
  const start = button(page, 'Start a round');
  await start.scrollIntoViewIfNeeded();
  const box = await start.boundingBox();
  assert.ok(box && box.y >= 0 && box.y + box.height <= 568, 'Start a round is on screen at 320 by 568.');
  if (process.argv[3]) await page.screenshot({ path: process.argv[3], type: 'jpeg', quality: 70 });
  // Spanish directions: the Spanish line is not reviewed yet, so no learning line shows. English is not slipped in.
  await button(page, 'Español').click();
  await button(page, 'Empezar').waitFor();
  assert.equal(await page.getByText(/^You are learning/).count(), 0, 'No English learning line under Spanish directions.');
  assert.equal(await page.getByText(/^Estás aprendiendo/).count(), 0, 'No unreviewed Spanish line either.');
  await button(page, 'Back to practice activities').click();

  // A practice activity: the line sits above the worked example.
  await button(page, /Word families\./).click();
  await page.getByText('You are learning words that end with the same sounds.', { exact: true }).waitFor();
  await page.getByText('FIRST, AN EXAMPLE', { exact: true }).waitFor();
  const begin = button(page, /^Start \d+ questions$/);
  await begin.scrollIntoViewIfNeeded();
  assert.ok(await begin.isVisible());
  console.log('Activity guide passed: the learning line shows on a number round and a practice activity at 320 by 568, and no line shows under Spanish directions.');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
