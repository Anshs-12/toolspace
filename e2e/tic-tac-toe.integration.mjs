// Run against the real Worker (local Wrangler or production), not Vite preview.
// TOOLSPACE_GAME_URL=http://127.0.0.1:8793/tic-tac-toe/ node e2e/tic-tac-toe.integration.mjs
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const url = process.env.TOOLSPACE_GAME_URL ?? 'http://127.0.0.1:8793/tic-tac-toe/';
const browser = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
const page = async (viewport = { width: 1280, height: 900 }) => (await browser.newContext({ viewport, colorScheme: 'light', serviceWorkers: 'block' })).newPage();
const next = p => p.getByRole('button', { name: 'Next', exact: true });
const action = (p, name) => p.getByRole('button', { name, exact: true });
const again = p => p.getByRole('button', { name: 'Play again', exact: true });
const cell = (p, i, mark = 'empty') => p.getByRole('button', { name: `Square ${i}: ${mark}`, exact: true });
const status = (p, text) => p.getByText(text, { exact: true }).waitFor({ timeout: 7000 });
const count = (p, label) => p.locator('.active-badge').getByText(label, { exact: true }).waitFor({ timeout: 7000 });
const find = p => p.getByRole('button', { name: 'Find a match' }).click();
try {
  const a = await page(), b = await page({ width: 390, height: 844 });
  const problems = [];
  const origins = new Set();
  for (const p of [a, b]) {
    p.on('pageerror', error => problems.push(error.message));
    p.on('console', line => { if (line.type() === 'error') problems.push(line.text()); });
    p.on('request', req => origins.add(new URL(req.url()).origin));
  }
  await Promise.all([a.goto(url), b.goto(url)]);
  await Promise.all([count(a, '0 active players'), count(b, '0 active players')]);
  if (process.env.SAVE_GAME_SCREENSHOTS) await a.screenshot({ path: '/downloads/tic-tac-toe-start.png' });
  assert.equal(await a.locator('.actions button').count(), 2);
  assert.equal(await a.locator('.board button').count(), 9);
  assert.ok(await again(a).isDisabled());
  await find(a);
  await status(a, 'Looking for an opponent…');
  await Promise.all([count(a, '1 active player'), count(b, '1 active player')]);
  if (process.env.SAVE_GAME_SCREENSHOTS) await a.screenshot({ path: '/downloads/tic-tac-toe-stop.png' });
  await action(a, 'Stop').click();
  await status(a, 'Search stopped.');
  await Promise.all([count(a, '0 active players'), count(b, '0 active players')]);
  await find(b);
  await status(b, 'Looking for an opponent…'); // the stopped socket cannot be matched
  await find(a);
  await Promise.all([status(a, 'Connected'), status(b, 'Connected')]);
  await Promise.all([count(a, '2 active players'), count(b, '2 active players')]);
  if (process.env.REQUIRE_FLAG === '1') {
    for (const p of [a, b]) await p.waitForFunction(() => {
      const flag = document.querySelector('.flag');
      return flag instanceof HTMLImageElement && flag.complete && flag.naturalWidth > 0;
    });
  }
  const aStarts = (await a.locator('.own-mark').textContent()).includes('X');
  const [x, o] = aStarts ? [a, b] : [b, a];
  assert.ok(await cell(o, 1).isDisabled());
  assert.ok(await action(x, 'Leave').isEnabled());
  assert.equal(await again(x).count(), 0);
  await cell(x, 1).click();
  await cell(o, 1, 'X').waitFor();
  await cell(o, 4).click();
  await cell(x, 4, 'O').waitFor();
  if (process.env.SAVE_GAME_SCREENSHOTS) await b.screenshot({ path: '/downloads/tic-tac-toe-playing.png' });
  await cell(x, 2).click();
  await cell(o, 5).click();
  assert.ok(await cell(x, 1, 'X').isDisabled());
  await cell(x, 3).click();
  await Promise.all([status(x, 'You won.'), status(o, 'You lost.')]);
  assert.equal(await x.locator('.winning').count(), 3);
  await again(x).click();
  await status(o, 'Opponent wants a rematch.');
  await status(x, 'You won.');
  await again(o).click();
  await status(o, 'Your turn.');
  assert.equal(await o.locator('button[aria-label$=": empty"]').count(), 9);
  const c = await page();
  await c.goto(url);
  await find(c);
  await status(c, 'Looking for an opponent…');
  await count(c, '3 active players');
  await next(a).click();
  await status(b, 'Opponent left.');
  await status(c, 'Connected');
  await a.close();
  await status(c, 'Opponent left.');
  await next(c).click();
  await status(c, 'Looking for an opponent…');
  await next(b).click();
  await Promise.all([status(b, 'Connected'), status(c, 'Connected')]);
  await action(b, 'Leave').click();
  await status(b, 'You left the match.');
  await status(c, 'Opponent left.');
  await Promise.all([count(b, '0 active players'), count(c, '0 active players')]);
  assert.deepEqual(problems, []);
  assert.deepEqual([...origins], [new URL(url).origin]);
  console.log('PASS: two separate browsers match, play a synchronized win, consent to rematch, stop searching, switch to a third player, explicitly leave, see disconnect, and see the active count change on all pages. Zero external page requests or errors.');
} finally {
  await browser.close();
}
