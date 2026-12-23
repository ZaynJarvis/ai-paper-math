#!/usr/bin/env node
/* Headless-browser test of the static site, served from a SUBPATH by a throwaway static server.
 * Uses locally installed Google Chrome through playwright-core (no browser download).
 *
 *   node tools/browser-test.js            full sweep (desktop light + mobile dark) + interaction tests
 *   node tools/browser-test.js --shots    also write screenshots to screenshots/
 *   node tools/browser-test.js --only '/(u/2\.|cp/2$|m/2$)'   restrict sweep to routes matching a regex (skips interaction tests)
 *
 * Asserts: zero console errors / page errors / failed or external requests, zero KaTeX error nodes,
 * zero .err nodes, every widget mounted (has canvas or content) and reacts to its first control,
 * no horizontal page overflow at 390px, and that quiz grading, persistence, checkpoint, review,
 * search, theme, exam draft/submit and keyboard navigation work. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
let pw;
try { pw = require('playwright-core'); } catch (e) { pw = require(path.join(__dirname, 'node_modules', 'playwright-core')); }

const ROOT = path.resolve(__dirname, '..');
const PREFIX = '/some/sub/path/';
const args = process.argv.slice(2);
const SHOTS = args.includes('--shots');
const ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      let u = decodeURIComponent(req.url.split('?')[0]);
      if (!u.startsWith(PREFIX)) { rsp.writeHead(404); return rsp.end('outside prefix'); }
      u = u.slice(PREFIX.length) || 'index.html';
      const f = path.join(ROOT, u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); return rsp.end('404'); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

const problems = [];
const fail = (where, msg) => { problems.push(`[${where}] ${msg}`); };
let passed = 0;
const ok = (cond, where, msg) => { if (cond) passed++; else fail(where, msg); };

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}${PREFIX}`;
  const browser = await pw.chromium.launch({ executablePath: CHROME, headless: true });
  const t0 = Date.now();

  async function newPage(vp, theme) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: vp.width < 500 ? 2 : 1, colorScheme: theme, hasTouch: vp.width < 500, isMobile: vp.width < 500 });
    const page = await ctx.newPage();
    page._errs = [];
    page.on('console', (m) => { if (m.type() === 'error') page._errs.push('console: ' + m.text()); });
    page.on('pageerror', (e) => page._errs.push('pageerror: ' + e.message));
    page.on('requestfailed', (r) => page._errs.push('requestfailed: ' + r.url()));
    page.on('response', (r) => { if (r.status() >= 400) page._errs.push('HTTP ' + r.status() + ' ' + r.url()); });
    page.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) page._errs.push('external request: ' + u); });
    return { ctx, page };
  }
  async function go(page, hash) {
    await page.goto(base + 'index.html' + hash, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('#main') && document.querySelector('#main').children.length > 0, null, { timeout: 10000 });
    await page.waitForTimeout(250); // widgets mount on rAF
  }
  async function hashGo(page, hash) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await page.waitForFunction(() => document.querySelector('#main').children.length > 0);
    await page.waitForTimeout(180);
  }
  async function audit(page, where, mobile) {
    const r = await page.evaluate((mobile) => {
      const out = {};
      out.katexErr = document.querySelectorAll('.katex-error').length;
      out.err = [...document.querySelectorAll('.err')].map((e) => e.textContent.slice(0, 120));
      const de = document.documentElement;
      out.hOverflow = de.scrollWidth - de.clientWidth;
      out.offenders = [];
      if (out.hOverflow > 1) {
        const W = de.clientWidth;
        document.querySelectorAll('#main *').forEach((e) => {
          const b = e.getBoundingClientRect();
          if (b.right > W + 1 && b.width > 0) {
            let p = e.parentElement, clipped = false;
            while (p && p !== document.body) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowX)) { clipped = true; break; } p = p.parentElement; }
            if (!clipped) out.offenders.push((e.className || e.tagName).toString().slice(0, 40) + ' r=' + Math.round(b.right));
          }
        });
        out.offenders = out.offenders.slice(0, 6);
      }
      out.widgets = [...document.querySelectorAll('.wg')].map((w) => ({ name: w.dataset.w, mounted: w.children.length > 0 && !w.querySelector('.err'), canvas: !!w.querySelector('canvas,svg') }));
      return out;
    }, mobile);
    ok(r.katexErr === 0, where, `${r.katexErr} KaTeX error nodes`);
    ok(r.err.length === 0, where, `.err nodes: ${r.err.join(' | ')}`);
    ok(r.hOverflow <= 1, where, `horizontal overflow ${r.hOverflow}px: ${r.offenders.join(', ')}`);
    r.widgets.forEach((w) => ok(w.mounted, where, `widget ${w.name} not mounted`));
    const errs = page._errs.splice(0);
    ok(errs.length === 0, where, errs.join(' || '));
    return r;
  }

  /* ---------- 1. route sweep ---------- */
  const { ctx: dctx, page: dp } = await newPage({ width: 1280, height: 860 }, 'light');
  await go(dp, '#/');
  const meta = await dp.evaluate(() => ({
    modules: Course.modules.map((m) => ({ n: m.n, id: m.id, units: m.units.map((u) => u.id), cp: m.checkpoint.length })),
  }));
  let routes = ['#/', '#/diag', '#/exam', '#/ref', '#/map', '#/review'];
  meta.modules.forEach((m) => { routes.push('#/m/' + m.n); m.units.forEach((u) => routes.push('#/u/' + u)); if (m.cp) routes.push('#/cp/' + m.n); });
  if (ONLY) routes = routes.filter((r) => new RegExp(ONLY).test(r));
  console.log(`Sweeping ${routes.length} routes at 1280px (light) and 390px (dark) ...`);
  const widgetSeen = new Set();
  for (const r of routes) {
    await go(dp, r);
    const a = await audit(dp, 'desktop ' + r);
    a.widgets.forEach((w) => widgetSeen.add(w.name));
  }
  const { ctx: mctx, page: mp } = await newPage({ width: 390, height: 844 }, 'dark');
  for (const r of routes) { await go(mp, r); await audit(mp, 'mobile ' + r, true); }

  /* ---------- 2. widgets react to their first control ---------- */
  const unitsWithWidgets = [];
  for (const m of meta.modules) for (const u of m.units) unitsWithWidgets.push(u);
  for (const u of (ONLY ? unitsWithWidgets.filter((x) => new RegExp(ONLY).test('#/u/' + x)) : unitsWithWidgets)) {
    await go(dp, '#/u/' + u);
    const n = await dp.evaluate(() => document.querySelectorAll('.wg').length);
    for (let i = 0; i < n; i++) {
      const res = await dp.evaluate(async (i) => {
        const w = document.querySelectorAll('.wg')[i];
        const snap = () => [...w.querySelectorAll('canvas')].map((c) => c.toDataURL()).join('|') + '#' + [...w.querySelectorAll('.wg-out')].map((o) => o.textContent).join('|');
        const before = snap();
        const rng = w.querySelector('input[type=range]');
        const btn = w.querySelector('.seg:not(.on), .wg-btns button, select');
        if (rng) {
          const mn = +rng.min, mx = +rng.max, v = +rng.value;
          rng.value = String(Math.abs(v - mx) > Math.abs(v - mn) ? mn + (mx - mn) * 0.83 : mn + (mx - mn) * 0.17);
          rng.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (btn && btn.tagName === 'SELECT') {
          btn.selectedIndex = (btn.selectedIndex + 1) % btn.options.length; btn.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (btn) btn.click();
        else {
          const cv = w.querySelector('canvas');
          if (cv) { const b = cv.getBoundingClientRect(); const o = { bubbles: true, clientX: b.left + b.width * 0.6, clientY: b.top + b.height * 0.4, pointerId: 1 }; cv.dispatchEvent(new PointerEvent('pointerdown', o)); cv.dispatchEvent(new PointerEvent('pointermove', Object.assign({}, o, { clientX: o.clientX + 25 }))); cv.dispatchEvent(new PointerEvent('pointerup', o)); }
        }
        await new Promise((r) => setTimeout(r, 400));
        return { name: w.dataset.w, changed: snap() !== before, control: rng ? 'range' : btn ? btn.tagName : 'pointer' };
      }, i);
      ok(res.changed, 'widget ' + res.name + ' @' + u, `no visible change after ${res.control} input`);
    }
    const errs = dp._errs.splice(0);
    ok(errs.length === 0, 'widget interaction @' + u, errs.join(' || '));
  }

  /* ---------- 3. interaction tests (fresh context) ---------- */
  if (!ONLY) {
    const { ctx: ictx, page: p } = await newPage({ width: 1280, height: 860 }, 'light');
    await go(p, '#/u/0.1');
    // answer first MC correctly, second wrong
    const qs = await p.evaluate(() => [...document.querySelectorAll('.q')].map((q) => ({ id: q.dataset.id, qt: Course.items[q.dataset.id].qt, a: Course.items[q.dataset.id].a, n: Course.items[q.dataset.id].o ? Course.items[q.dataset.id].o.length : 0 })));
    const mcs = qs.filter((q) => q.qt === 'mc');
    await p.click(`.q[data-id="${mcs[0].id}"] .opt[data-i="${mcs[0].a}"]`);
    ok(await p.$eval(`.q[data-id="${mcs[0].id}"]`, (e) => e.classList.contains('ok') && !e.querySelector('.q-fb').hidden), 'quiz', 'correct answer not marked ok / no feedback');
    const wrongI = (mcs[1].a + 1) % mcs[1].n;
    await p.click(`.q[data-id="${mcs[1].id}"] .opt[data-i="${wrongI}"]`);
    ok(await p.$eval(`.q[data-id="${mcs[1].id}"]`, (e) => e.classList.contains('no') && !!e.querySelector('.opt.c')), 'quiz', 'wrong answer not marked / correct option not revealed');
    // retry button
    await p.click(`.q[data-id="${mcs[1].id}"] .q-ctl .btn`);
    ok(await p.$eval(`.q[data-id="${mcs[1].id}"]`, (e) => !e.classList.contains('no') && e.querySelector('.q-fb').hidden), 'quiz', 'retry did not reset question');
    // dissection hover
    const part = await p.$('.dx-f [data-k]');
    await part.hover();
    ok(await p.$eval('.dx-card', (e) => e.classList.contains('on') && e.querySelector('.dx-what').textContent.length > 0), 'dissect', 'hover did not show part card');
    await p.focus('.dx-f'); await p.keyboard.press('ArrowRight');
    ok(await p.$eval('.dx-f', (e) => !!e.querySelector('.dx-on')), 'dissect', 'keyboard ArrowRight did not select a part');
    // persistence
    await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('aimc:v1')));
    ok(st && st.ans[mcs[0].id] && st.ans[mcs[0].id].ok === true && st.ans[mcs[1].id] && st.ans[mcs[1].id].ok === false, 'persist', 'answers not persisted in localStorage');
    ok(await p.$$eval('.q-prev', (e) => e.length >= 2), 'persist', 'previous-answer badges not shown after reload');
    // mark done + next
    await p.click('.unit-end .btn:last-child');
    await p.waitForTimeout(250);
    ok((await p.evaluate(() => location.hash)) === '#/u/0.2', 'nav', 'done button did not go to next unit');
    ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('aimc:v1')).done['0.1']), 'persist', 'unit completion not saved');
    // keyboard n / p
    await p.keyboard.press('n'); await p.waitForTimeout(200);
    ok((await p.evaluate(() => location.hash)) === '#/u/0.3', 'keys', 'n did not go to next unit');
    await p.keyboard.press('p'); await p.waitForTimeout(200);
    ok((await p.evaluate(() => location.hash)) === '#/u/0.2', 'keys', 'p did not go to previous unit');
    // theme toggle
    const th0 = await p.evaluate(() => document.documentElement.dataset.theme);
    await p.keyboard.press('t');
    ok((await p.evaluate(() => document.documentElement.dataset.theme)) !== th0, 'theme', 't did not toggle theme');
    await p.keyboard.press('t');
    // derivation step reveal (first unit with a derivation)
    const derU = await p.evaluate(() => { for (const u of Object.values(Course.units)) if ((u.blocks || []).some((b) => b.type === 'derive')) return u.id; return null; });
    if (derU) {
      await hashGo(p, '#/u/' + derU);
      const vis0 = await p.$$eval('.der:first-of-type .der-s:not([hidden])', (e) => e.length);
      await p.click('.der .der-ctl .btn');
      const vis1 = await p.evaluate(() => document.querySelector('.der').querySelectorAll('.der-s:not([hidden])').length);
      ok(vis0 === 0 && vis1 === 1, 'derive', `step reveal ${vis0}->${vis1}`);
    }
    // numeric question (first unit with one)
    const numU = await p.evaluate(() => { for (const it of Object.values(Course.items)) if (it.qt === 'num' && it.ctx.unit) return { u: it.ctx.unit, id: it.id, a: it.a }; return null; });
    if (numU) {
      await hashGo(p, '#/u/' + numU.u);
      await p.fill(`.q[data-id="${numU.id}"] .q-in`, String(numU.a));
      await p.press(`.q[data-id="${numU.id}"] .q-in`, 'Enter');
      ok(await p.$eval(`.q[data-id="${numU.id}"]`, (e) => e.classList.contains('ok')), 'numeric', 'exact numeric answer not accepted');
    }
    const evalOk = await p.evaluate(() => { const f = Course.ui.evalNum; return [f('1/4') === 0.25, Math.abs(f('ln(2)') - Math.LN2) < 1e-12, f('2^-3') === 0.125, Math.abs(f('sqrt(2)/2') - Math.SQRT1_2) < 1e-12, Math.abs(f('2pi') - 2 * Math.PI) < 1e-12, isNaN(f('abc')), f('1e-3') === 0.001]; });
    ok(evalOk.every(Boolean), 'numeric parser', 'evalNum cases: ' + JSON.stringify(evalOk));
    // checkpoint 0: answer all correctly
    await hashGo(p, '#/cp/0');
    const cpItems = await p.evaluate(() => Course.modules[0].checkpoint.map((it) => ({ id: it.id, qt: it.qt, a: it.a })));
    for (const it of cpItems) {
      if (it.qt === 'mc') await p.click(`.q[data-id="${it.id}"] .opt[data-i="${it.a}"]`);
      else if (it.qt === 'ms') for (const a of it.a) await p.click(`.q[data-id="${it.id}"] .opt[data-i="${a}"]`);
      else await p.fill(`.q[data-id="${it.id}"] .q-in`, String(it.a));
    }
    await p.click('.qset-bar .btn');
    await p.waitForTimeout(300);
    ok(await p.$eval('.score b', (e) => e.textContent === '100%'), 'checkpoint', 'all-correct checkpoint did not score 100%');
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('aimc:v1')).cp.m0.pass === true), 'checkpoint', 'checkpoint pass not saved');
    // review shows the wrongly answered question
    await hashGo(p, '#/review');
    ok(await p.$$eval(`.q[data-id="${mcs[1].id}"]`, (e) => e.length === 1), 'review', 'wrong answer not listed in review');
    await p.click(`.q[data-id="${mcs[1].id}"] .opt[data-i="${mcs[1].a}"]`);
    await hashGo(p, '#/map'); await hashGo(p, '#/review');
    ok(await p.$$eval(`.q[data-id="${mcs[1].id}"]`, (e) => e.length === 0), 'review', 'corrected question still in review');
    // mastery map shows progress for 0a
    await hashGo(p, '#/map');
    ok(await p.$$eval('.map-cells .map-c.l3, .map-cells .map-c.l2, .map-cells .map-c.l1', (e) => e.length > 0), 'map', 'no mastery cells coloured after answering');
    // notation search
    await hashGo(p, '#/ref');
    const nAll = await p.$$eval('.ref-r', (e) => e.length);
    if (nAll > 0) {
      await p.fill('.search', 'argmax');
      await p.waitForTimeout(150);
      const nQ = await p.$$eval('.ref-r', (e) => e.length);
      ok(nQ > 0 && nQ < nAll, 'ref', `search filter argmax: ${nAll} -> ${nQ}`);
    }
    // diagnostic submit -> recommendations on home
    const nd = await p.evaluate(() => Course.diagItems.length);
    if (nd) {
      await hashGo(p, '#/diag');
      const di = await p.evaluate(() => Course.diagItems.map((it) => ({ id: it.id, qt: it.qt, a: it.a })));
      for (const it of di.slice(0, Math.ceil(di.length / 2))) { if (it.qt === 'mc') await p.click(`.q[data-id="${it.id}"] .opt[data-i="${it.a}"]`); }
      await p.click('.qset-bar .btn');
      await p.waitForTimeout(250);
      ok(await p.$$eval('.diag-rep .tag', (e) => e.length > 0), 'diag', 'no recommendation tags after diagnostic');
      await hashGo(p, '#/');
      ok(await p.$$eval('.mods .tag', (e) => e.length > 0), 'diag', 'home does not show recommendation tags');
    }
    // exam: start, answer one, reload (draft restored), submit
    const ne = await p.evaluate(() => (Course.examDef ? Course.examDef.items.length : 0));
    if (ne) {
      await hashGo(p, '#/exam');
      await p.click('.page > .btn');
      await p.waitForTimeout(200);
      const e1 = await p.evaluate(() => { const it = Course.examDef.items.find((x) => x.qt === 'mc'); return { id: it.id, a: it.a }; });
      await p.click(`.q[data-id="${e1.id}"] .opt[data-i="${e1.a}"]`);
      await p.waitForTimeout(150);
      await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
      ok(await p.$eval(`.q[data-id="${e1.id}"] .opt[data-i="${e1.a}"]`, (e) => e.classList.contains('sel')), 'exam', 'exam draft answer not restored after reload');
      ok(await p.$eval('.timer', (e) => /剩余 \d+:\d\d/.test(e.textContent)), 'exam', 'timer not running');
      p.once('dialog', (d) => d.accept());
      await p.click('.qset-bar .btn');
      await p.waitForTimeout(300);
      ok(await p.evaluate(() => JSON.parse(localStorage.getItem('aimc:v1')).exam.history.length === 1), 'exam', 'exam result not stored');
    }
    // mobile nav drawer
    const { ctx: mc2, page: m2 } = await newPage({ width: 390, height: 844 }, 'light');
    await go(m2, '#/u/0.1');
    await m2.click('#menu');
    await m2.waitForTimeout(600);
    const dr = await m2.evaluate(() => [document.body.classList.contains('nav-open'), Math.round(document.querySelector('#nav').getBoundingClientRect().left)]);
    ok(dr[0] && dr[1] >= -1, 'mobile nav', 'drawer did not open: ' + JSON.stringify(dr));
    await m2.click('#nav .nav-u a[href="#/u/0.2"]');
    await m2.waitForTimeout(300);
    ok(await m2.evaluate(() => !document.body.classList.contains('nav-open') && location.hash === '#/u/0.2'), 'mobile nav', 'drawer link did not navigate/close');
    const errs = p._errs.concat(m2._errs);
    ok(errs.length === 0, 'interaction', errs.join(' || '));
    await ictx.close(); await mc2.close();
  }

  /* ---------- 4. screenshots ---------- */
  if (SHOTS) {
    const dir = path.join(ROOT, 'screenshots');
    fs.mkdirSync(dir, { recursive: true });
    const plan = (process.env.SHOTS || '#/,#/u/0.1,#/ref,#/map').split(',');
    for (const [vp, theme, tag] of [[{ width: 1280, height: 860 }, 'light', 'desktop-light'], [{ width: 1280, height: 860 }, 'dark', 'desktop-dark'], [{ width: 390, height: 844 }, 'light', 'mobile-light'], [{ width: 390, height: 844 }, 'dark', 'mobile-dark']]) {
      const { ctx, page } = await newPage(vp, theme);
      for (const r of plan) {
        await go(page, r);
        const name = (r.replace(/^#\/?/, '').replace(/[^\w.]+/g, '_') || 'home') + '--' + tag + '.png';
        await page.screenshot({ path: path.join(dir, name), fullPage: process.env.FULL === '1' });
      }
      await ctx.close();
    }
    console.log('screenshots written to screenshots/');
  }

  await browser.close();
  srv.close();
  console.log(`\nWidgets seen: ${[...widgetSeen].sort().join(', ') || '(none)'}`);
  console.log(`Checks passed: ${passed} · problems: ${problems.length} · ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (problems.length) { problems.forEach((p) => console.log('  ✗ ' + p)); process.exit(1); }
  console.log('ALL BROWSER CHECKS PASSED');
})().catch((e) => { console.error(e); process.exit(2); });
