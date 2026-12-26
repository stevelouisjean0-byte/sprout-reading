// Optional end-to-end check against a running web export: Echo Reading and Repeated Reading on one story.
// It proves a story read again adds no second finished story, star or bookmark. See docs/READING-MODES.md.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const story = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'stories-starting.json'), 'utf8')).concat(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'stories.json'), 'utf8')))
  .find(item => item.id === 'water-for-the-little-plant');
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('sprout-reading-v1') || '{}'));
const pages = story.paragraphs.length;

async function open(browser, width, height) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    window.started = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { this.addEventListener('playing', () => { window.started += 1; }, { once: true }); return play.call(this); };
  });
  await page.goto(url);
  await button(page, 'Start Reading').click();
  await button(page, 'Library').last().click();
  await page.getByLabel('Search stories').fill(story.title);
  await button(page, new RegExp('^Read ' + story.title + ',')).click();
  await page.getByText(`Page 1 of ${pages}`, { exact: true }).waitFor();
  return page;
}

(async () => {
  const browser = await chromium.launch();

  // 1. The three ways to read fit on the smallest phone, and Echo shows one sentence at a time.
  const small = await open(browser, 320, 568);
  const group = small.getByRole('radiogroup', { name: 'Who reads' });
  assert.equal(await group.getByRole('radio').count(), 3, 'Sprout reads, I read and Echo.');
  const box = await group.boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 320, 'The switch stays inside a 320 wide screen.');
  assert.ok(box.height <= 64, `The switch is one row on a small phone, not ${Math.round(box.height)} tall.`);
  await small.screenshot({ path: process.argv[3] || '/tmp/echo-320.jpg', type: 'jpeg', quality: 70 });
  const before = await small.evaluate(() => window.started);
  await group.getByRole('radio', { name: /^Echo/ }).click();
  await button(small, 'Next sentence').waitFor();
  await small.waitForFunction(count => window.started > count, before);
  assert.equal(await group.getByRole('radio', { name: /^Echo/ }).getAttribute('aria-checked'), 'true');
  await small.getByText(/Listen to the sentence\. Then you read it\.|Your turn\. Read the same sentence\.|Tap a word/).first().waitFor();
  // Leaving Echo brings the whole page back.
  await group.getByRole('radio', { name: 'Sprout reads', exact: true }).click();
  await button(small, /^(Next page|Story questions)$/).waitFor();
  console.log('Echo Reading passed: three choices in one row at 320 wide, one sentence at a time with sound, and back to the whole page.');
  await small.context().close();

  // 2. Read the story, answer the questions, then read it again.
  const page = await open(browser, 390, 844);
  for (let n = 1; n <= pages; n++) { await page.getByText(`Page ${n} of ${pages}`, { exact: true }).waitFor(); await page.getByTestId('next-page').click(); }
  for (const [n, { correctIndex }] of story.questions.entries()) {
    await page.getByText(`Story question ${n + 1} of ${story.questions.length}`, { exact: true }).waitFor();
    await page.getByRole('radio').nth(correctIndex).click();
    await button(page, /^(Next question|Finish my story)$/).click();
  }
  await button(page, 'Read it again from the first page').waitFor();
  const first = await saved(page);
  assert.equal(first.sessions.length, 1, 'One finished story is saved.');
  await button(page, 'Read it again from the first page').click();
  for (let n = 1; n <= pages; n++) { await page.getByText(`Page ${n} of ${pages} · Reading 2`, { exact: true }).waitFor(); await page.getByTestId('next-page').click(); }
  await page.getByText(`You read ${story.title} 2 times today.`, { exact: true }).waitFor();
  assert.equal(await page.getByText(/^Story question/).count(), 0, 'The questions are not asked again.');
  const second = await saved(page);
  assert.deepEqual(second.sessions, first.sessions, 'Reading again adds no second finished story and changes no answer.');
  assert.deepEqual(second.readers[0].stars, first.readers[0].stars, 'Reading again adds no star.');
  assert.deepEqual(second.bookmarks, first.bookmarks, 'Reading again leaves no bookmark.');
  assert.deepEqual(second.practices, first.practices);
  // A third reading, then close: still one finished story.
  await button(page, 'Read it again from the first page').click();
  await page.getByText(`Page 1 of ${pages} · Reading 3`, { exact: true }).waitFor();
  await button(page, 'Save my place and close').or(button(page, 'Close story')).first().click();
  await page.getByLabel('Search stories').waitFor();
  const third = await saved(page);
  assert.deepEqual(third.sessions, first.sessions, 'Closing in the middle of another reading saves no second story.');
  assert.deepEqual(third.bookmarks, first.bookmarks, 'Closing in the middle of another reading leaves no bookmark.');
  console.log('Repeated Reading passed: Reading 2 and 3 are shown, the questions are asked once, and no story, star or bookmark is added.');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
