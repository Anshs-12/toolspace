import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { trackErrors } from './helpers';

test('OCR reads the words off a scanned page and saves them as text', async ({ page }) => {
  test.setTimeout(70_000);
  const errors = trackErrors(page);
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));

  await page.goto('/ocr-pdf/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('ocr-source')).toContainText('scanned-invoice.pdf');
  await expect(page.getByTestId('ocr-source')).toContainText('1 page');

  await page.getByRole('button', { name: 'Read the text' }).click();
  await expect(page.getByText(/1 page read, .* characters/)).toBeVisible({ timeout: 45_000 });

  const text = await page.locator('textarea[aria-label="The text"]').inputValue();
  expect(text).toContain('INVOICE');
  expect(text).toContain('128.50');
  expect(text.toLowerCase()).toContain('paid');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Download scanned-invoice\.txt/ }).click()]);
  expect(download.suggestedFilename()).toBe('scanned-invoice.txt');
  expect(readFileSync((await download.path())!, 'utf8')).toContain('INVOICE');

  const engine = asked.filter((url) => /tesseract|traineddata|\.wasm/.test(url));
  expect(engine.length).toBeGreaterThan(0);
  expect(engine.every((url) => url.startsWith('http://localhost:4318/'))).toBe(true);

  expect(errors).toEqual([]);
});

test('no other PDF page pulls the OCR engine', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await page.goto('/pdf-to-text/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('workspace-pages')).toHaveText('3 pages');
  await page.getByRole('button', { name: 'Download the text' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  expect(asked.filter((url) => /tesseract|traineddata|ocr\//.test(url))).toEqual([]);
});
