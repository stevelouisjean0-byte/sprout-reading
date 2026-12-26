// Optional check against a running web export: the learning line on four screens at the smallest phone size, and the end of Words to visit again.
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
  await button(page, /^Back to/).first().click();

  // Say sight words: the line shows on the first word, and the word itself is still on screen.
  await button(page, /^Say sight words\./).click();
  await page.getByText('You are learning to read sight words out loud.', { exact: true }).waitFor();
  const word = await page.getByRole('heading').nth(1).boundingBox();
  assert.ok(word && word.y >= 0 && word.y + word.height <= 568, 'The first sight word is on screen at 320 by 568.');
  await page.close();

  // Words to visit again, with a made-up save: the line shows, and marking the last word shows a finish and a way back.
  const day = new Date(), date = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const data = { schema: 1, activeReaderId: 'reader-1', sessions: [], words: [], bookmarks: [], practices: [], favorites: [], customStories: [],
    settings: { textSize: 26, voiceEnabled: false, speechRate: 0.82 },
    readers: [{ id: 'reader-1', name: 'Sunny', level: 'Starting', goal: 10, avatar: 'sprout', practiceWords: [{ word: 'kite', storyId: 'the-red-kite', page: 0, why: 'skipped', date, times: 1 }] }] };
  const second = await (await browser.newContext({ viewport: { width: 320, height: 568 } })).newPage();
  second.setDefaultTimeout(8000);
  await second.addInitScript(([key, value]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, value); sessionStorage.setItem('seeded', '1'); } }, ['sprout-reading-v1', JSON.stringify(data)]);
  await second.goto(url);
  await button(second, 'Start Reading').click();
  await button(second, 'Practice').last().click();
  await button(second, /^Words to visit again\./).click();
  await second.getByText('You are learning to read words from your stories again.', { exact: true }).waitFor();
  assert.equal(await second.getByText('Every word on your list has a star.', { exact: true }).count(), 0, 'No finish before the word is marked.');
  await button(second, 'I can read it: kite').click();
  await second.getByText('Every word on your list has a star.', { exact: true }).waitFor();
  const back = button(second, 'Back to Practice').last();
  await back.scrollIntoViewIfNeeded();
  await back.click();
  await button(second, /^Say sight words\./).waitFor();
  const saved = JSON.parse(await second.evaluate(key => localStorage.getItem(key), 'sprout-reading-v1'));
  assert.equal(saved.readers[0].practiceWords[0].known, true, 'The word is saved as one the reader can read.');
  assert.deepEqual([saved.sessions.length, saved.practices.length], [0, 0], 'Marking a word adds no session and no practice round.');
  console.log('Activity guide passed: the learning line shows on a number round, a practice activity, Say sight words and Words to visit again at 320 by 568. No line shows under Spanish directions. Words to visit again ends with a finish and a way back.');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
