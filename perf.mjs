import { chromium } from 'playwright';
const b = await chromium.launch();
const pages = [
  ['home','https://toolspace.tech/'],
  ['json','https://toolspace.tech/json-formatter/'],
  ['merge-pdf','https://toolspace.tech/merge-pdf/'],
  ['image-compressor','https://toolspace.tech/image-compressor/'],
];
const rows=[];
for (const [name,url] of pages) {
  for (const run of [1,2]) {
    const ctx = await b.newContext({ viewport:{width:1440,height:900} });
    const p = await ctx.newPage();
    const bytes={total:0,js:0,css:0,font:0,img:0,html:0,other:0}; let reqs=0;
    p.on('response', async (r) => {
      reqs++;
      try {
        const h = r.headers();
        const len = Number(h['content-length']||0) || (await r.body().catch(()=>Buffer.alloc(0))).length;
        bytes.total+=len;
        const t=r.request().resourceType();
        bytes[t==='script'?'js':t==='stylesheet'?'css':t==='font'?'font':t==='image'?'img':t==='document'?'html':'other']+=len;
      } catch {}
    });
    await p.goto(url, { waitUntil:'load' });
    const t = await p.evaluate(() => new Promise((res) => {
      const nav = performance.getEntriesByType('navigation')[0];
      const paints = Object.fromEntries(performance.getEntriesByType('paint').map(e=>[e.name, Math.round(e.startTime)]));
      const lcp = performance.getEntriesByType('largest-contentful-paint').slice(-1)[0];
      // long tasks
      let longTask=0;
      try { new PerformanceObserver(l=>{for(const e of l.getEntries()) longTask+=e.duration}).observe({type:'longtask',buffered:true}); } catch {}
      setTimeout(() => res({
        ttfb: Math.round(nav.responseStart),
        html: Math.round(nav.responseEnd),
        fcp: paints['first-contentful-paint'] ?? null,
        lcp: lcp? Math.round(lcp.startTime):null,
        dcl: Math.round(nav.domContentLoadedEventEnd),
        load: Math.round(nav.loadEventEnd),
        longTask: Math.round(longTask),
        res: performance.getEntriesByType('resource').length,
        transfer: Math.round(performance.getEntriesByType('resource').reduce((a,e)=>a+e.transferSize,0)/1024),
        decoded: Math.round(performance.getEntriesByType('resource').reduce((a,e)=>a+(e.decodedBodySize||0),0)/1024),
      }), 2500);
    }));
    rows.push({name, run, reqs, kb:{total:Math.round(bytes.total/1024), js:Math.round(bytes.js/1024), css:Math.round(bytes.css/1024), font:Math.round(bytes.font/1024), html:Math.round(bytes.html/1024), img:Math.round(bytes.img/1024)}, ...t});
    await ctx.close();
  }
}
console.log(JSON.stringify(rows,null,1));
await b.close();
