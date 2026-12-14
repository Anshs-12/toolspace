import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
await page.getByRole('button', { name: /Find a match/i }).click();
await page.waitForFunction(() => [...document.querySelectorAll('.board .cell')].some((c) => !c.disabled), null, { timeout: 20000 });
const note = await page.evaluate(() => {
  const el = document.querySelector('.game-note');
  const rect = el?.getBoundingClientRect();
  return { text: el?.textContent?.trim(), width: Math.round(rect?.width ?? 0), height: Math.round(rect?.height ?? 0), overflows: document.documentElement.scrollWidth > window.innerWidth };
});
await page.screenshot({ path: '/downloads/game-phone-note.png' });
console.log(JSON.stringify(note, null, 2));
await browser.close();
