#!/usr/bin/env node
/* Ad-hoc screenshot helper for visual review.
 *   node tools/shoot.js '#/u/2.1' out.png [--w 1280] [--dark] [--full] [--eval "js run in page before shot"] [--sel ".dx"]
 * --sel screenshots only the first matching element (after scrolling it into view). */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright-core'); } catch (e) { pw = require(path.join(__dirname, 'node_modules', 'playwright-core')); }
const ROOT = path.resolve(__dirname, '..');
const a = process.argv.slice(2);
const opt = (k, d) => (a.includes(k) ? a[a.indexOf(k) + 1] : d);
const hash = a[0], out = a[1];
const width = +opt('--w', 1280), dark = a.includes('--dark'), full = a.includes('--full'), js = opt('--eval', null), sel = opt('--sel', null), nth = +opt('--nth', 0);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; const f = path.join(ROOT, u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, async () => {
  const b = await pw.chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const ctx = await b.newContext({ viewport: { width, height: width < 500 ? 844 : 860 }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light' });
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html${hash}`);
  await p.waitForTimeout(500);
  if (js) { await p.evaluate(js); await p.waitForTimeout(400); }
  if (sel) { const els = await p.$$(sel); const e = els[nth]; if (!e) { console.log('no element', sel); } else { await e.scrollIntoViewIfNeeded(); await p.waitForTimeout(150); await e.screenshot({ path: out }); } }
  else await p.screenshot({ path: out, fullPage: full });
  await b.close(); srv.close();
});
