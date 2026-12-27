// Optional check against a running web export: an activity page fits its window, so a child never scrolls to
// read a direction, find an answer or reach the next step. See docs/FITS-THE-WINDOW.md.
// The sizes are the room each device gives the app once the status bar, the notch and the home bar are taken off.
// Needs Playwright.  node tests/check-fits-whole.cjs http://127.0.0.1:8081/ [quick]
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const quick = process.argv[3] === 'quick';
const sizes = { 'iPhone SE': [375, 647], 'iPhone mini': [375, 728], 'iPhone 14': [390, 763], 'iPhone 16': [393, 759], 'iPhone Pro Max': [430, 839],
  'iPad mini': [744, 1089], 'iPad': [820, 1136], 'iPad Pro': [1024, 1322], 'iPad on its side': [1180, 776] };
const walked = quick ? ['iPhone 14'] : ['iPhone SE', 'iPhone mini', 'iPhone 14', 'iPad on its side'];
const story = require('../src/stories-starting.json')[0];
// The questions and lessons are TypeScript, so one small Node run hands them over as JSON.
const src = file => path.join(__dirname, '..', 'src', file).replace(/\\/g, '/');
const load = code => JSON.parse(execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', code], { encoding: 'utf8', maxBuffer: 1e8 }));
const questions = load(`import { getPracticeQuestions as q } from '${src('phonics-content.ts')}'; console.log(JSON.stringify(Object.fromEntries(['phonics', 'sentences', 'vocabulary'].map(a => [a, q(a, 'Starting')]))));`);
const lesson = load(`import { lessons } from '${src('word-path.ts')}'; console.log(JSON.stringify(lessons[0]));`);

const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
/** How far the tallest scrolling area on screen can scroll, in points. Zero means the page fits. */
const scrolls = page => page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('div')]
  .filter(node => node.clientHeight > 200 && getComputedStyle(node).overflowY !== 'visible').map(node => node.scrollHeight - node.clientHeight)));
const practice = page => button(page, 'Practice').last().click();
const kinds = { phonics: 'Sounds', sentences: 'Sentences', vocabulary: 'Meaning' };
const begin = kind => async page => { await practice(page); await button(page, new RegExp('^' + kind + '\\..*Begin activity\\.$')).first().click(); await button(page, /^Start \d+ questions$/).waitFor(); };
const game = title => async page => { await practice(page); await button(page, new RegExp('^' + title + '\\.')).first().click(); await button(page, 'Try it').waitFor(); };
const round = title => async page => { await practice(page); await button(page, new RegExp('^' + title)).first().click(); await button(page, 'Start a round').waitFor(); };
const openLesson = async page => { await practice(page); await button(page, /Open word lesson|Start lesson$/).first().click(); await button(page, 'Build with me').waitFor(); };
const openStory = async page => { await button(page, 'Library').last().click(); await page.getByLabel('Search stories').fill(story.title); await button(page, new RegExp('^Read ' + story.title + ',')).click(); await page.getByText(`Page 1 of ${story.paragraphs.length}`, { exact: true }).waitFor(); };
const quiet = async page => { const stop = button(page, 'Stop reading to me'); if (await stop.count()) await stop.click(); };

/** The first screen of every activity. */
const starts = {
  'Word families, first page': begin('Sounds'), 'Sentence studio, first page': begin('Sentences'), 'Word detective, first page': begin('Meaning'),
  'the word lesson, Listen': openLesson,
  'ABCs card': game('ABCs'), 'Counting card': game('Counting'), 'Sight words card': game('Sight words'), 'Vocabulary builder card': game('Vocabulary builder'),
  'Count to 20 start': round('Count to 20'), 'Number patterns start': round('Number patterns'), 'Add to 10 start': round('Add to 10'),
  'Say sight words': async page => { await practice(page); await button(page, /^Say sight words\./).first().click(); await page.getByText(/^WORD 1 OF/).waitFor(); },
  'a story page': openStory,
  'a story page after it is read': async page => { await openStory(page); await quiet(page); },
  'a story page with the word guide': async page => { await openStory(page); await quiet(page); await button(page, 'Guide me').click(); await button(page, 'Stop guide').waitFor(); },
};

(async () => {
  const browser = await chromium.launch();
  const open = async ([width, height]) => {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    page.setDefaultTimeout(8000);
    await page.goto(url); await button(page, 'Start Reading').click();
    return page;
  };
  const fits = async (page, name, device) => { await page.waitForTimeout(400); assert.equal(await scrolls(page), 0, `${name} fits on ${device} with no scrolling.`); };

  // 1. Every activity opens on a page that fits, on every device.
  for (const [device, size] of Object.entries(quick ? { 'iPhone 14': sizes['iPhone 14'] } : sizes)) for (const [name, way] of Object.entries(starts)) {
    const page = await open(size); await way(page); await fits(page, name, device); await page.close();
  }
  console.log('Start pages passed: ' + Object.keys(starts).length + ' screens fit on ' + (quick ? 1 : Object.keys(sizes).length) + ' devices.');

  for (const device of walked) {
    const size = sizes[device];
    // 2. A practice activity from its first page to its finish, with two misses on the first question.
    for (const activity of Object.keys(kinds)) {
      const page = await open(size); await begin(kinds[activity])(page);
      await button(page, /^Start \d+ questions$/).click();
      for (const [i, q] of questions[activity].entries()) {
        await page.getByText(new RegExp('^QUESTION ' + (i + 1) + ' OF')).first().waitFor(); await fits(page, `${activity} question ${i + 1}`, device);
        if (activity === 'sentences') {
          const right = q.answer.split(' '), add = async words => { for (const word of words) await button(page, word + ', add to your sentence').first().click(); };
          if (i === 0) {
            await add([right[1], right[0], ...right.slice(2)]); await button(page, 'Check my sentence').click(); await fits(page, 'sentences after one miss', device);
            await button(page, 'Start again').click(); await add([...right].reverse()); await button(page, 'Check my sentence').click(); await fits(page, 'sentences after two misses', device);
            await button(page, 'Start again').click();
          }
          await add(right); await fits(page, `sentences question ${i + 1}, built`, device); await button(page, 'Check my sentence').click();
        } else {
          const radios = page.getByRole('radio'), wrong = (q.options ?? q.families).map((_, n) => n).filter(n => n !== q.correctIndex);
          if (i === 0) for (const [k, n] of wrong.slice(0, 2).entries()) { await radios.nth(n).click(); await fits(page, `${activity} after ${k + 1} miss${k ? 'es' : ''}`, device); }
          await radios.nth(q.correctIndex).click();
        }
        const next = button(page, i + 1 === questions[activity].length ? 'See my practice' : 'Next question');
        await next.waitFor(); await fits(page, `${activity} question ${i + 1}, found`, device);
        const box = await next.boundingBox(); assert.ok(box && box.y + box.height <= size[1] + 1, `${activity}: the way forward is on screen on ${device}.`);
        await next.click();
      }
      await button(page, 'Choose another activity').waitFor(); await fits(page, `${activity} finish page`, device);
      await page.close();
    }
    // 3. The word lesson, all four steps and its finish.
    {
      const page = await open(size), scene = lesson.forms[0], add = async word => { for (const tile of word.split('.')) { await button(page, 'Add ' + tile).first().click(); await page.waitForTimeout(120); } };
      await openLesson(page); await fits(page, 'the lesson, Listen', device);
      await button(page, 'Build with me').click(); await button(page, 'Check my word').waitFor(); await fits(page, 'the lesson, Build', device);
      await add(lesson.guide); await button(page, 'Check my word').click(); await button(page, 'Try on my own').waitFor(); await fits(page, 'the lesson, built', device);
      await button(page, 'Try on my own').click(); await button(page, 'Check my word').waitFor(); await fits(page, 'the lesson, Try', device);
      await add([...scene.target.split('.')].reverse().join('.')); await button(page, 'Check my word').click(); await fits(page, 'the lesson, Try after a miss', device);
      if (await button(page, 'Clear').isEnabled()) await button(page, 'Clear').click();
      await add(scene.target); await button(page, 'Check my word').click(); await button(page, 'Read a tiny story').waitFor(); await fits(page, 'the lesson, tried', device);
      await button(page, 'Read a tiny story').click(); await button(page, scene.choices[0]).waitFor(); await fits(page, 'the lesson, Read', device);
      await button(page, scene.choices[1]).click(); await fits(page, 'the lesson, Read after one miss', device);
      await button(page, scene.choices[2]).click(); await fits(page, 'the lesson, Read after two misses', device);
      await button(page, scene.choices[0]).click(); await button(page, 'Finish lesson').waitFor(); await fits(page, 'the lesson finish', device);
      await page.close();
    }
    // 4. A story: every page, every question and its explanation, and the finish page.
    {
      const page = await open(size); await openStory(page);
      for (let n = 1; n <= story.paragraphs.length; n++) {
        await page.getByText(`Page ${n} of ${story.paragraphs.length}`, { exact: true }).waitFor(); await fits(page, 'story page ' + n, device);
        await quiet(page); await fits(page, `story page ${n} after it is read`, device);
        await page.getByTestId('next-page').click();
      }
      for (const [i, q] of story.questions.entries()) {
        await page.getByRole('radio').first().waitFor(); await fits(page, 'story question ' + (i + 1), device);
        await page.getByRole('radio').nth(q.correctIndex).click(); await page.getByText('You found it', { exact: true }).waitFor(); await fits(page, `story question ${i + 1}, found`, device);
        await button(page, i === story.questions.length - 1 ? 'Finish my story' : 'Next question').click();
      }
      await button(page, 'Close story').waitFor(); await fits(page, 'the story finish page', device);
      await page.close();
    }
    console.log(`Walked on ${device}: three practice activities with misses, the word lesson and a story, with no page longer than its window.`);
  }
  await browser.close();
  console.log('Fits whole passed.');
})().catch(error => { console.error(error); process.exit(1); });
