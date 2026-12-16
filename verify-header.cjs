const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:5199';

(async () => {
  const browser = await chromium.launch();
  const cases = [
    ['/changelog/', 'light', 1440],
    ['/changelog/', 'dark', 1440],
    ['/diff-checker/', 'light', 1440],
    ['/diff-checker/', 'dark', 1440],
    ['/changelog/', 'light', 430],
  ];
  for (const [path, theme, width] of cases) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
    await ctx.addInitScript((t) => {
      localStorage.setItem('toolspace-theme', t);
      localStorage.setItem('toolspace-sidebar-open', 'closed');
    }, theme);
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const topBorder = await page.evaluate(() => getComputedStyle(document.querySelector('header')).borderBottomColor);
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(400);
    const info = await page.evaluate(() => {
      const h = document.querySelector('header');
      const cs = getComputedStyle(h);
      const tb = document.querySelector('.toolbar');
      return {
        headerBg: cs.backgroundColor,
        headerFilter: cs.backdropFilter,
        headerBorder: cs.borderBottomColor,
        scrolledAttr: h.hasAttribute('data-scrolled'),
        toolbarBg: tb ? getComputedStyle(tb).backgroundColor : null,
        toolbarTop: tb ? Math.round(tb.getBoundingClientRect().top) : null,
      };
    });
    const name = `${path.replace(/\//g, '') || 'home'}-${theme}-${width}`;
    await page.screenshot({ path: `/downloads/header-${name}.png` });
    console.log(JSON.stringify({ case: name, topBorder, ...info }));
    await ctx.close();
  }
  await browser.close();
})();
