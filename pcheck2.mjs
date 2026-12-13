import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text().slice(0, 160)); });
await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /Find a match/i }).click();
await page.waitForTimeout(2500);
const state = await page.evaluate(() => ({
  status: document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim(),
  note: document.querySelector('.game-note')?.textContent?.trim(),
  partner: /Practice partner/i.test(document.body.innerText),
  cells: [...document.querySelectorAll('.board .cell')].map((c) => ({ t: c.textContent.trim(), d: c.disabled })),
  buttons: [...document.querySelectorAll('.actions button')].map((b) => `${b.textContent.trim()}${b.disabled ? ' (disabled)' : ''}`),
  badge: document.body.innerText.match(/\d+\s*(active player|player)/i)?.[0] ?? null,
}));
console.log(JSON.stringify(state, null, 2));
await page.screenshot({ path: '/downloads/game-vs-partner.png' });
await browser.close();
