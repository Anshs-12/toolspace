import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
const cells = () => page.evaluate(() => [...document.querySelectorAll('.board .cell')].map((c) => (c.getAttribute('aria-label') ?? '').replace(/^Square \d+: /, '').replace('empty', '.')));
const status = () => page.evaluate(() => document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');

// A decent player: win, block, centre, corner, side.
const choose = (board, me, them) => {
  const empty = board.flatMap((c, i) => (c === '.' ? [i] : []));
  const wins = (m, i) => { const b = board.slice(); b[i] = m; const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]; return L.some(([a,c,d]) => b[a] === m && b[c] === m && b[d] === m); };
  return empty.find((i) => wins(me, i)) ?? empty.find((i) => wins(them, i)) ?? [4,0,2,6,8,1,3,5,7].find((i) => empty.includes(i));
};

await page.getByRole('button', { name: /Find a match/i }).click();
await page.waitForFunction(() => /Your turn|Their turn/.test(document.querySelector('.game-status')?.textContent ?? ''), null, { timeout: 20000 });

const results = [];
for (let round = 0; round < 6; round++) {
  for (let turn = 0; turn < 9; turn++) {
    const text = await status();
    if (/You won|You lost|Draw/.test(text)) break;
    if (!/Your turn/.test(text)) {
      await page.waitForFunction(() => /Your turn|You won|You lost|Draw/.test(document.querySelector('.game-status')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {});
      continue;
    }
    await page.waitForFunction(() => [...document.querySelectorAll('.board .cell')].some((c) => !c.disabled && (c.getAttribute('aria-label') ?? '').endsWith('empty')), null, { timeout: 8000 }).catch(() => {});
    const board = await cells();
    const me = /You’re X/.test(text) ? 'X' : 'O';
    const index = choose(board, me, me === 'X' ? 'O' : 'X');
    if (index === undefined) break;
    await page.locator('.board .cell').nth(index).click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(400);
  }
  results.push(await status());
  const again = page.getByRole('button', { name: /Play again/i });
  if (!(await again.isVisible())) break;
  await again.click();
  await page.waitForTimeout(900);
}
await page.screenshot({ path: '/downloads/game-partner-rounds.png' });
console.log(JSON.stringify({ rounds: results }, null, 2));
await browser.close();
