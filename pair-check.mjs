import { chromium } from 'playwright';
const browser = await chromium.launch();
const open = async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
  return page;
};
const read = (page) => page.evaluate(() => ({
  status: document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  partner: /Practice partner/i.test(document.body.innerText),
  connected: /Connected/.test(document.body.innerText),
  flag: !!document.querySelector('.connection img.flag'),
  badge: document.body.innerText.match(/(\d+)\s*active player/i)?.[1] ?? null,
  cells: [...document.querySelectorAll('.board .cell')].some((c) => !c.disabled),
}));
const a = await open();
await a.getByRole('button', { name: /Find a match/i }).click();
await a.waitForTimeout(700);
const whileWaiting = await read(a);
await a.waitForTimeout(5000);
const afterWait = await read(a);
const x = await open();
const y = await open();
await x.getByRole('button', { name: /Find a match/i }).click();
await y.waitForTimeout(300);
await y.getByRole('button', { name: /Find a match/i }).click();
await x.waitForTimeout(2000);
const humanX = await read(x);
const humanY = await read(y);
await x.screenshot({ path: '/downloads/game-pair-human.png' });
console.log(JSON.stringify({ whileWaiting, afterWait, twoPeople: { x: humanX, y: humanY } }, null, 2));
await browser.close();
