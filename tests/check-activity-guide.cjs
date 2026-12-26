// Optional check against a running web export: the learning line and worked examples at the smallest phone size, and the end of Words to visit again.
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
  // The worked example shows, closes and opens again, and it gives no round answer away.
  await page.getByText('A full frame is 10.', { exact: true }).waitFor();
  await button(page, 'Hide the example').click();
  assert.equal(await page.getByText('A full frame is 10.', { exact: true }).count(), 0, 'The example closes.');
  await button(page, 'See an example').click();
  await page.getByText('A full frame is 10.', { exact: true }).waitFor();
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
  assert.equal(await button(page, /example/i).count(), 0, 'No English example under Spanish directions.');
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
  await second.close();

  // A story: the line shows on the first page only, and the first question offers an example that opens and closes.
  const third = await (await browser.newContext({ viewport: { width: 320, height: 568 } })).newPage();
  third.setDefaultTimeout(8000);
  await third.goto(url);
  await button(third, 'Start Reading').click();
  const story = require('../src/stories-starting.json')[0];
  await button(third, 'Library').last().click();
  await third.getByLabel('Search stories').fill(story.title);
  await button(third, new RegExp('^Read ' + story.title + ',')).click();
  const storyLine = third.getByText('You are learning to read a story and follow what happens.', { exact: true });
  await storyLine.waitFor();
  const picture = await third.getByTestId('page-picture').boundingBox();
  assert.ok(picture && picture.y < 568, 'The first picture still starts on screen at 320 by 568.');
  for (let n = 1; n <= story.paragraphs.length; n++) {
    await third.getByText(`Page ${n} of ${story.paragraphs.length}`, { exact: true }).waitFor();
    if (n > 1) assert.equal(await storyLine.count(), 0, 'The line is on the first page only.');
    await third.getByTestId('next-page').click();
  }
  await third.getByText('You are learning to find answers in the story.', { exact: true }).waitFor();
  assert.equal(await third.getByText('Answer: Sam.', { exact: false }).count(), 0, 'The example starts closed, so the question keeps its place.');
  await button(third, 'See an example').click();
  await third.getByText(/Answer: Sam\./).waitFor();
  await button(third, 'Hide the example').click();
  assert.equal(await third.getByText(/Answer: Sam\./).count(), 0, 'The example closes again.');
  await third.close();

  // The word lesson: the line shows on the first step, and Build with me can still be reached.
  const lesson = await (await browser.newContext({ viewport: { width: 320, height: 568 } })).newPage();
  lesson.setDefaultTimeout(8000);
  await lesson.goto(url);
  await button(lesson, 'Start Reading').click();
  await button(lesson, 'Practice').last().click();
  // Two names: Open word lesson here, and with draft 33 a longer spoken name that ends in Start lesson.
  await button(lesson, /Open word lesson|Start lesson$/).first().click();
  await lesson.getByText(/^You are learning/).first().waitFor();
  const build = button(lesson, 'Build with me');
  await build.scrollIntoViewIfNeeded();
  const reach = await build.boundingBox();
  assert.ok(reach && reach.y >= 0 && reach.y + reach.height <= 568, 'Build with me is on screen at 320 by 568.');
  await build.click();
  assert.equal(await lesson.getByText(/^You are learning/).count(), 0, 'The line is on the first step only.');
  await lesson.close();

  // A game: on a phone with room the line shows on the first card and Try it stays on screen. On the smallest phone the card is left as it was.
  for (const [width, height, shows] of [[390, 844, 1], [320, 568, 0]]) {
    const game = await (await browser.newContext({ viewport: { width, height } })).newPage();
    game.setDefaultTimeout(8000);
    await game.goto(url);
    await button(game, 'Start Reading').click();
    await button(game, 'Practice').last().click();
    await button(game, /^Sight words\./).first().click();
    const tryIt = button(game, 'Try it');
    await tryIt.waitFor();
    assert.equal(await game.getByText(/^You are learning/).count(), shows, `Sight words at ${width} by ${height}`);
    const spot = await tryIt.boundingBox();
    assert.ok(spot && spot.y + spot.height <= height, `Try it is on screen at ${width} by ${height} without scrolling.`);
    await game.close();
  }
  console.log('Activity guide passed: the learning line shows on a number round, a practice activity, Say sight words, Words to visit again, the first story page, the first story question and the first step of the word lesson at 320 by 568, and on a game where there is room. Worked examples open, close and open again. No line or example shows under Spanish directions. Words to visit again ends with a finish and a way back.');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
