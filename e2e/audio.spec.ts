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

test('audio waveform draws the whole recording as a PNG at the size asked for', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/audio-waveform/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('waveform-source')).toContainText('tone.wav');
  await expect(page.getByTestId('waveform-source')).toContainText('0:04.000');

  // the preview really has ink on it, not an empty canvas
  const inked = await page.evaluate(() => {
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (!canvas) return -1;
    const ctx = canvas.getContext('2d')!;
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) count++;
    return count;
  });
  expect(inked).toBeGreaterThan(1000);

  await page.getByLabel('Width', { exact: true }).fill('800');
  await page.getByLabel('Height', { exact: true }).fill('200');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PNG' }).click()]);
  expect(download.suggestedFilename()).toBe('tone-waveform.png');
  const png = readFileSync((await download.path())!);
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(png.readUInt32BE(16)).toBe(800);
  expect(png.readUInt32BE(20)).toBe(200);
  expect(png.length).toBeGreaterThan(1000);

  // the look can change without breaking the size
  await page.getByRole('radio', { name: 'Filled' }).click();
  await page.getByRole('radio', { name: 'Blue' }).click();
  await page.getByRole('radio', { name: 'White' }).click();
  await expect(page.getByText('A 800 × 200 PNG of the whole recording')).toBeVisible();
  const [second] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PNG' }).click()]);
  const filled = readFileSync((await second.path())!);
  expect(filled.readUInt32BE(16)).toBe(800);
  expect(filled.readUInt32BE(20)).toBe(200);

  const sent = outgoing.filter((r) => !r.includes('api.github.com') && !r.includes('/node_modules/'));
  expect(sent).toEqual([]);
  expect(errors).toEqual([]);
});

test('fade audio scales the first and last samples to silence', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/fade-audio/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('audio-source')).toContainText('tone.wav');
  await expect(page.getByText(/Fades the first 1\.00 s up from silence/)).toBeVisible();

  await page.getByLabel('Fade in seconds').fill('0.5');
  await page.getByLabel('Fade out seconds').fill('0.5');
  await expect(page.getByText(/Fades the first 0\.50 s/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save WAV' }).click()]);
  expect(download.suggestedFilename()).toBe('tone-faded.wav');
  const wav = readWav(readFileSync((await download.path())!));
  expect(wav.riff).toBe('RIFF');
  expect(wav.sampleRate).toBe(44100);
  expect(wav.samples).toHaveLength(3 * 44100);
  expect(wav.samples[0]).toBe(0);
  expect(wav.samples[wav.samples.length - 1]).toBe(0);
  // a second in, the fade is done, so a full cycle of the tone is at full level
  const middle = wav.samples.slice(44100, 44541);
  expect(Math.max(...middle.map(Math.abs))).toBeGreaterThan(8000);

  // the two fades cannot swallow the whole file
  await page.getByLabel('Fade in seconds').fill('2');
  await page.getByLabel('Fade out seconds').fill('2');
  await expect(page.getByText(/add up to 4\.00 s, which is the whole/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save WAV' })).toBeDisabled();

  expect(outgoing.filter((r) => !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('normalise audio lifts the peak to the level chosen', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/normalise-audio/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('audio-source')).toContainText('tone.wav');
  await expect(page.getByText(/The loudest sample is at -12\.0 dBFS/)).toBeVisible();
  await expect(page.getByText(/goes up by 11\.0 dB/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save WAV' }).click()]);
  expect(download.suggestedFilename()).toBe('tone-normalised.wav');
  const wav = readWav(readFileSync((await download.path())!));
  let loudest = 0;
  for (const sample of wav.samples) loudest = Math.max(loudest, Math.abs(sample));
  // -1 dBFS of full scale, within a 16-bit step
  expect(loudest / 32767).toBeGreaterThan(0.885);
  expect(loudest / 32767).toBeLessThan(0.9);

  // a quieter target lowers the file instead
  await page.getByLabel('Target dBFS').fill('-6');
  await expect(page.getByText(/goes up by 6\.0 dB/)).toBeVisible();

  expect(outgoing.filter((r) => !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('audio speed resamples the file to a new length', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/audio-speed/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('audio-source')).toContainText('tone.wav');
  await expect(page.getByText(/at 1\.5x comes out as 0:02\.000/)).toBeVisible();

  await page.locator('input[aria-label="Speed"]').fill('2');
  await expect(page.getByText(/at 2x comes out as 0:01\.500/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save WAV' }).click()]);
  expect(download.suggestedFilename()).toBe('tone-2x.wav');
  const wav = readWav(readFileSync((await download.path())!));
  expect(wav.samples).toHaveLength(Math.floor((3 * 44100) / 2));

  await page.locator('input[aria-label="Speed"]').fill('9');
  await expect(page.getByText(/Speed takes a number from 0\.25 to 4/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save WAV' })).toBeDisabled();

  expect(outgoing.filter((r) => !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('audio to WAV writes a readable 16-bit file of the same audio', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/audio-to-wav/', { waitUntil: 'networkidle' });
  const outgoing = trackOutgoing(page);

  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('audio-source')).toContainText('sample.mp3');
  await expect(page.getByTestId('audio-source')).toContainText('0:03.000');
  await expect(page.getByText(/16-bit WAV of about 0\.3 MB/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save WAV' }).click()]);
  expect(download.suggestedFilename()).toBe('sample.wav');
  const wav = readWav(readFileSync((await download.path())!));
  expect(wav.wave).toBe('WAVE');
  expect(wav.format).toBe(1);
  expect(wav.bits).toBe(16);
  expect(wav.channels).toBe(1);
  expect(wav.samples).toHaveLength(3 * 44100);

  expect(outgoing.filter((r) => !r.includes('/node_modules/'))).toEqual([]);
  expect(errors).toEqual([]);
});
