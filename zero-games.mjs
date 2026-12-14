import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2000);
const read = () => page.evaluate(() => ({
  badge: document.querySelector('.active-badge')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  games: document.querySelector('.games-played')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  status: document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
}));
const empty = await read();
await page.screenshot({ path: '/downloads/badge-zero.png' });
await page.getByRole('button', { name: /Find a match/i }).click();
await page.waitForTimeout(6000);
const playing = await read();
const pick = (board, me) => {
  const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const cells = board.flatMap((c, i) => (c === '.' ? [i] : []));
  const wins = (m, i) => { const b = board.slice(); b[i] = m; return L.some(([a,c,d]) => b[a] === m && b[c] === m && b[d] === m); };
  const foe = me === 'X' ? 'O' : 'X';
  return cells.find((i) => wins(me, i)) ?? cells.find((i) => wins(foe, i)) ?? [4,0,2,6,8,1,3,5,7].find((i) => cells.includes(i));
};
for (let move = 0; move < 12; move++) {
  const s = await page.evaluate(() => ({
    status: document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    board: [...document.querySelectorAll('.board .cell')].map((c) => (c.getAttribute('aria-label') ?? '').replace(/^Square \d+: /, '').replace('empty', '.')),
  }));
  if (/You won|You lost|Draw/.test(s.status)) break;
  if (!/Your turn/.test(s.status)) { await page.waitForTimeout(250); continue; }
  const me = /You’re X/.test(s.status) ? 'X' : 'O';
  const i = pick(s.board, me);
  if (i === undefined) break;
  await page.evaluate((cell) => document.querySelectorAll('.board .cell')[cell].click(), i);
  await page.waitForTimeout(400);
}
await page.waitForTimeout(1500);
const finished = await read();
await page.screenshot({ path: '/downloads/badge-games.png' });
console.log(JSON.stringify({ empty, playing, finished }, null, 2));
await browser.close();
