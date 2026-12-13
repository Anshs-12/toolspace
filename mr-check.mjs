import { firefox } from 'playwright';

const browser = await firefox.launch();
const page = await browser.newPage();
await page.goto('https://toolspace.tech/trim-video/', { waitUntil: 'domcontentloaded' });
const out = await page.evaluate(async () => {
  // A plain canvas stream, nothing to do with the page: does MediaRecorder work here at all?
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 120;
  const ctx = canvas.getContext('2d');
  let frames = 0;
  const timer = setInterval(() => {
    ctx.fillStyle = frames % 2 ? 'red' : 'blue';
    ctx.fillRect(0, 0, 160, 120);
    frames++;
  }, 100);
  const stream = canvas.captureStream(10);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
  const chunks = [];
  recorder.ondataavailable = (e) => chunks.push(e.data.size);
  const stopped = new Promise((resolve) => {
    recorder.onstop = () => resolve('stopped');
    setTimeout(() => resolve('timeout'), 4000);
  });
  recorder.start();
  await new Promise((r) => setTimeout(r, 1500));
  recorder.stop();
  const result = await stopped;
  clearInterval(timer);
  return { result, chunks, total: chunks.reduce((a, b) => a + b, 0) };
});
console.log('MEDIARECORDER', JSON.stringify(out));
await browser.close();
