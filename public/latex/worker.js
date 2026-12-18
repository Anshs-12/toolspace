/*
 * LaTeX compiler worker: TeX Live 2026 (BusyTeX) compiled to WebAssembly.
 *
 * Everything happens in this tab. The engine is fetched from this site, the TeX
 * files are fetched from this site, and the document is never sent anywhere: the
 * only requests are for files of the TeX distribution itself.
 *
 * The engine asks for a file it does not have through TEXLIVE_REMOTE_ENDPOINT:
 *   GET /latex/tl/<kpathsea format id>/<file name>
 * The Cloudflare worker in front of the site answers with the file's bytes (trying
 * the format's own extensions when the request has none, since kpathsea asks for
 * `cmr10` where the file is `cmr10.tfm`), or 404 when the file is not in the tree.
 *
 * Files that must already be in the engine's memory before any of that can work:
 * texmf.cnf (kpathsea's configuration), pdflatex.fmt (the dumped LaTeX format) and
 * pdftex.map (font map). They are listed in CORE below.
 */

const TL = '/latex/tl';
const TEXMF = '/texlive/texmf-dist';
const PROJECT = '/home/web_user/project_dir';

/** What the engine needs before it can ask for anything else, when the bundle is unavailable. */
const CORE = [
  [`${TEXMF}/web2c/texmf.cnf`, '8/texmf.cnf'],
  [`${TEXMF}/texmf-var/web2c/pdftex/pdflatex.fmt`, '10/pdflatex.fmt'],
  [`${TEXMF}/texmf-var/fonts/map/pdftex/updmap/pdftex.map`, '11/pdftex.map'],
];

/**
 * kpathsea reads only the ls-R database (`!!` in texmf.cnf), so the database holds
 * exactly the files that are preloaded. Everything else is a miss, and a miss is
 * what makes the engine ask this site for the file.
 */
const LS_R = `% ls-R -- filename database for kpathsea; do not change this line.

./web2c:
texmf.cnf

./texmf-var/web2c/pdftex:
pdflatex.fmt

./texmf-var/fonts/map/pdftex/updmap:
pdftex.map
`;

let engine = null;
let starting = null;
let stdout = '';
let memHeader = null;

/** A gzipped file from this site, decompressed in memory. */
async function gunzip(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} failed (${res.status})`);
  if (!res.body) return new Uint8Array(await res.arrayBuffer());
  const plain = res.body.pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(plain).arrayBuffer());
}

/** The files in a tar archive: { name, data }. */
function untar(tar) {
  const out = [];
  const decoder = new TextDecoder();
  let offset = 0;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    const name = decoder.decode(header.subarray(0, 100)).replace(/\0.*$/, '');
    if (!name) break;
    const size = parseInt(decoder.decode(header.subarray(124, 136)).replace(/\0.*$/, '').trim() || '0', 8);
    const type = String.fromCharCode(header[156] || 48);
    if (type === '0' || type === '\0') out.push({ name, data: tar.subarray(offset + 512, offset + 512 + size) });
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}

/** ls-R over the files that are in the engine's memory, so kpathsea finds them without a request. */
function lsR(files) {
  const dirs = new Map();
  for (const path of files) {
    const cut = path.lastIndexOf('/');
    const dir = path.slice(0, cut);
    if (!dirs.has(dir)) dirs.set(dir, []);
    dirs.get(dir).push(path.slice(cut + 1));
  }
  const lines = ['% ls-R -- filename database for kpathsea; do not change this line.', ''];
  for (const [dir, names] of dirs) {
    lines.push(`./${dir}:`);
    lines.push(...names.sort());
    lines.push('');
  }
  return lines.join('\n');
}

/**
 * The files a typical document loads, in one archive (latex/core-files.txt, built
 * into dist/latex/core.tar.gz). Without it a first compile makes one request per
 * file, in sequence, because the engine blocks on each miss.
 */
function untarInto(mod, tar) {
  const written = [];
  for (const { name, data } of untar(tar)) {
    if (!name.startsWith('texmf-dist/')) continue;
    const path = `/texlive/${name}`;
    mod.FS.createPath('/', path.slice(0, path.lastIndexOf('/')));
    mod.FS.writeFile(path, data);
    written.push(name.slice('texmf-dist/'.length));
  }
  mod.FS.writeFile(`${TEXMF}/ls-R`, lsR(written));
  return written.length;
}

async function start() {
  postMessage({ type: 'status', step: 'engine' });
  importScripts('/latex/busytex.js');
  // The engine and the core files travel together, in parallel
  const [wasm, core] = await Promise.all([gunzip('/latex/busytex.wasm.gz'), gunzip('/latex/core.tar.gz').catch(() => null)]);
  const compiled = await WebAssembly.compile(wasm);
  const Module = {
    thisProgram: '/bin/busytex',
    noInitialRun: true,
    locateFile: (name) => `/latex/${name}`,
    print: (text) => {
      stdout += text + '\n';
    },
    printErr: (text) => {
      stdout += text + '\n';
    },
    instantiateWasm(imports, done) {
      WebAssembly.instantiate(compiled, imports)
        .then((instance) => done(instance, compiled))
        .catch((error) => {
          throw error;
        });
      return {};
    },
    ENV: {
      TEXMFDIST: TEXMF,
      TEXMFVAR: `${TEXMF}/texmf-var`,
      TEXMFCNF: `${TEXMF}/web2c`,
      TEXMFCACHE: '/tmp',
      TEXMFLOG: '/tmp/texmf.log',
      FONTCONFIG_PATH: '/texlive',
      HOME: '/home/web_user',
    },
  };
  const mod = await self.busytex(Module);
  // kpathsea looks up the directory of argv[0], so the program name has to exist
  mod.FS.createPath('/', '/bin');
  mod.FS.writeFile('/bin/busytex', new Uint8Array(0));
  mod.FS.createPath('/', '/tmp');
  mod.FS.createPath('/', PROJECT);
  for (const dir of [`${TEXMF}`, `${TEXMF}/texmf-var`, `${TEXMF}/web2c`]) mod.FS.createPath('/', dir);
  postMessage({ type: 'status', step: 'files' });
  const bundled = core ? untarInto(mod, core) : 0;
  if (!bundled) {
    // No bundle: the three files kpathsea needs before it can fetch anything else
    mod.FS.writeFile(`${TEXMF}/ls-R`, LS_R);
    for (const [path, url] of CORE) {
      const res = await fetch(`${TL}/${url}`);
      if (!res.ok) throw new Error(`TeX file missing: ${url} (${res.status})`);
      mod.FS.createPath('/', path.slice(0, path.lastIndexOf('/')));
      mod.FS.writeFile(path, new Uint8Array(await res.arrayBuffer()));
    }
  }
  // The endpoint is read from the module's own env object, which is not the config object above
  mod.ENV.TEXLIVE_REMOTE_ENDPOINT = TL;
  // The heap is reset to this snapshot after every run, so one page can compile many times
  memHeader = Uint8Array.from(mod.HEAPU8.slice(0, 2 ** 26));
  return mod;
}

function reset(mod) {
  mod.HEAPU8.fill(0);
  mod.HEAPU8.set(memHeader);
}

/** The document's own errors, out of a pdfTeX log: `! ...` lines and the line numbers they name. */
function problems(log) {
  const out = [];
  const lines = log.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('!')) {
      const next = lines.slice(i + 1, i + 4).find((l) => /^l\.\d+/.test(l));
      out.push({ text: line.replace(/^!\s*/, ''), line: next ? Number(/^l\.(\d+)/.exec(next)[1]) : null });
    }
    if (out.length >= 12) break;
  }
  return out;
}

async function compile(source) {
  const mod = engine ?? (starting ??= start());
  const ready = await mod;
  engine = ready;
  stdout = '';
  const started = performance.now();
  const fs = ready.FS;
  fs.chdir(PROJECT);
  for (const name of ['main.tex', 'main.pdf', 'main.log', 'main.aux', 'main.out', 'main.toc']) {
    if (fs.analyzePath(`${PROJECT}/${name}`).exists) fs.unlink(`${PROJECT}/${name}`);
  }
  fs.writeFile(`${PROJECT}/main.tex`, source);
  postMessage({ type: 'status', step: 'compile' });
  let code = 1;
  try {
    code = ready.callMain([
      'pdflatex',
      '--no-shell-escape',
      '--interaction=nonstopmode',
      '--halt-on-error',
      '--output-format=pdf',
      '--fmt',
      `${TEXMF}/texmf-var/web2c/pdftex/pdflatex.fmt`,
      'main.tex',
    ]);
    ready._flush_streams();
  } catch (error) {
    stdout += `${error}\n`;
  }
  reset(ready);
  const pdfPath = `${PROJECT}/main.pdf`;
  const logPath = `${PROJECT}/main.log`;
  const pdf = code === 0 && fs.analyzePath(pdfPath).exists ? fs.readFile(pdfPath, { encoding: 'binary' }) : null;
  const log = fs.analyzePath(logPath).exists ? fs.readFile(logPath, { encoding: 'utf8' }) : stdout;
  return { ok: !!pdf, pdf, log, problems: pdf ? [] : problems(log), ms: Math.round(performance.now() - started) };
}

self.onmessage = async (event) => {
  const message = event.data;
  if (message.type !== 'compile') return;
  try {
    const result = await compile(String(message.source ?? ''));
    postMessage({ type: 'result', ...result }, result.pdf ? [result.pdf.buffer] : []);
  } catch (error) {
    postMessage({ type: 'failed', message: String((error && error.message) || error) });
  }
};
