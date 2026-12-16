const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:5199';
const PAGES = [['/', 'home'], ['/pdf-tools/', 'pdftools'], ['/changelog/', 'changelog']];
const WIDTHS = [[1440, '1440'], [430, '430']];
const THEMES = ['light', 'dark'];

(async () => {
  const browser = await chromium.launch();
  const made = [];
  for (const [path, slug] of PAGES) {
    for (const [width, wslug] of WIDTHS) {
      for (const theme of THEMES) {
        const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
        await ctx.addInitScript((t) => {
          localStorage.setItem('toolspace-theme', t);
          localStorage.setItem('toolspace-sidebar-open', 'closed');
        }, theme);
        const page = await ctx.newPage();
        await page.goto(BASE + path, { waitUntil: 'networkidle' });
        await page.waitForTimeout(400);
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForTimeout(350);
        const file = `/downloads/sidebar-${slug}-${wslug}-${theme}.png`;
        await page.screenshot({ path: file });
        made.push(file);
        await ctx.close();
      }
    }
  }
  console.log(made.join('\n'));
  await browser.close();
})();
