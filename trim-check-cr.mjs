import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
page.on('console', (m) => console.log('console:', m.type(), m.text().slice(0, 200)));
await page.goto('https://toolspace.tech/trim-video/', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('input[type=file]', { state: 'attached' });
await page.setInputFiles('input[type=file]', '/downloads/clip-test.webm');
await page.waitForFunction(() => {
  const v = document.querySelector('video');
  return v && v.readyState >= 2;
}, null, { timeout: 20000 });
const caps = await page.evaluate(() => {
  const v = document.querySelector('video');
  return {
    captureStream: typeof v.captureStream,
    mediaRecorder: typeof MediaRecorder,
    vp9: typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus'),
    vp8: typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus'),
    plain: typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm'),
  };
});
console.log('CAPS', JSON.stringify(caps));
await page.getByLabel('Start in seconds').fill('0.5');
await page.getByLabel('End in seconds').fill('1.5');
await page.getByRole('button', { name: /Trim the clip/i }).click();
await page.waitForTimeout(9000);
console.log('STATE', await page.evaluate(() => {
  const t = document.body.innerText;
  return {
    recorded: t.match(/[\d.]+ s recorded[^\n]*/)?.[0] ?? null,
    status: t.match(/Playing the part[^\n]*|This browser cannot record[^\n]*|The browser recorded nothing[^\n]*/)?.[0] ?? null,
    error: [...document.querySelectorAll('[class*="destructive"], .text-destructive')].map((e) => e.textContent).join(' | ').slice(0, 200),
    buttons: [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).filter((x) => x && x.length < 40),
  };
}));
await browser.close();
