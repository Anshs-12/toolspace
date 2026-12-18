/**
 * The TeX files behind the LaTeX editor, laid out the way the engine asks for them.
 *
 * `latex/texlive.tar.gz` holds a trimmed TeX Live tree (texmf-dist/...). The engine
 * requests a file as `<kpathsea format id>/<file name>`, so the build unpacks the
 * archive into dist/latex/tl/<id>/<name>, deduplicated by name the way kpathsea
 * itself resolves a bare file name. Files the engine never asks for by name (sources,
 * documentation, other engines' formats) are skipped.
 *
 * Keeping the tree as one archive in the repository rather than thousands of files
 * keeps a clone small; this runs on every build and streams the archive, so memory
 * stays flat while it writes the files the site serves one at a time.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/** Extension to kpathsea format id (the ids the engine's file server uses). */
const FORMATS = {
  '.gf': 0,
  '.pk': 1,
  '.tfm': 3,
  '.afm': 4,
  '.base': 5,
  '.bib': 6,
  '.bst': 7,
  '.cnf': 8,
  '.fmt': 10,
  '.map': 11,
  '.mf': 13,
  '.mp': 16,
  '.ocp': 19,
  '.ofm': 20,
  '.opl': 21,
  '.otp': 22,
  '.ovf': 23,
  '.ovp': 24,
  '.tex': 26,
  '.sty': 26,
  '.cls': 26,
  '.fd': 26,
  '.def': 26,
  '.cfg': 26,
  '.ltx': 26,
  '.dtx': 26,
  '.ldf': 26,
  '.clo': 26,
  '.bbx': 26,
  '.cbx': 26,
  '.lbx': 26,
  '.dbx': 26,
  '.rtx': 26,
  '.pool': 28,
  '.pro': 30,
  '.pfa': 32,
  '.pfb': 32,
  '.vf': 33,
  '.ist': 35,
  '.ttf': 36,
  '.ttc': 36,
  '.dfont': 36,
  '.enc': 44,
  '.sfd': 46,
  '.otf': 47,
  '.lig': 49,
  '.lua': 50,
  '.pl': 50,
  '.rb': 50,
  '.py': 50,
  '.luc': 51,
  '.luatex': 51,
  '.texlua': 51,
  '.tlu': 51,
  '.fea': 52,
  '.cid': 53,
  '.cidmap': 53,
  '.mlbib': 54,
  '.mlbst': 55,
  '.ris': 57,
  '.bltxml': 58,
};

/** Extensions per format id, for names that arrive without one. */
const EXTENSIONS = {};
for (const [ext, id] of Object.entries(FORMATS)) (EXTENSIONS[id] ??= []).push(ext);

/** Streams the archive and writes dist/latex/tl; returns how many files it wrote. */
export async function latexAssets(dist = 'dist', archive = 'latex/texlive.tar.gz') {
  if (!fs.existsSync(archive)) throw new Error(`missing ${archive}`);
  const out = path.join(dist, 'latex', 'tl');
  fs.mkdirSync(out, { recursive: true });
  const made = new Set();
  const seen = new Set();
  /** file names per format id, so the worker can resolve a request without probing */
  const index = new Map();
  /** "id/name" to the file's path inside the TeX tree, for the core bundle */
  const paths = new Map();
  let written = 0;
  let rest = Buffer.alloc(0);

  const take = (body) => {
    const base = body.name.slice(body.name.lastIndexOf('/') + 1);
    const id = FORMATS[path.extname(base).toLowerCase()];
    if (id === undefined) return;
    const key = `${id}/${base.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (!made.has(id)) {
      fs.mkdirSync(path.join(out, String(id)), { recursive: true });
      made.add(id);
    }
    fs.writeFileSync(path.join(out, String(id), base), body.data);
    if (!index.has(id)) index.set(id, []);
    index.get(id).push(base);
    paths.set(key, body.name);
    written++;
  };

  const stream = fs.createReadStream(archive).pipe(zlib.createGunzip());
  for await (const chunk of stream) {
    rest = rest.length ? Buffer.concat([rest, chunk]) : chunk;
    for (;;) {
      if (rest.length < 512) break;
      const name = rest.subarray(0, 100).toString('utf8').replace(/\0.*$/, '');
      if (!name) {
        rest = Buffer.alloc(0);
        break;
      }
      const size = parseInt(rest.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim() || '0', 8);
      const type = String.fromCharCode(rest[156] || 48);
      const end = 512 + Math.ceil(size / 512) * 512;
      if (rest.length < end) break;
      if ((type === '0' || type === '\0') && name.startsWith('texmf-dist/') && !name.endsWith('/')) {
        take({ name, data: rest.subarray(512, 512 + size) });
      }
      rest = rest.subarray(end);
    }
  }
  for (const [id, names] of index) {
    fs.writeFileSync(path.join(out, String(id), 'index.json'), JSON.stringify(names.sort()));
  }
  await coreBundle(dist, paths);
  return written;
}

/** A tar header for one file (ustar, no long names: every TeX path here is short). */
function header(name, size) {
  const block = Buffer.alloc(512);
  block.write(name, 0, 100, 'utf8');
  block.write('0000644\0', 100, 8, 'ascii');
  block.write('0000000\0', 108, 8, 'ascii');
  block.write('0000000\0', 116, 8, 'ascii');
  block.write(size.toString(8).padStart(11, '0') + '\0', 124, 12, 'ascii');
  block.write(Math.floor(Date.now() / 1000).toString(8).padStart(11, '0') + '\0', 136, 12, 'ascii');
  block.write('        ', 148, 8, 'ascii');
  block.write('0', 156, 1, 'ascii');
  block.write('ustar\0', 257, 6, 'ascii');
  block.write('00', 263, 2, 'ascii');
  let sum = 0;
  for (const byte of block) sum += byte;
  block.write(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8, 'ascii');
  return block;
}

/**
 * One small archive with the files a typical document loads (latex/core-files.txt),
 * so a first compile is one download instead of two hundred requests. The engine
 * still asks for anything else through the remote endpoint.
 */
async function coreBundle(dist, paths) {
  const list = 'latex/core-files.txt';
  const target = path.join(dist, 'latex', 'core.tar.gz');
  if (!fs.existsSync(list)) return;
  const wanted = fs.readFileSync(list, 'utf8').split('\n').map((line) => line.trim()).filter(Boolean);
  const parts = [];
  let count = 0;
  for (const key of wanted) {
    // kpathsea asks for a font without its extension, so the list may too
    const [id, name] = key.split('/');
    const candidates = [key, ...(FORMATS[path.extname(name).toLowerCase()] ? [] : (EXTENSIONS[Number(id)] ?? []).map((ext) => `${id}/${name}${ext}`))];
    let source;
    let real = key;
    for (const candidate of candidates) {
      const found = paths.get(candidate.toLowerCase());
      if (found) {
        source = found;
        real = candidate;
        break;
      }
    }
    if (!source) continue;
    const body = fs.readFileSync(path.join(dist, 'latex', 'tl', ...real.split('/')));
    // source is texmf-dist/..., the path the engine will see
    parts.push(header(source, body.length), body, Buffer.alloc((512 - (body.length % 512)) % 512));
    count++;
  }
  parts.push(Buffer.alloc(1024));
  fs.writeFileSync(target, zlib.gzipSync(Buffer.concat(parts), { level: 9 }));
  console.log(`latex: core bundle ${count} files, ${(fs.statSync(target).size / 1048576).toFixed(2)} MB`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const count = await latexAssets(process.argv[2] || 'dist', process.argv[3] || 'latex/texlive.tar.gz');
  console.log(`latex: ${count} TeX files written to dist/latex/tl`);
}
