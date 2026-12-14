import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
const state = () => page.evaluate(() => {
  const status = document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const board = [...document.querySelectorAll('.board .cell')].map((c) => (c.getAttribute('aria-label') ?? '').replace(/^Square \d+: /, '').replace('empty', '.'));
  return { status, board };
});
const pick = (board, me) => {
  const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const empty = board.flatMap((c, i) => (c === '.' ? [i] : []));
  const wins = (m, i) => { const b = board.slice(); b[i] = m; return L.some(([a,c,d]) => b[a] === m && b[c] === m && b[d] === m); };
  const foe = me === 'X' ? 'O' : 'X';
  return empty.find((i) => wins(me, i)) ?? empty.find((i) => wins(foe, i)) ?? [4,0,2,6,8,1,3,5,7].find((i) => empty.includes(i));
};
await page.getByRole('button', { name: /Find a match/i }).click();
await page.waitForTimeout(6000);
const rounds = [];
for (let r = 0; r < 5; r++) {
  for (let move = 0; move < 12; move++) {
    const s = await state();
    if (/You won|You lost|Draw/.test(s.status)) break;
    if (!/Your turn/.test(s.status)) { await page.waitForTimeout(250); continue; }
    const me = /You’re X/.test(s.status) ? 'X' : 'O';
    const i = pick(s.board, me);
    if (i === undefined) break;
    await page.evaluate((cell) => document.querySelectorAll('.board .cell')[cell].click(), i);
    await page.waitForTimeout(350);
  }
  rounds.push((await state()).status);
  await page.screenshot({ path: '/downloads/game-partner-rounds.png' });
  const again = page.getByRole('button', { name: /Play again/i });
  if (!(await again.isVisible().catch(() => false))) break;
  await again.click().catch(() => {});
  await page.waitForTimeout(1200);
}
console.log(JSON.stringify({ rounds }, null, 2));
await browser.close();
