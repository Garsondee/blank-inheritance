#!/usr/bin/env node
// The plot reader (C32): DEPTH.md as a book, with its pictures, a bookmark and three marker pens.
//
//   node tools/reader/server.mjs            serve it at http://localhost:4196
//   node tools/reader/server.mjs --open     the same, and open it in the browser (if it is already running, just open it)
//   node tools/reader/server.mjs --port N   another port
//
// It reads DEPTH.md, ART.md and the cards as they are on disk at every visit, and tells an open page when they
// change. It writes only her reading (ledger/reader.json, its log and its snapshots) and its own picture cache.
// Only this computer can reach it.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildModel, positions, findBlock, sectionTexts } from './model.mjs';
import { renderPage } from './render.mjs';
import { openStore, upsertMark, moveBookmark } from './store.mjs';
import { diffHtml } from './diff.mjs';
import { carryRenamed } from './renamed.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function createReader({ root = path.resolve(HERE, '..', '..'), quiet = false, warm = true } = {}) {
  const repo = path.resolve(root, '..', '..');
  const fontsDir = path.join(repo, 'module', 'blank-inheritance', 'assets', 'fonts');
  const imagesDir = path.join(root, 'art', 'images');
  const cacheDir = path.join(HERE, 'cache');
  const store = openStore(root);
  const say = (...a) => { if (!quiet) console.log(...a); };

  // ---------------------------------------------------------------- the model, rebuilt when its sources change
  const sizes = new Map();
  function imageSize(file) {
    const full = path.join(imagesDir, file);
    let st;
    try { st = fs.statSync(full); } catch { return null; }
    const hit = sizes.get(file);
    if (hit && hit.mtime === st.mtimeMs) return hit.size;
    let size = { width: 0, height: 0 };
    try {
      const fd = fs.openSync(full, 'r');
      const buf = Buffer.alloc(64 * 1024);
      const n = fs.readSync(fd, buf, 0, buf.length, 0);
      fs.closeSync(fd);
      size = pngSize(buf) || jpegSize(buf.subarray(0, n)) || size;
    } catch { /* unreadable: no size */ }
    sizes.set(file, { mtime: st.mtimeMs, size });
    return size;
  }
  const mtime = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
  const imagesStamp = () => { try { return fs.readdirSync(imagesDir).map((f) => `${f}:${mtime(path.join(imagesDir, f))}`).join(','); } catch { return ''; } };
  let cached = null;
  function current() {
    const stamp = [mtime(path.join(root, 'DEPTH.md')), mtime(path.join(root, 'ART.md')), mtime(path.join(root, 'ledger', 'cards.md')), mtime(path.join(root, 'ledger', 'places.md')), imagesStamp()].join('|');
    if (cached && cached.stamp === stamp) return cached;
    const readOr = (rel) => { try { return fs.readFileSync(path.join(root, rel), 'utf8'); } catch { return ''; } };
    const depth = readOr('DEPTH.md');
    const art = readOr('ART.md');
    const cards = readOr('ledger/cards.md');
    const places = readOr('ledger/places.md');
    // The version is of what she would see, so a file saved without a change does not tell her the story changed.
    const version = crypto.createHash('sha1').update([depth, art, cards, places, imagesStamp()].join('\u0000')).digest('hex').slice(0, 10);
    if (cached && cached.version === version) { cached.stamp = stamp; return cached; }
    const model = buildModel({ depth, art, cards, places, image: imageSize });
    cached = { stamp, model, pos: positions(model), html: null, built: new Date().toISOString(), version };
    return cached;
  }

  // The words of a section as she read them, kept to show her what changed: the story alone, since a change to the
  // mechanics card is shown as a change to its mechanics (SCENE-MECHANICS.md, rule 7).
  const sectionText = (sec) => [sec.title, sec.kicker, ...sectionTexts(sec, { storyOnly: true }).map((t) => t.text)].filter(Boolean).join('\n\n');

  /** Sections the bookmark has gone past, or reached the last block of. */
  function passedBy(c, key) {
    const at = c.pos.get(key);
    if (!at) return [];
    return c.model.sections.filter((s) => {
      const keys = sectionTexts(s).map((t) => t.k);
      const last = c.pos.get(keys.length ? keys[keys.length - 1] : `${s.id}#h`);
      return last && last.n <= at.n;
    });
  }

  /**
   * What she has read, as the reader shows it: a record left under the old id of a renamed section is carried to the
   * section it became (renamed.mjs), so its change is shown to her. Only shown, never written back to her file.
   */
  function readNow(read) {
    const c = current();
    if (Object.keys(read).every((id) => c.model.sections.some((s) => s.id === id))) return read;
    return carryRenamed(read, c.model.sections.map((s) => ({ id: s.id, text: sectionText(s) })), (h) => store.snapshots.get(h));
  }

  function publicState(state) {
    return { ...state, read: readNow(state.read || {}), marks: state.marks.filter((m) => !m.deleted) };
  }

  // ---------------------------------------------------------------- pictures, at reading size
  const queue = [];
  let running = 0;
  const python = process.env.BI_PYTHON || 'python';
  let pythonWorks = true;
  function resize(src, dst, width) {
    return new Promise((resolve) => {
      queue.push(() => execFile(python, ['-I', path.join(HERE, 'resize.py'), src, dst, String(width)], { timeout: 60000 }, (err) => {
        running -= 1;
        if (err) { pythonWorks = false; say(`(could not make a reading copy of ${path.basename(src)}: ${err.message.split('\n')[0]})`); }
        resolve(!err);
        pump();
      }));
      pump();
    });
  }
  function pump() { while (running < 2 && queue.length) { running += 1; queue.shift()(); } }
  const WIDTHS = [240, 900, 1100, 1600];
  async function sized(file, width) {
    const src = path.join(imagesDir, file);
    const w = WIDTHS.find((x) => x >= width) || 1600;
    const dst = path.join(cacheDir, `${file.replace(/\.\w+$/, '')}.w${w}.jpg`);
    if (mtime(dst) > mtime(src)) return dst;
    if (!pythonWorks) return src;
    fs.mkdirSync(cacheDir, { recursive: true });
    return (await resize(src, dst, w)) ? dst : src;
  }

  // ---------------------------------------------------------------- live: tell open pages what changed
  const clients = new Set();
  function send(event, data = {}) { for (const res of clients) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); }
  let lastWrite = 0;
  const watchers = [];
  const debounced = (fn, ms = 400) => { let t = null; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };
  const storyChanged = debounced(() => { const c = current(); send('story', { version: c.version }); });
  const stateChanged = debounced(() => { if (Date.now() - lastWrite > 1500) send('state', {}); }, 250);
  function watch(dir, names, fn) {
    try {
      watchers.push(fs.watch(dir, (ev, name) => { if (!name || names === '*' || names.includes(String(name))) fn(); }));
    } catch { /* a folder that is not there is not watched */ }
  }

  // ---------------------------------------------------------------- the server
  const TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
    '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
  const PUBLIC = { '/reader.css': path.join(HERE, 'public', 'reader.css'), '/reader.js': path.join(HERE, 'public', 'reader.js'), '/anchor.mjs': path.join(HERE, 'anchor.mjs') };

  function json(res, code, body) {
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(body));
  }
  function file(res, full, cache = 'no-cache') {
    fs.stat(full, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(full).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'cache-control': cache });
      fs.createReadStream(full).pipe(res);
    });
  }
  function body(req) {
    return new Promise((resolve, reject) => {
      let n = 0;
      const chunks = [];
      req.on('data', (c) => { n += c.length; if (n > 256 * 1024) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
      req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
      req.on('error', reject);
    });
  }

  async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const p = decodeURIComponent(url.pathname);
    if (req.method === 'GET' && (p === '/' || p === '/index.html')) {
      const c = current();
      // Her stamps, ready to play: the contents marks each one, and each section shows its seal.
      let stamps = {};
      try { stamps = JSON.parse(fs.readFileSync(path.join(root, 'ledger', 'lock.json'), 'utf8')).validated || {}; } catch { /* none */ }
      const validated = Object.keys(stamps);
      const key = JSON.stringify(stamps);
      if (!c.html || c.validatedKey !== key) {
        c.html = renderPage(c.model, { title: 'The plot · Blank Inheritance', built: c.built, boot: { version: c.version, validated }, validated: stamps });
        c.validatedKey = key;
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(c.html);
      return;
    }
    if (req.method === 'GET' && PUBLIC[p]) return file(res, PUBLIC[p]);
    if (req.method === 'GET' && p.startsWith('/fonts/')) {
      const name = p.slice(7);
      if (!/^[\w-]+\.woff2$/.test(name)) { res.writeHead(404); res.end(); return; }
      return file(res, path.join(fontsDir, name), 'max-age=604800');
    }
    if (req.method === 'GET' && p.startsWith('/img/')) {
      const name = p.slice(5);
      if (!/^[\w.-]+\.(png|jpe?g|webp)$/i.test(name) || !fs.existsSync(path.join(imagesDir, name))) { res.writeHead(404); res.end('no such picture'); return; }
      if (url.searchParams.get('full')) return file(res, path.join(imagesDir, name));
      return file(res, await sized(name, Number(url.searchParams.get('w')) || 1600));
    }
    if (req.method === 'GET' && p === '/api/ping') return json(res, 200, { app: 'plot-reader', version: current().version });
    if (req.method === 'GET' && p === '/api/state') return json(res, 200, { version: current().version, state: publicState(store.load()) });
    if (req.method === 'GET' && p === '/api/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(`event: hello\ndata: ${JSON.stringify({ version: current().version })}\n\n`);
      clients.add(res);
      const ping = setInterval(() => res.write(': ping\n\n'), 25000);
      req.on('close', () => { clearInterval(ping); clients.delete(res); });
      return;
    }
    if (req.method === 'GET' && p === '/api/diff') {
      const c = current();
      const sec = c.model.sections.find((s) => s.id === url.searchParams.get('sec'));
      const read = sec && readNow(store.load().read)[sec.id];
      if (!sec || !read) return json(res, 404, { error: 'that section has not been read yet' });
      const before = store.snapshots.get(read.hash);
      if (before === null) return json(res, 200, { missing: true });
      return json(res, 200, { ...diffHtml(before, sectionText(sec)), readAt: read.at });
    }
    if (req.method === 'POST') {
      let input;
      try { input = await body(req); } catch (e) { return json(res, 400, { error: `bad request: ${e.message}` }); }
      try {
        if (p === '/api/mark') {
          let saved;
          const state = store.update((s) => { const r = upsertMark(s, input); saved = r.m; return r.entry; });
          lastWrite = Date.now();
          return json(res, 200, { mark: saved, state: publicState(state) });
        }
        if (p === '/api/bookmark') {
          const c = current();
          const key = findBlock(c.model, input);
          if (!key) return json(res, 400, { error: 'no such place in the story' });
          const order = (w) => { const k = findBlock(c.model, w); const at = k && c.pos.get(k); return at ? at.n : -1; };
          // Only a section she has no record of becomes read by the bookmark passing it. One she read before, and that
          // has changed since, stays changed until she says "I have read it again", or the next step forward would
          // stamp it read and its change would never be shown (found with the renamed sections, 25 November).
          const prior = readNow(store.load().read);
          const passed = passedBy(c, key).filter((s) => !prior[s.id])
            .map((s) => ({ id: s.id, hash: s.hash, mech: s.mechHash, text: sectionText(s) }));
          store.snapshots.put(passed);
          const state = store.update((s) => moveBookmark(s, { ...input, k: key }, { order, passed }));
          lastWrite = Date.now();
          return json(res, 200, { state: publicState(state), passed: passed.map((x) => x.id) });
        }
        if (p === '/api/reread') {
          const c = current();
          const sec = c.model.sections.find((s) => s.id === input.sec);
          if (!sec) return json(res, 400, { error: 'no such section' });
          store.snapshots.put([{ hash: sec.hash, text: sectionText(sec) }]);
          const state = store.update((s) => { s.read[sec.id] = { hash: sec.hash, ...(sec.mechHash ? { mech: sec.mechHash } : {}), at: new Date().toISOString() }; return { op: 'reread', sec: sec.id }; });
          lastWrite = Date.now();
          return json(res, 200, { state: publicState(state) });
        }
      } catch (e) {
        return json(res, 400, { error: e.message });
      }
    }
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }

  const server = http.createServer((req, res) => { handle(req, res).catch((e) => { try { json(res, 500, { error: e.message }); } catch { /* gone */ } }); });

  function warmUp() {
    const c = current();
    const jobs = [];
    for (const sec of c.model.sections) {
      for (const f of sec.figures) for (const im of f.images) jobs.push([im.file, im.aspect >= 1.3 ? 1600 : im.aspect >= 0.9 ? 1100 : 900]);
      for (const face of sec.faces || []) jobs.push([face.file, 240]);
      for (const b of sec.blocks) if (b.t === 'table') for (const r of b.rows) for (const pt of r.portraits || []) jobs.push([pt.file, 240]);
    }
    (async () => { for (const [f, w] of jobs) { try { await sized(f, w); } catch { /* next */ } } })();
  }

  return {
    server,
    listen(port = 4196, host = '127.0.0.1') {
      return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => {
          watch(root, ['DEPTH.md', 'ART.md'], storyChanged);
          watch(path.join(root, 'ledger'), ['cards.md'], storyChanged);
          watch(path.join(root, 'ledger'), ['reader.json'], stateChanged);
          watch(imagesDir, '*', storyChanged);
          if (warm) warmUp();
          resolve(server.address().port);
        });
      });
    },
    close() { for (const w of watchers) w.close(); for (const r of clients) r.end(); return new Promise((r) => server.close(r)); },
    current,
  };
}

function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}
function jpegSize(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  return null;
}

function openBrowser(url) {
  if (process.platform === 'win32') exec(`start "" "${url}"`);
  else if (process.platform === 'darwin') exec(`open "${url}"`);
  else exec(`xdg-open "${url}"`);
}

async function main() {
  const args = process.argv.slice(2);
  const port = Number(args[args.indexOf('--port') + 1]) || 4196;
  const url = `http://localhost:${port}/`;
  const running = await fetch(`${url}api/ping`).then((r) => r.json()).catch(() => null);
  if (running && running.app === 'plot-reader') {
    console.log(`The plot reader is already running at ${url}`);
    if (args.includes('--open')) openBrowser(url);
    return;
  }
  const reader = createReader();
  await reader.listen(port);
  console.log(`The plot reader is at ${url}`);
  console.log('Leave this window open while you read. Close it to stop the reader.');
  if (args.includes('--open')) openBrowser(url);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
