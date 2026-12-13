import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 300)));
page.on('console', (m) => console.log('CONSOLE', m.type(), m.text().slice(0, 200)));
page.on('websocket', (ws) => {
  if (!ws.url().endsWith('/socket')) return;
  ws.on('framereceived', (f) => console.log('RECV', String(f.payload).slice(0, 130)));
});
await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /Find a match/i }).click();
await page.waitForTimeout(1200);
const index = await page.evaluate(() => [...document.querySelectorAll('.board .cell')].findIndex((c) => !c.disabled && !c.textContent.trim()));
await page.locator('.board .cell').nth(index).click();
await page.waitForTimeout(1200);
console.log('AFTER1', await page.evaluate(() => [...document.querySelectorAll('.board .cell')].map((c) => (c.getAttribute('aria-label') ?? '').replace(/^Square \d+: /, '').replace('empty', '.')).join('')));
await page.waitForTimeout(1500);
console.log('AFTER2', await page.evaluate(() => [...document.querySelectorAll('.board .cell')].map((c) => (c.getAttribute('aria-label') ?? '').replace(/^Square \d+: /, '').replace('empty', '.')).join('')));
await browser.close();
