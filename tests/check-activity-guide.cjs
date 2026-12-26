// Optional check against a running web export: the learning line and worked examples where there is room, and
// that the way forward is on screen without scrolling on a small phone. Every saved record here is made up.
// Needs Playwright.  node tests/check-activity-guide.cjs http://127.0.0.1:8081/ [screenshot.jpg]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const learning = page => page.getByText(/^You are learning/);
const story = require('../src/stories-starting.json')[0];

/** Is this control drawn inside the window and inside the scrolling area that holds it, with no scrolling done? */
const inView = locator => locator.evaluate(node => {
  const box = node.getBoundingClientRect();
  let edge = innerHeight;
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    const flow = getComputedStyle(parent).overflowY;
    if ((flow === 'auto' || flow === 'scroll') && parent.clientHeight > 200) { edge = Math.min(edge, parent.getBoundingClientRect().bottom); break; }
  }
  return box.height > 0 && box.top >= 0 && box.bottom <= edge + 1;
});
/** How far the tallest scrolling area on screen can scroll, in points. Zero means the screen fits. */
const scrolls = page => page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('div')]
  .filter(node => node.clientHeight > 200 && getComputedStyle(node).overflowY !== 'visible').map(node => node.scrollHeight - node.clientHeight)));

const ways = {
  game: title => async page => { await button(page, 'Practice').last().click(); await button(page, new RegExp('^' + title + '\\.')).first().click(); await button(page, 'Try it').waitFor(); },
  round: title => async page => { await button(page, 'Practice').last().click(); await button(page, new RegExp('^' + title)).first().click(); await button(page, 'Start a round').waitFor(); },
  practice: async page => { await button(page, 'Practice').last().click(); await button(page, /Begin activity\.$/).first().click(); await button(page, /^Start \d+ questions$/).waitFor(); },
  sight: async page => { await button(page, 'Practice').last().click(); await button(page, /^Say sight words\./).first().click(); await page.getByText(/^WORD 1 OF/).waitFor(); },
  // Two names: Open word lesson here, and with draft 33 a longer spoken name that ends in Start lesson.
  lesson: async page => { await button(page, 'Practice').last().click(); await button(page, /Open word lesson|Start lesson$/).first().click(); await button(page, 'Build with me').waitFor(); },
  question: async page => {
    await button(page, 'Library').last().click();
    await page.getByLabel('Search stories').fill(story.title);
    await button(page, new RegExp('^Read ' + story.title + ',')).click();
    for (let n = 1; n <= story.paragraphs.length; n++) {
      await page.getByText(`Page ${n} of ${story.paragraphs.length}`, { exact: true }).waitFor();
      assert.equal(await learning(page).count(), 0, 'A story page carries no learning line: the page is the picture and the words.');
      await page.getByTestId('next-page').click();
    }
    await page.getByRole('radio').first().waitFor();
  },
};

(async () => {
  const browser = await chromium.launch();
  const open = async ([width, height], way, save) => {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    page.setDefaultTimeout(8000);
    if (save) await page.addInitScript(([key, value]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, value); sessionStorage.setItem('seeded', '1'); } }, ['sprout-reading-v1', JSON.stringify(save)]);
    await page.goto(url);
    await button(page, 'Start Reading').click();
    await way(page);
    await page.waitForTimeout(400);
    return page;
  };
  const tall = [430, 932], phone = [390, 844], small = [375, 667], smallest = [320, 568];

  // 1. Where there is room, every activity says what is learned, and examples open, close and open again.
  let page = await open(phone, ways.round('Count to 20'));
  await page.getByText('You are learning to count to twenty.', { exact: true }).waitFor();
  await page.getByText('A full frame is 10.', { exact: true }).waitFor();
  await button(page, 'Hide the example').click();
  assert.equal(await page.getByText('A full frame is 10.', { exact: true }).count(), 0, 'The example closes.');
  await button(page, 'See an example').click();
  await page.getByText('A full frame is 10.', { exact: true }).waitFor();
  assert.ok(await inView(button(page, 'Start a round')), 'Start a round is on screen with the example open.');
  if (process.argv[3]) await page.screenshot({ path: process.argv[3], type: 'jpeg', quality: 70 });
  // Spanish directions: nothing is reviewed yet, so no line and no example show. English is not slipped in.
  await button(page, 'Español').click();
  await button(page, 'Empezar').waitFor();
  assert.equal(await learning(page).count(), 0, 'No English learning line under Spanish directions.');
  assert.equal(await page.getByText(/^Estás aprendiendo/).count(), 0, 'No unreviewed Spanish line either.');
  assert.equal(await button(page, /example/i).count(), 0, 'No English example under Spanish directions.');
  await page.close();

  for (const [name, way, size] of [['Sight words card', ways.game('Sight words'), phone], ['Say sight words', ways.sight, phone], ['a practice activity', ways.practice, tall], ['the word lesson', ways.lesson, tall]]) {
    page = await open(size, way);
    assert.equal(await learning(page).count(), 1, `The learning line shows on ${name}.`);
    await page.close();
  }

  page = await open(phone, ways.question);
  await page.getByText('You are learning to find answers in the story.', { exact: true }).waitFor();
  assert.equal(await page.getByText(/Answer: Sam\./).count(), 0, 'The example starts closed, so the question keeps its place.');
  await button(page, 'See an example').click();
  await page.getByText(/Answer: Sam\./).waitFor();
  await button(page, 'Hide the example').click();
  assert.equal(await page.getByText(/Answer: Sam\./).count(), 0, 'The example closes again.');
  await page.close();

  // 2. Words to visit again, with a made-up save: the line shows, and marking the last word shows a finish and a way back.
  const day = new Date(), date = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const save = { schema: 1, activeReaderId: 'reader-1', sessions: [], words: [], bookmarks: [], practices: [], favorites: [], customStories: [],
    settings: { textSize: 26, voiceEnabled: false, speechRate: 0.82 },
    readers: [{ id: 'reader-1', name: 'Sunny', level: 'Starting', goal: 10, avatar: 'sprout', practiceWords: [{ word: 'kite', storyId: 'the-red-kite', page: 0, why: 'skipped', date, times: 1 }] }] };
  page = await open(phone, async at => { await button(at, 'Practice').last().click(); await button(at, /^Words to visit again\./).click(); }, save);
  await page.getByText('You are learning to read words from your stories again.', { exact: true }).waitFor();
  assert.equal(await page.getByText('Every word on your list has a star.', { exact: true }).count(), 0, 'No finish before the word is marked.');
  await button(page, 'I can read it: kite').click();
  await page.getByText('Every word on your list has a star.', { exact: true }).waitFor();
  await button(page, 'Back to Practice').last().click();
  await button(page, /^Say sight words\./).waitFor();
  const saved = JSON.parse(await page.evaluate(key => localStorage.getItem(key), 'sprout-reading-v1'));
  assert.equal(saved.readers[0].practiceWords[0].known, true, 'The word is saved as one the reader can read.');
  assert.deepEqual([saved.sessions.length, saved.practices.length], [0, 0], 'Marking a word adds no session and no practice round.');
  await page.close();

  // 3. The way forward is on screen with no scrolling, down to the smallest phone. Nothing new is added where there is no room.
  const forward = [
    ...['ABCs', 'Counting', 'Sight words', 'Vocabulary builder'].map(title => [title + ' card', ways.game(title), page => button(page, 'Try it')]),
    ...['Count to 20', 'Number patterns', 'Add to 10'].map(title => [title + ' start', ways.round(title), page => button(page, 'Start a round')]),
    ['a practice activity', ways.practice, page => button(page, /^Start \d+ questions$/)],
    ['the word lesson', ways.lesson, page => button(page, 'Build with me')],
  ];
  for (const size of [smallest, small, phone]) for (const [name, way, control] of forward) {
    page = await open(size, way);
    assert.ok(await inView(control(page)), `${name}: the way forward is on screen at ${size.join(' by ')} without scrolling.`);
    if (size === smallest) assert.equal(await learning(page).count(), 0, `${name} keeps its layout at ${size.join(' by ')}.`);
    await page.close();
  }
  // 4. From an iPhone SE up, these screens fit whole: nothing scrolls.
  for (const size of [small, phone]) for (const [name, way] of [...forward.slice(0, 7), ['Say sight words', ways.sight], ['the first story question', ways.question]]) {
    page = await open(size, way);
    assert.equal(await scrolls(page), 0, `${name} fits at ${size.join(' by ')} with no scrolling.`);
    if (name === 'the first story question') for (const choice of await page.getByRole('radio').all()) assert.ok(await inView(choice), `Every answer is on screen at ${size.join(' by ')}.`);
    await page.close();
  }
  console.log('Activity guide passed. Where there is room the learning line shows and examples open, close and open again. Nothing shows under Spanish directions. Words to visit again ends with a finish and a way back. The way forward is on screen without scrolling at 320 by 568, 375 by 667 and 390 by 844, and the games, round starts, Say sight words and the first story question fit whole from 375 by 667 up.');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
