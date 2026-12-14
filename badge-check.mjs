import { chromium } from 'playwright';
const browser = await chromium.launch();
const open = async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
  return page;
};
const badge = (page) => page.evaluate(() => document.querySelector('.active-badge')?.textContent?.replace(/\s+/g, ' ').trim() ?? null);
const state = (page) => page.evaluate(() => ({
  badge: document.querySelector('.active-badge')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  status: document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
}));

// 1. nobody in the game: page open, nobody clicked Find a match
const viewer = await open();
await viewer.waitForTimeout(1500);
const empty = await state(viewer);

// 2. one visitor playing the partner
await viewer.getByRole('button', { name: /Find a match/i }).click();
await viewer.waitForTimeout(6000);
const withPartner = await state(viewer);
await viewer.screenshot({ path: '/downloads/badge-partner.png' });

// 3. two people playing each other, with the first visitor gone
await viewer.context().close();
await new Promise((r) => setTimeout(r, 1500));
const a = await open();
const b = await open();
await a.waitForTimeout(800);
await a.getByRole('button', { name: /Find a match/i }).click();
await b.waitForTimeout(300);
await b.getByRole('button', { name: /Find a match/i }).click();
await a.waitForTimeout(2000);
const humanA = await state(a);
const humanB = await state(b);
await a.screenshot({ path: '/downloads/badge-two-people.png' });

console.log(JSON.stringify({ emptyRoom: empty, oneWithPartner: withPartner, twoPeople: { a: humanA, b: humanB } }, null, 2));
await browser.close();
