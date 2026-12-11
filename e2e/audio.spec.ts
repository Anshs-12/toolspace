import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { trackErrors, trackOutgoing } from './helpers';

/** Reads a WAV back: its header fields and every sample. */
function readWav(bytes: Buffer) {
  const text = (at: number, length: number) => bytes.subarray(at, at + length).toString('latin1');
  const samples: number[] = [];
  for (let at = 44; at + 1 < bytes.length; at += 2) samples.push(bytes.readInt16LE(at));
  return {
    riff: text(0, 4),
    wave: text(8, 4),
    format: bytes.readUInt16LE(20),
    channels: bytes.readUInt16LE(22),
    sampleRate: bytes.readUInt32LE(24),
    bits: bytes.readUInt16LE(34),
    dataSize: bytes.readUInt32LE(40),
    length: bytes.length,
    samples,
  };
}

test('trim audio keeps the part asked for and writes it as a WAV', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/trim-audio/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('audio-source')).toContainText('tone.wav');
  await expect(page.getByTestId('audio-source')).toContainText('0:03.000');
  await expect(page.getByTestId('audio-source')).toContainText('44.1 kHz');
  await expect(page.getByTestId('audio-source')).toContainText('mono');

  await page.getByLabel('Start').fill('0:00.500');
  await page.getByLabel('End').fill('0:01.500');
  await expect(page.getByText(/Keeps 0:00.500 to 0:01.500: 1\.000 s/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save WAV' }).click()]);
  expect(download.suggestedFilename()).toBe('tone-trimmed.wav');
  const wav = readWav(readFileSync((await download.path())!));
  expect(wav.riff).toBe('RIFF');
  expect(wav.wave).toBe('WAVE');
  expect(wav.format).toBe(1);
  expect(wav.channels).toBe(1);
  expect(wav.sampleRate).toBe(44100);
  expect(wav.bits).toBe(16);
  // one second at 44.1 kHz, 16-bit mono
  expect(wav.dataSize).toBe(44100 * 2);
  expect(wav.length).toBe(44 + wav.dataSize);
  // the tone itself is in the piece, not silence
  expect(Math.max(...wav.samples)).toBeGreaterThan(3000);
  expect(Math.min(...wav.samples)).toBeLessThan(-3000);

  // A file the browser cannot decode is refused rather than half-read
  await page.getByRole('button', { name: 'Choose another file' }).click();
  await page.setInputFiles('input[type=file]', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not audio at all') });
  await expect(page.getByText(/is not audio this browser can read/)).toBeVisible();

  // End before Start is refused, not saved
  await page.getByRole('button', { name: 'Load example' }).click();
  await page.getByLabel('Start').fill('0:02');
  await page.getByLabel('End').fill('0:01');
  await expect(page.getByText(/Those times leave nothing to save/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save WAV' })).toBeDisabled();

  // The audio never leaves the tab
  const sent = outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'));
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});
