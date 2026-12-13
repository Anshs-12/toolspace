import { firefox } from 'playwright';
import fs from 'node:fs';

const clip = '/downloads/clip-test.webm';
const results = {};

const browser = await firefox.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });

const load = async (path) => {
  await page.goto(`https://toolspace.tech${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('input[type=file]', { state: 'attached' });
  await page.setInputFiles('input[type=file]', clip);
  await page.waitForFunction(() => {
    const v = document.querySelector('video');
    return v && v.readyState >= 2;
  }, null, { timeout: 20000 });
};

const grab = async (name, trigger, waitFor) => {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 90000 }),
    trigger(),
  ]);
  const p = await download.path();
  const size = fs.statSync(p).size;
  const head = fs.readFileSync(p).subarray(0, 8).toString('hex');
  results[name] = { file: download.suggestedFilename(), bytes: size, head, ...(await waitFor()) };
};

// frames
await load('/video-to-frames/');
await page.getByRole('button', { name: /Extract frames/i }).click();
await page.waitForSelector('figure img', { timeout: 60000 });
results.frames = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll('figure img')];
  return { count: imgs.length, firstSize: `${imgs[0].naturalWidth}x${imgs[0].naturalHeight}`, caption: document.querySelector('figcaption')?.innerText ?? null };
});

// gif
await load('/video-to-gif/');
await page.getByLabel('Width in pixels').fill('320');
await grab('gif', () => page.getByRole('button', { name: /Make the GIF/i }).click(), async () => {
  const text = await page.evaluate(() => document.body.innerText.match(/\d+ frames[^\n]*/)?.[0] ?? null);
  return { status: text };
});

// trim
await load('/trim-video/');
await page.getByLabel('Start in seconds').fill('0.5');
await page.getByLabel('End in seconds').fill('1.5');
await grab('trim', () => page.getByRole('button', { name: /Trim the clip/i }).click(), async () => {
  const text = await page.evaluate(() => document.body.innerText.match(/[\d.]+ s recorded[^\n]*/)?.[0] ?? null);
  return { status: text };
});

// compress
await load('/compress-video/');
await page.getByLabel('Compression target').selectOption('light');
await grab('compress', () => page.getByRole('button', { name: /Compress the clip/i }).click(), async () => {
  const text = await page.evaluate(() => document.body.innerText.match(/[\d.]+ MB from[^\n]*/)?.[0] ?? null);
  return { status: text };
});

await page.screenshot({ path: '/downloads/video-check.png' });
console.log(JSON.stringify(results, null, 2));
await browser.close();
