// Optional check against a running web export: do the ten controls fixed for WCAG 2.5.3 say the words printed on them?
// It reads a control's printed parts with spaces between them and leaves out parts hidden from assistive technology,
// then looks for those words, in order, inside the spoken name. Needs Playwright.
//   node tests/check-names.cjs http://127.0.0.1:8081/
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
// The ten controls, by their spoken names.
const ten = [/^For grown-ups\./, /, Grown-up\. /, /^(Stop|Hear what to do): /, /^ABCs\./, /^Counting\./, /^Sight words\. /, /^Vocabulary builder\./,
  /Build a word\. Read a story\./, /^Say sight words\./, /^Pause and take a break$/];

async function scan(page, screen, found) {
  await page.waitForTimeout(700);
  const rows = await page.evaluate(() => {
    const words = text => text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
    const printed = element => {
      const parts = [];
      const walk = node => {
        if (node.nodeType === 3) { if (node.nodeValue.trim()) parts.push(node.nodeValue); return; }
        if (node.nodeType !== 1 || node.getAttribute('aria-hidden') === 'true') return;
        const style = getComputedStyle(node);
        if (style.display !== 'none' && style.visibility !== 'hidden') node.childNodes.forEach(walk);
      };
      walk(element);
      return parts.join(' ');
    };
    return [...document.querySelectorAll('[aria-label]')]
      .filter(element => element.offsetParent !== null && /^(button|link|radio|tab|checkbox|switch)$/.test(element.getAttribute('role') || element.tagName.toLowerCase()))
      .map(element => {
        const name = words(element.getAttribute('aria-label')), seen = words(printed(element));
        return { says: element.getAttribute('aria-label'), prints: printed(element), ok: !seen.length || name.some((_, i) => seen.every((word, j) => word === name[i + j])) };
      });
  });
  const others = rows.filter(row => !row.ok && !ten.some(name => name.test(row.says)));
  console.log(`${screen}: ${rows.length} named controls, ${rows.filter(row => !row.ok).length} do not say their printed words`);
  for (const row of rows) for (const [n, name] of ten.entries()) if (name.test(row.says)) found[n] = (found[n] ?? true) && row.ok;
  return others.length;
}

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.setDefaultTimeout(8000);
  const found = [];
  let others = 0;
  await page.goto(url);
  others += await scan(page, 'Welcome', found);
  await button(page, 'Start Reading').click();
  others += await scan(page, 'Library', found);
  for (const tab of ['Today', 'Practice', 'Progress']) { await button(page, tab).last().click(); others += await scan(page, tab, found); }
  await button(page, 'Library').last().click();
  await page.getByLabel('Search stories').fill('Water for the Little Plant');
  await button(page, /^Read Water for the Little Plant,/).click();
  await page.getByText(/^Page 1 of/).waitFor();
  others += await scan(page, 'Story page', found);
  await browser.close();
  const missing = ten.filter((_, n) => found[n] === undefined), wrong = ten.filter((_, n) => found[n] === false);
  console.log(`\nThe ten controls: ${ten.length - missing.length - wrong.length} say their printed words, ${wrong.length} do not, ${missing.length} were not on screen.`);
  console.log(`Other controls on these screens that do not: ${others}.`);
  if (wrong.length || missing.length) { for (const name of [...wrong, ...missing]) console.log('  ' + name); process.exit(1); }
})().catch(error => { console.error(error); process.exit(1); });
