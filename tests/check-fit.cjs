// Optional check against a running web export: nothing in the top bar is cut off or runs past the edge on a phone.
// Needs Playwright.  node tests/check-fit.cjs http://127.0.0.1:8081/
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8081/';
const button = (page, name) => page.getByRole('button', { name, exact: true });

(async () => {
  const browser = await chromium.launch();
  for (const [width, height] of [[320, 568], [360, 640], [375, 667], [390, 844], [430, 932]]) {
    const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
    page.setDefaultTimeout(8000);
    await page.goto(url);
    await button(page, 'Start Reading').click();
    for (const tab of ['Home', 'Library', 'Practice', 'Progress']) {
      if (tab !== 'Home') await button(page, tab).last().click();
      await page.waitForTimeout(300);
      const found = await page.evaluate(edge => {
        const sideways = node => { for (let parent = node.parentElement; parent; parent = parent.parentElement) { const flow = getComputedStyle(parent).overflowX; if (flow === 'auto' || flow === 'scroll') return true; } return false; };
        const shown = node => { const box = node.getBoundingClientRect(); return box.width > 0 && box.height > 0; };
        // One-line text that is wider than its box is drawn with its end cut off.
        const cut = [...document.querySelectorAll('[dir=auto]')].filter(node => shown(node) && node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).overflow !== 'visible' && !node.closest('[aria-hidden=true]')).map(node => node.textContent);
        // Anything past the edge that is not inside a shelf that scrolls sideways.
        const past = [...document.querySelectorAll('body *')].filter(node => { const box = node.getBoundingClientRect(); return shown(node) && (box.right > edge + 1 || box.left < -1) && !sideways(node); }).length;
        return { cut, past };
      }, width);
      assert.deepEqual(found.cut, [], `${tab} at ${width} by ${height}: no text is cut off.`);
      assert.equal(found.past, 0, `${tab} at ${width} by ${height}: nothing runs past the edge.`);
    }
    await page.close();
  }
  console.log('Fit passed: on Home, Library, Practice and Progress at five phone sizes, no text is cut off and nothing runs past the edge.');
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
