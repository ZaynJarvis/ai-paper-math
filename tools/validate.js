#!/usr/bin/env node
/* Static validation of all course content (no browser needed).
 * - loads def.js + every content file listed in index.html into a Node VM
 * - renders every TeX fragment with KaTeX (throwOnError) and reports errors / strict warnings
 * - checks question structure, dissection markers vs parts, target references, widget names,
 *   text markup balance, and accidental control characters from non-raw strings.
 * Usage: node tools/validate.js [--quiet]   (needs `npm i` in tools/ for katex) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
let katex;
try { katex = require('katex'); } catch (e) { katex = require(path.join(__dirname, 'node_modules', 'katex')); }

const ROOT = path.resolve(__dirname, '..');
const quiet = process.argv.includes('--quiet');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const srcs = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1]);
const contentFiles = srcs.filter((s) => s.startsWith('content/'));

const ctx = { console };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/def.js'), 'utf8'), ctx, { filename: 'def.js' });
const errors = [], warns = [];
for (const f of contentFiles) {
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); }
  catch (e) { errors.push(`${f}: load error: ${e.message}`); }
}
const C = ctx.Course;

/* lint: backslash + letter inside a plain '...' or "..." literal loses the backslash (e.g. '\ell' -> 'ell') */
for (const f of contentFiles.concat(srcs.filter((s) => s.includes('/widgets/')))) {
  let src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  src = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/`(?:[^`\\]|\\[\s\S])*`/g, '``');
  for (const m of src.matchAll(/(['"])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) {
    const body = m[2];
    const bad = [...body.matchAll(/\\(.)/g)].filter((e) => /[a-zA-Z]/.test(e[1]) && !(e[1] === 'n' && !/[a-zA-Z]/.test(body[e.index + 2] || '')) && !/[ux]/.test(e[1]));
    if (bad.length) errors.push(`${f}: plain string literal with TeX-like escape (use R\`...\` or \\\\): ${m[0].slice(0, 80)}`);
  }
}

/* widget names defined in widget files */
const widgetNames = new Set();
srcs.filter((s) => s.includes('/widgets/')).forEach((s) => {
  const t = fs.readFileSync(path.join(ROOT, s), 'utf8');
  for (const m of t.matchAll(/Course\.widget\(\s*['"]([\w-]+)['"]/g)) widgetNames.add(m[1]);
});

let nTex = 0;
function checkTex(t, where, display) {
  nTex++;
  const w = [];
  try {
    katex.renderToString(t, { displayMode: !!display, throwOnError: true, trust: (c) => c.command === '\\htmlData', strict: (code, msg) => { if (code !== 'htmlExtension') w.push(code + ': ' + msg); return 'ignore'; } });
  } catch (e) { errors.push(`${where}: KaTeX error: ${e.message}\n      tex: ${t.slice(0, 200)}`); return; }
  w.forEach((x) => warns.push(`${where}: ${x}  [${t.slice(0, 80)}]`));
}
function ctrl(s, where) {
  if (typeof s !== 'string') return;
  if (/[\f\t\b\v\r\u0007]/.test(s)) errors.push(`${where}: control character in string (use R\`...\` for TeX): ${JSON.stringify(s.slice(0, 80))}`);
}
/* text markup: extract math, check balance */
function checkText(s, where) {
  if (s == null) return;
  if (typeof s !== 'string') { errors.push(`${where}: expected string, got ${typeof s}`); return; }
  ctrl(s, where);
  let t = s.replace(/\\\$/g, '');
  t = t.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => (checkTex(m, where, true), ' '));
  t = t.replace(/\$([^$]+?)\$/g, (_, m) => (checkTex(m, where, false), ' '));
  if (t.includes('$')) errors.push(`${where}: unbalanced $ in text: ${s.slice(0, 120)}`);
  if ((t.match(/\*\*/g) || []).length % 2) errors.push(`${where}: unbalanced ** : ${s.slice(0, 100)}`);
  if ((t.match(/\[\[/g) || []).length !== (t.match(/\]\]/g) || []).length) errors.push(`${where}: unbalanced [[ ]] : ${s.slice(0, 100)}`);
  if (/\[\[[^\]|]*\]\]/.test(t)) errors.push(`${where}: term markup without |English: ${s.slice(0, 100)}`);
}

const targets = C.targets();
const stats = [];
function checkQ(b, where) {
  checkText(b.q, where + ' q');
  checkText(b.e, where + ' e');
  if (!b.e) warns.push(`${where}: question without explanation`);
  if (b.qt === 'mc' || b.qt === 'ms') {
    if (!Array.isArray(b.o) || b.o.length < 2) errors.push(`${where}: options missing`);
    else b.o.forEach((o, i) => checkText(o, `${where} o${i}`));
    if (b.qt === 'mc' && !(Number.isInteger(b.a) && b.a >= 0 && b.a < b.o.length)) errors.push(`${where}: bad answer index ${b.a}`);
    if (b.qt === 'ms' && !(Array.isArray(b.a) && b.a.length && b.a.every((x) => Number.isInteger(x) && x >= 0 && x < b.o.length))) errors.push(`${where}: bad MS answer ${JSON.stringify(b.a)}`);
    if (b.o && new Set(b.o).size !== b.o.length) errors.push(`${where}: duplicate options`);
    if (b.e && /选项\s*[A-F]|[（(][A-F][)）]|\b[A-D] 项/.test(b.e)) warns.push(`${where}: explanation refers to option letter (options are shuffled)`);
  } else if (b.qt === 'num') {
    if (typeof b.a !== 'number' || !isFinite(b.a)) errors.push(`${where}: numeric answer not a finite number`);
    checkText(b.unit, where + ' unit');
  } else errors.push(`${where}: unknown question type ${b.qt}`);
  (b.t || []).forEach((t) => { if (!targets[t]) errors.push(`${where}: unknown target ${t}`); });
  if (!b.t || !b.t.length) {
    if (b.ctx.kind !== 'diag') errors.push(`${where}: question has no target`);
  }
}
function checkBlocks(blocks, where, st) {
  (blocks || []).forEach((b, i) => {
    const w = `${where} #${i}(${b.type})`;
    switch (b.type) {
      case 'text': case 'h': checkText(b.src, w); break;
      case 'eq': ctrl(b.tex, w); checkTex(b.tex, w, true); ctrl(b.say, w); checkText(b.note, w); break;
      case 'note': checkText(b.src, w); if (!['key', 'say', 'trap', 'paper', 'eng'].includes(b.kind)) errors.push(`${w}: bad note kind ${b.kind}`); break;
      case 'table': (b.head || []).forEach((c) => checkText(c, w)); b.rows.forEach((r) => r.forEach((c) => checkText(c, w))); break;
      case 'q': checkQ(b, w); st.q++; break;
      case 'derive':
        st.der++;
        checkText(b.title, w); checkText(b.goal, w); checkText(b.end, w);
        b.steps.forEach(([t, why], j) => { if (t) { ctrl(t, w); checkTex(t, `${w} step${j + 1}`, true); } checkText(why, `${w} step${j + 1}`); });
        break;
      case 'dissect': {
        st.dx++;
        ctrl(b.tex, w);
        let p;
        try { p = C.prepDissect(b.tex); } catch (e) { errors.push(`${w}: ${e.message}`); break; }
        checkTex(p.tex, w, true);
        const marked = Object.keys(p.snippets), given = Object.keys(b.parts || {});
        marked.filter((k) => !given.includes(k)).forEach((k) => errors.push(`${w}: marker ${k} has no part entry`));
        given.filter((k) => !marked.includes(k)).forEach((k) => errors.push(`${w}: part ${k} has no marker in tex`));
        marked.forEach((k) => checkTex(p.snippets[k], `${w} snippet ${k}`, false));
        given.forEach((k) => {
          const a = b.parts[k];
          if (!Array.isArray(a) || a.length !== 4) errors.push(`${w}: part ${k} must be [what, type, say, does]`);
          else { checkText(a[0], `${w} ${k}.what`); checkText(a[1], `${w} ${k}.type`); ctrl(a[2], w); if (/[$\\]/.test(a[2])) warns.push(`${w} ${k}.say contains TeX: ${a[2]}`); checkText(a[3], `${w} ${k}.does`); }
        });
        checkText(b.gist, w); checkText(b.cite, w); ctrl(b.say, w);
        break;
      }
      case 'widget': st.wg++; if (!widgetNames.has(b.name)) errors.push(`${w}: widget '${b.name}' not defined in any widget file`); break;
      case 'cite': checkText(b.where, w); break;
      default: errors.push(`${w}: unknown block type`);
    }
  });
}

C.modules.forEach((m) => {
  const st = { id: m.id, title: m.title, units: m.units.length, q: 0, cp: m.checkpoint.length, dx: 0, der: 0, wg: 0, targets: (m.targets || []).length };
  (m.targets || []).forEach((t) => checkText(t.text, `${m.id} target ${t.id}`));
  checkText(m.intro, m.id + ' intro');
  m.units.forEach((u) => {
    (u.t || []).forEach((t) => { if (!targets[t]) errors.push(`${u.id}: unknown target ${t}`); });
    checkBlocks(u.blocks, `unit ${u.id}`, st);
  });
  m.checkpoint.forEach((b, i) => { checkQ(b, `${m.id} checkpoint ${i + 1}`); });
  /* every target must be tested by the checkpoint */
  (m.targets || []).forEach((t) => { if (!m.checkpoint.some((b) => (b.t || []).includes(t.id))) errors.push(`${m.id}: target ${t.id} not covered by checkpoint`); });
  stats.push(st);
});
C.notationList.forEach((n, i) => {
  const w = `notation #${i} (${n.name})`;
  ctrl(n.sym, w); checkTex(n.sym, w, false);
  if (n.src) ctrl(n.src, w);
  ['name', 'mean', 'use', 'warn'].forEach((k) => checkText(n[k], `${w}.${k}`));
  if (!n.cat) errors.push(`${w}: missing cat`);
});
C.diagItems.forEach((b, i) => { checkQ(b, `diag ${i + 1}`); if (!b.m || !C.modules.find((m) => m.id === b.m)) errors.push(`diag ${i + 1}: missing/unknown module tag m`); });
if (C.examDef) { checkText(C.examDef.intro, 'exam intro'); C.examDef.items.forEach((b, i) => checkQ(b, `exam ${i + 1}`)); }
checkText(C.plan, 'plan');

/* report */
const pad = (s, n) => String(s).padEnd(n);
console.log('\n' + pad('module', 6) + pad('units', 7) + pad('quiz', 6) + pad('cp', 5) + pad('dissect', 9) + pad('derive', 8) + pad('widget', 8) + 'targets  title');
stats.forEach((s) => console.log(pad(s.id, 6) + pad(s.units, 7) + pad(s.q, 6) + pad(s.cp, 5) + pad(s.dx, 9) + pad(s.der, 8) + pad(s.wg, 8) + pad(s.targets, 9) + s.title));
const tot = stats.reduce((a, s) => { for (const k of ['units', 'q', 'cp', 'dx', 'der', 'wg', 'targets']) a[k] = (a[k] || 0) + s[k]; return a; }, {});
console.log(pad('TOTAL', 6) + pad(tot.units, 7) + pad(tot.q, 6) + pad(tot.cp, 5) + pad(tot.dx, 9) + pad(tot.der, 8) + pad(tot.wg, 8) + tot.targets);
console.log(`notation entries: ${C.notationList.length} · diagnostic: ${C.diagItems.length} · exam: ${C.examDef ? C.examDef.items.length : 0} · widgets defined: ${widgetNames.size} · TeX fragments rendered: ${nTex}`);
if (warns.length && !quiet) { console.log(`\nWARNINGS (${warns.length}):`); warns.forEach((w) => console.log('  - ' + w)); }
if (errors.length) { console.log(`\nERRORS (${errors.length}):`); errors.forEach((e) => console.log('  - ' + e)); process.exit(1); }
console.log(`\nOK: 0 errors, ${warns.length} warnings`);
