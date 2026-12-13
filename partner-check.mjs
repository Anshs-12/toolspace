import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto('https://toolspace.tech/tic-tac-toe/', { waitUntil: 'domcontentloaded' });

  const status = () => page.evaluate(() => document.querySelector('.game-status')?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
  const board = () => page.evaluate(() => [...document.querySelectorAll('.board .cell')].map((c) => (c.getAttribute('aria-label') ?? '').replace(/^Square \d+: /, '').replace('empty', '.')).join(''));
  const badge = () => page.evaluate(() => document.body.innerText.match(/(\d+)\s*\n?\s*active player/i)?.[1] ?? null);

  await page.getByRole('button', { name: /Find a match/i }).click();
  await page.waitForFunction(
    () => [...document.querySelectorAll('.board .cell')].some((c) => !c.disabled),
    null,
    { timeout: 20000 },
  );
  const paired = { status: await status(), board: await board(), badge: await badge() };

  const moves = [];
  for (let i = 0; i < 9; i++) {
    const before = await status();
    if (!/Your turn/.test(before)) break;
    const index = await page.evaluate(() => [...document.querySelectorAll('.board .cell')].findIndex((c) => !c.textContent.trim() && !c.disabled));
    if (index < 0) break;
    await page.locator('.board .cell').nth(index).click();
    // Wait for the partner's answer, or for the game to end.
    await page.waitForFunction(
      (previousBoard) => {
        const text = document.querySelector('.game-status')?.textContent ?? '';
        const now = [...document.querySelectorAll('.board .cell')].map((c) => (c.getAttribute('aria-label') ?? '').replace(/^Square \d+: /, '').replace('empty', '.')).join('');
        return /You won|You lost|Draw/.test(text) || now !== previousBoard;
      },
      await board(),
      { timeout: 10000 },
    );
    moves.push({ square: index + 1, status: await status(), board: await board() });
  }

  const finalStatus = await status();
  const result = {
    paired,
    moves,
    final: { status: finalStatus, board: await board(), finished: /You won|You lost|Draw/.test(finalStatus) },
  };
  await page.screenshot({ path: '/downloads/game-vs-partner.png' });

  // Rematch: the partner should accept and start a fresh round.
  const again = page.getByRole('button', { name: /Play again/i });
  if (await again.isVisible()) {
    await again.click();
    await page.waitForTimeout(1000);
    result.rematch = { status: await status(), board: await board() };
  }
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
