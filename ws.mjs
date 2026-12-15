import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const out=[];
for (const scheme of ['light','dark']) {
  const ctx = await b.newContext({ viewport:{width:1280,height:900}, colorScheme:scheme, deviceScaleFactor:1, acceptDownloads:true });
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message.slice(0,140)));
  await p.goto('http://localhost:5199/rotate-pdf/', { waitUntil:'networkidle' });
  await p.getByRole('button', { name: 'Load example' }).click();
  await p.waitForTimeout(2500);
  const before = await p.evaluate(() => ({
    thumbs: document.querySelectorAll('button[aria-label^="Page "]').length,
    canvases: [...document.querySelectorAll('canvas')].map(c=>`${c.width}x${c.height}`),
    status: document.querySelector('div.border-t.px-3')?.textContent?.trim(),
  }));
  await p.locator('button[aria-label^="Page 2"]').first().click();
  await p.waitForTimeout(300);
  const sel = await p.evaluate(() => document.querySelector('div.border-t.px-3')?.textContent?.trim());
  await p.getByTitle('Turn right').click();
  await p.waitForTimeout(2000);
  const afterTurn = await p.evaluate(() => {
    const thumbs=[...document.querySelectorAll('button[aria-label^="Page "]')];
    const c=thumbs[1].querySelector('canvas');
    return {w:c.width,h:c.height, status:document.querySelector('div.border-t.px-3')?.textContent?.trim()};
  });
  await p.getByTitle('Move the page earlier').click();
  await p.waitForTimeout(1500);
  const afterMove = await p.evaluate(() => {
    const thumbs=[...document.querySelectorAll('button[aria-label^="Page "]')];
    const c0=thumbs[0].querySelector('canvas'), c1=thumbs[1].querySelector('canvas');
    return {first:`${c0.width}x${c0.height}`, second:`${c1.width}x${c1.height}`};
  });
  await p.getByTitle('Undo').click();
  await p.waitForTimeout(1000);
  const [dl] = await Promise.all([ p.waitForEvent('download', { timeout: 20000 }).catch(()=>null), p.getByRole('button',{name:'Download PDF'}).click() ]);
  let file=null, header=null, size=null;
  if (dl) { file = dl.suggestedFilename(); const path = await dl.path(); const buf = fs.readFileSync(path); header = buf.slice(0,5).toString(); size = buf.length; }
  await p.screenshot({ path:`/downloads/ws-${scheme}.png` });
  out.push({scheme, before, sel, afterTurn, afterMove, file, header, size, errs});
  await ctx.close();
}
console.log(JSON.stringify(out,null,1));
await b.close();
