// Optional end-to-end check against a running web export: a new reader's first story, one round card and every
// library title. See docs/READING-FLOW.md for how to run it.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const library = ['stories', 'stories-starting', 'stories-growing', 'stories-stretching']
  .flatMap(name => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', name + '.json'), 'utf8')));
const story = library.find(item => item.id === 'water-for-the-little-plant');
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const exactly = text => new RegExp('^' + text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(, tap this one)?$');

/** Counts recordings that really start. The page is new, so nothing is saved yet. */
async function open(browser, width = 390, height = 844) {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    window.started = 0;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if ((this.src.startsWith('blob:') || this.src.includes('.mp3')) && !this.counted) {
        this.counted = true;
        this.addEventListener('playing', () => { window.started += 1; }, { once: true });
      }
      return play.call(this);
    };
  });
  await page.goto(url);
  await button(page, 'Start Reading').click();
  return page;
}
const started = page => page.evaluate(() => window.started);
const speaks = (page, before, what) => page.waitForFunction(count => window.started > count, before, { timeout: 8000 })
  .catch(() => { throw new Error(what + ' opened in silence'); });

async function firstStory(browser) {
  const page = await open(browser);
  await button(page, 'Progress').last().click();
  await page.getByText('Your first star is waiting').waitFor();
  await button(page, 'Library').last().click();
  await page.getByLabel('Search stories').fill(story.title);
  let before = await started(page);
  await button(page, new RegExp('^Read ' + story.title + ',')).click();
  for (let n = 1; n <= story.paragraphs.length; n++) {
    await page.getByText(`Page ${n} of ${story.paragraphs.length}`, { exact: true }).waitFor();
    await speaks(page, before, 'Page ' + n);
    const picture = await page.getByTestId('page-picture').boundingBox();
    assert.ok(Math.abs(picture.width / picture.height - 1.5) < .02, `The picture on page ${n} keeps its shape.`);
    before = await started(page);
    await page.getByTestId('next-page').click();
  }

  // The first question is missed twice on purpose. Only its right answer opens the way forward.
  for (const [n, { options, correctIndex }] of story.questions.entries()) {
    await page.getByText(`Story question ${n + 1} of ${story.questions.length}`, { exact: true }).waitFor();
    await speaks(page, before, 'Question ' + (n + 1));
    const next = button(page, /^(Next question|Finish my story)$/), choice = index => page.getByRole('radio').nth(index);
    assert.ok(await next.isDisabled(), 'Next waits for an answer.');
    const wrong = options.map((_, index) => index).filter(index => index !== correctIndex);
    const misses = n === 0 ? wrong.slice(0, 2) : [];
    for (const [k, index] of misses.entries()) {
      before = await started(page);
      await choice(index).click();
      await page.getByText(k === 0 ? 'Try again. Here is a clue.' : 'Let’s find it together.').waitFor();
      await speaks(page, before, 'The clue');
      assert.ok(await next.isDisabled(), `Next stays closed after ${k + 1} wrong taps.`);
      assert.equal(await page.getByText(/^Here is the answer: /).count(), k ? 1 : 0, 'The answer is shown only after a second miss.');
    }
    if (misses.length) {
      assert.equal(await button(page, 'Look back in the story').count(), 1);
      for (const index of wrong) assert.ok(await choice(index).isDisabled(), 'After two misses only the answer can be tapped.');
    }
    await choice(correctIndex).click();
    await page.getByText('Great job!', { exact: true }).first().waitFor();
    assert.ok(await next.isEnabled(), 'The right answer opens Next.');
    before = await started(page);
    if (n < story.questions.length - 1) await next.click();
  }

  // The child walks away without the last button. The story still counts, today and after a restart.
  await button(page, 'Save my place and close').click();
  for (const again of [false, true]) {
    if (again) { await page.reload(); await button(page, 'Start Reading').click(); }
    await button(page, 'Progress').last().click();
    await page.getByText('Your reading history', { exact: true }).waitFor();
    await button(page, 'Revisit ' + story.title).waitFor();
    assert.equal(await page.getByText('Your first star is waiting').count(), 0);
    const text = await page.evaluate(() => document.body.innerText);
    assert.match(text, /Stories finished\s+1\b/);
    assert.match(text, /\b1 star\b/i);
  }
  await page.context().close();
}

async function vocabularyCard(browser) {
  const page = await open(browser);
  await button(page, 'Practice').last().click();
  let before = await started(page);
  await button(page, /^Vocabulary builder\./).first().click();
  await speaks(page, before, 'The vocabulary card');
  const card = await page.evaluate(() => document.body.innerText);
  before = await started(page);
  await button(page, 'Try it').click();
  await speaks(page, before, 'The vocabulary question');
  const meanings = library.flatMap(item => item.vocabulary.map(word => word.definition));
  const choices = (await page.getByRole('button').evaluateAll(all => all.map(one => one.getAttribute('aria-label')))).filter(label => meanings.includes(label));
  const answer = choices.find(label => card.includes(label)), next = button(page, /^(Next card|See my stars)$/);
  assert.equal(choices.length, 3);
  for (const [k, miss] of choices.filter(label => label !== answer).entries()) {
    before = await started(page);
    await button(page, exactly(miss)).click();
    await speaks(page, before, 'The vocabulary clue');
    assert.equal(await next.count(), 0, `The next card stays closed after ${k + 1} wrong taps.`);
  }
  await button(page, exactly(answer)).click();
  await next.waitFor();
  await page.context().close();
}

async function libraryTitles(browser, width) {
  const page = await open(browser, width, 700);
  await button(page, 'Library').last().click();
  const seen = new Set();
  for (;;) {
    const cards = await page.evaluate(titles => [...document.querySelectorAll('div')].filter(box => titles.includes(box.textContent) && !box.children.length)
      .map(box => ({ title: box.textContent, cut: box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1 || getComputedStyle(box).textOverflow === 'ellipsis' })), library.map(item => item.title));
    for (const { title, cut } of cards) { assert.ok(!cut, `"${title}" is cut at ${width} wide.`); seen.add(title); }
    const more = button(page, 'Next stories');
    if (await more.isDisabled()) break;
    await more.click();
  }
  assert.equal(seen.size, library.length);
  await page.context().close();
}

async function run() {
  const browser = await engine.launch({ executablePath: process.env.BROWSER_PATH });
  try {
    await firstStory(browser);
    console.log('First story passed: sound and a picture on every page, no way past a missed question, and progress saved.');
    await vocabularyCard(browser);
    console.log('Vocabulary card passed: it speaks, and only the right answer opens the next card.');
    for (const width of [320, 390]) await libraryTitles(browser, width);
    console.log(`All ${library.length} library titles are whole at 320 and 390 wide.`);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
