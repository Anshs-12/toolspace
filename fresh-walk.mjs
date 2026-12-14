import { chromium } from 'playwright';
const browser = await chromium.launch();

const open = async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
  return { context, page };
};

const read = (page) => page.evaluate(() => ({
  status: document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  badge: document.body.innerText.match(/(\d+)\s*active player/i)?.[1] ?? null,
  partner: /Practice partner/i.test(document.body.innerText),
  buttons: [...document.querySelectorAll('.actions button')].map((b) => b.textContent.trim()),
  cellsEnabled: [...document.querySelectorAll('.board .cell')].some((c) => !c.disabled),
}));

// A: one fresh visitor, alone
const a = await open();
await a.page.getByRole('button', { name: /Find a match/i }).click();
await a.page.waitForTimeout(1500);
const alone = await read(a.page);
await a.page.screenshot({ path: '/downloads/fresh-visitor.png' });

// B: two fresh visitors at the same moment
const b = await open();
await a.page.getByRole('button', { name: /Next opponent/i }).click().catch(() => {});
await b.page.getByRole('button', { name: /Find a match/i }).click();
await a.page.waitForTimeout(1500);
const first = await read(a.page);
const second = await read(b.page);

console.log(JSON.stringify({ alone, twoVisitors: { first, second } }, null, 2));
await browser.close();
