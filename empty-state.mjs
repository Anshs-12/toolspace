import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2500);
const read = () => page.evaluate(() => {
  const badge = document.querySelector('.active-badge');
  const title = document.querySelector('.game h1');
  const tagline = document.querySelector('.tagline');
  return {
    badgeInDom: !!badge,
    badgeText: badge?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    games: document.querySelector('.games-played')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    titleToTagline: Math.round((tagline?.getBoundingClientRect().top ?? 0) - (title?.getBoundingClientRect().bottom ?? 0)),
  };
});
const empty = await read();
await page.screenshot({ path: '/downloads/game-empty.png' });
await page.getByRole('button', { name: /Find a match/i }).click();
await page.waitForTimeout(6000);
const inGame = await read();
await page.screenshot({ path: '/downloads/game-inplay.png' });
console.log(JSON.stringify({ empty, inGame }, null, 2));
await browser.close();
