import { firefox } from 'playwright';
import fs from 'node:fs';

const clip = '/downloads/clip-test.webm';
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

const saveAndRead = async (buttonName) => {
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.getByRole('button', { name: buttonName }).first().click(),
  ]);
  const p = await download.path();
  const buf = fs.readFileSync(p);
  return { file: download.suggestedFilename(), bytes: buf.length, head: buf.subarray(0, 8).toString('hex') };
};

// 1. frames
await load('/video-to-frames/');
await page.getByRole('button', { name: /Extract frames/i }).click();
await page.waitForSelector('figure img', { timeout: 60000 });
const frames = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll('figure img')];
  return { count: imgs.length, firstSize: `${imgs[0].naturalWidth}x${imgs[0].naturalHeight}`, caption: document.querySelector('figcaption')?.innerText.replace(/\s+/g, ' ') ?? null };
});
frames.saved = await saveAndRead(/Save PNG/);
console.log('FRAMES', JSON.stringify(frames));

// 2. gif
await load('/video-to-gif/');
await page.getByLabel('Width in pixels').fill('320');
await page.getByRole('button', { name: /Make the GIF/i }).click();
await page.waitForSelector('img[alt="The GIF just made"]', { timeout: 90000 });
const gif = await page.evaluate(() => ({ status: document.body.innerText.match(/\d+ frames[^\n]*/)?.[0] ?? null }));
gif.saved = await saveAndRead(/Save the GIF/);
console.log('GIF', JSON.stringify(gif));

// 3. trim
await load('/trim-video/');
await page.getByLabel('Start in seconds').fill('0.5');
await page.getByLabel('End in seconds').fill('1.5');
await page.getByRole('button', { name: /Trim the clip/i }).click();
await page.waitForSelector('button:has-text("Save the clip")', { timeout: 90000 });
const trim = await page.evaluate(() => ({ status: document.body.innerText.match(/[\d.]+ s recorded[^\n]*/)?.[0] ?? null }));
trim.saved = await saveAndRead(/Save the clip/);
console.log('TRIM', JSON.stringify(trim));

// 4. compress
await load('/compress-video/');
await page.getByLabel('Compression target').selectOption('light');
await page.getByRole('button', { name: /Compress the clip/i }).click();
await page.waitForSelector('button:has-text("Save the clip")', { timeout: 90000 });
const compress = await page.evaluate(() => ({ status: document.body.innerText.match(/[\d.]+ MB from[^\n]*/)?.[0] ?? null }));
compress.saved = await saveAndRead(/Save the clip/);
console.log('COMPRESS', JSON.stringify(compress));

await page.goto('https://toolspace.tech/video-to-gif/', { waitUntil: 'domcontentloaded' });
await page.screenshot({ path: '/downloads/video-section.png' });
await browser.close();
