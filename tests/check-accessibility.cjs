// Optional accessibility scan of a running web export. It reports and does not fail. See docs/audit/ACCESSIBILITY-SCAN.md.
// Needs Playwright and axe-core:  npm install --no-save axe-core
const fs = require('node:fs');
const { chromium } = require('playwright');

const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const url = process.argv[2] || 'http://127.0.0.1:8081/';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });

async function scan(page, screen) {
  await page.waitForTimeout(900);
  await page.evaluate(axe);
  const found = await page.evaluate(run => window.axe.run(document, { runOnly: { type: 'tag', values: run } }).then(result => ({
    passes: result.passes.length,
    review: result.incomplete.map(rule => `${rule.id} x${rule.nodes.length}`),
    fails: result.violations.flatMap(rule => rule.nodes.map(node => {
      const element = document.querySelector(node.target[0]);
      return `${rule.impact} ${rule.id}: says "${element?.getAttribute('aria-label') ?? ''}", shows "${(element?.innerText ?? '').replace(/\s+/g, ' ').trim()}"`;
    })),
  })), tags);
  console.log(`\n${screen}: ${found.passes} rules passed, ${found.fails.length} failures`);
  for (const line of found.fails) console.log('  ' + line);
  if (found.review.length) console.log('  Check by hand: ' + found.review.join(', '));
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.setDefaultTimeout(8000);
  await page.goto(url);
  await scan(page, 'Welcome');
  await button(page, 'Start Reading').click();
  await scan(page, 'Library');
  for (const tab of ['Today', 'Practice', 'Progress']) { await button(page, tab).last().click(); await scan(page, tab); }
  await button(page, 'Library').last().click();
  await page.getByLabel('Search stories').fill('Water for the Little Plant');
  await button(page, /^Read Water for the Little Plant,/).click();
  await page.getByText(/^Page 1 of/).waitFor();
  await scan(page, 'Story page');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
