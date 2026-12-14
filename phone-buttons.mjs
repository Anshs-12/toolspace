import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });

const read = () => page.evaluate(() => {
  const buttons = [...document.querySelectorAll('.actions button')].map((b) => {
    const r = b.getBoundingClientRect();
    return { text: b.textContent.trim(), width: Math.round(r.width), height: Math.round(r.height), clipped: b.scrollWidth > b.clientWidth + 1, sameLine: Math.round(r.top) };
  });
  const note = document.querySelector('.game-note')?.textContent?.trim() ?? null;
  return { buttons, note, overflowX: document.documentElement.scrollWidth > window.innerWidth };
});

const before = await read();
await page.getByRole('button', { name: /Find a match/i }).click();
await page.waitForFunction(() => [...document.querySelectorAll('.board .cell')].some((c) => !c.disabled), null, { timeout: 20000 });
const live = await read();
await page.screenshot({ path: '/downloads/game-phone-buttons.png' });

// Next opponent swaps the opponent and keeps a round going
await page.getByRole('button', { name: /Next opponent/i }).click();
await page.waitForTimeout(1500);
const afterNext = await read();

// Leave match ends it and goes back to the start
await page.getByRole('button', { name: /Leave match/i }).click();
await page.waitForTimeout(800);
const afterLeave = await page.evaluate(() => ({
  status: document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  buttons: [...document.querySelectorAll('.actions button')].map((b) => b.textContent.trim()),
}));

console.log(JSON.stringify({ before, live, afterNext, afterLeave }, null, 2));
await browser.close();
