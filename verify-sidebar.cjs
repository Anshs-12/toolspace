const { chromium } = require('playwright');

const BASE = process.env.BASE || 'http://localhost:5199';

(async () => {
  const browser = await chromium.launch();
  const cases = [
    ['/', 1440, 900, 'light', 'closed'],
    ['/', 1440, 900, 'dark', 'closed'],
    ['/', 1440, 900, 'light', 'open'],
    ['/pdf-tools/', 1440, 900, 'light', 'closed'],
    ['/pdf-tools/', 1440, 900, 'dark', 'closed'],
    ['/pdf-tools/', 1440, 900, 'light', 'open'],
    ['/changelog/', 1440, 900, 'light', 'closed'],
    ['/changelog/', 1440, 900, 'dark', 'closed'],
    ['/changelog/', 1440, 900, 'light', 'open'],
    ['/about/', 1440, 1200, 'light', 'closed'],
    ['/about/', 1440, 1200, 'dark', 'closed'],
    ['/', 1280, 900, 'light', 'closed'],
    ['/pdf-tools/', 1024, 900, 'light', 'closed'],
    ['/', 430, 900, 'light', 'closed'],
    ['/pdf-tools/', 430, 900, 'dark', 'closed'],
  ];
  const rows = [];
  for (const [path, width, height, theme, state] of cases) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    await ctx.addInitScript(([t, s]) => {
      localStorage.setItem('toolspace-theme', t);
      localStorage.setItem('toolspace-sidebar-open', s);
    }, [theme, state]);
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const top = await page.evaluate(() => {
      const vis = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none';
      const aside = Array.from(document.querySelectorAll('#tool-sidebar')).filter(vis)[0] || null;
      const b = aside && aside.getBoundingClientRect();
      return { railRight: b ? Math.round(b.right) : null, railTop: b ? Math.round(b.top) : null };
    });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const vis = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none';
      const aside = Array.from(document.querySelectorAll('#tool-sidebar')).filter(vis)[0] || null;
      const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) }; };
      const main = document.querySelector('.tool-shell > main');
      const h1 = document.querySelector('h1');
      const hero = document.querySelector('.tool-shell > main > section');
      const card = document.querySelector('.tool-shell > main a[href^="/"]');
      const footer = document.querySelector('.tool-shell > main footer') || document.querySelector('footer');
      const vh = window.innerHeight;
      return {
        vh, docH: document.documentElement.scrollHeight, scrollY: Math.round(window.scrollY),
        aside: box(aside), main: box(main), mainPad: main ? getComputedStyle(main).paddingLeft : null,
        h1: box(h1), hero: box(hero), card: box(card), footer: box(footer),
        shellMinH: (() => { const s = document.querySelector('.tool-shell'); return s ? getComputedStyle(s).minHeight : null; })(),
      };
    });
    rows.push({
      case: `${path} ${width}x${height} ${theme} ${state}`,
      railRight: top.railRight,
      contentLeft: m.h1 && m.h1.l,
      gutter: m.h1 && top.railRight != null ? m.h1.l - top.railRight : null,
      heroGutter: m.hero && top.railRight != null ? m.hero.l - top.railRight : null,
      cardGutter: m.card && top.railRight != null ? m.card.l - top.railRight : null,
      footerLeft: m.footer && m.footer.l,
      footerGutter: m.footer && top.railRight != null ? m.footer.l - top.railRight : null,
      railBottom: m.aside && m.aside.b,
      vh: m.vh,
      railBottomVsViewport: m.aside ? m.aside.b - m.vh : null,
      mainPad: m.mainPad,
      shellMinH: m.shellMinH,
    });
    await ctx.close();
  }
  for (const r of rows) console.log(JSON.stringify(r));
  await browser.close();
})();
