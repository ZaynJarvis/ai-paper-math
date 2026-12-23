/* Widget toolkit: controls, responsive HiDPI canvas, plotting helpers, seeded RNG, small linear algebra.
 * A widget is registered with Course.widget(name, (root, opts, W) => {...}). */
(function () {
  'use strict';
  const C = window.Course;
  const { el, tex, inline } = C.ui;
  const W = (C.W = { el, tex, inline });

  W.css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  W.colors = () => ({
    fg: W.css('--fg'), muted: W.css('--muted'), faint: W.css('--faint'), line: W.css('--line'), bg: W.css('--bg-wg'),
    c1: W.css('--c1'), c2: W.css('--c2'), c3: W.css('--c3'), c4: W.css('--c4'), c5: W.css('--c5'),
    ok: W.css('--ok'), bad: W.css('--bad'), hl: W.css('--hl'),
  });
  W.alpha = (col, a) => {
    if (col.startsWith('#')) {
      let h = col.slice(1);
      if (h.length === 3) h = h.split('').map((x) => x + x).join('');
      const n = parseInt(h, 16);
      return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    return col;
  };

  /* Layout: a widget = optional title, controls row, canvas, readout */
  W.frame = (root, title) => {
    if (title) root.append(el('div', { class: 'wg-h', html: inline(title) }));
    const body = el('div', { class: 'wg-b' });
    root.append(body);
    return body;
  };
  W.controls = (parent) => { const c = el('div', { class: 'wg-ctl' }); parent.append(c); return c; };
  W.readout = (parent, cls) => { const r = el('div', { class: 'wg-out ' + (cls || '') }); parent.append(r); return r; };
  W.caption = (parent, md) => { parent.append(el('div', { class: 'wg-cap', html: C.ui.md(md) })); };

  /* slider: label may contain $tex$ */
  W.slider = (parent, o) => {
    const id = 'w' + Math.random().toString(36).slice(2, 8);
    const input = el('input', { type: 'range', id, min: o.min, max: o.max, step: o.step || 'any', value: o.value });
    const val = el('output', { for: id, class: 'wg-v' });
    const fmt = o.fmt || ((v) => (Math.abs(v) >= 100 ? v.toFixed(0) : (+v.toFixed(2)).toString()));
    const show = () => (val.textContent = fmt(+input.value));
    const wrap = el('label', { class: 'wg-s', for: id }, el('span', { class: 'wg-l', html: inline(o.label) }), input, val);
    input.addEventListener('input', () => { show(); o.oninput && o.oninput(+input.value); });
    show();
    parent.append(wrap);
    return { input, get value() { return +input.value; }, set(v) { input.value = v; show(); }, wrap };
  };
  W.select = (parent, o) => {
    const s = el('select', { 'aria-label': o.aria || o.label.replace(/\$/g, '') });
    o.options.forEach(([v, label]) => s.append(el('option', { value: v, text: label })));
    s.value = o.value;
    s.addEventListener('change', () => o.onchange && o.onchange(s.value));
    parent.append(el('label', { class: 'wg-s wg-sel' }, el('span', { class: 'wg-l', html: inline(o.label) }), s));
    return s;
  };
  W.buttons = (parent, list) => {
    const box = el('div', { class: 'wg-btns' });
    list.forEach(([label, fn, cls]) => box.append(el('button', { type: 'button', class: 'btn sm ' + (cls || 'ghost'), html: inline(label), onclick: fn })));
    parent.append(box);
    return box;
  };
  /* segmented toggle */
  W.seg = (parent, o) => {
    const box = el('div', { class: 'wg-seg', role: 'radiogroup', 'aria-label': o.aria || '' });
    let cur = o.value;
    const btns = o.options.map(([v, label]) => {
      const b = el('button', { type: 'button', class: 'seg' + (v === cur ? ' on' : ''), html: inline(label), role: 'radio', 'aria-checked': v === cur });
      b.onclick = () => { cur = v; btns.forEach((x, i) => { const on = o.options[i][0] === v; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); o.onchange && o.onchange(v); };
      box.append(b);
      return b;
    });
    parent.append(box);
    return { get value() { return cur; } };
  };

  /* Responsive canvas. draw(ctx, w, h) in CSS pixels. aspect = h/w; maxH caps height. */
  W.canvas = (parent, o) => {
    const cv = el('canvas', { class: 'wg-cv', role: 'img', 'aria-label': o.aria || 'interactive figure' });
    parent.append(cv);
    const ctx = cv.getContext('2d');
    let w = 0, h = 0;
    const api = { cv, ctx, get w() { return w; }, get h() { return h; } };
    function size() {
      const pw = Math.max(200, Math.floor(parent.clientWidth || 600));
      w = Math.min(pw, o.maxW || 10000);
      h = Math.round(Math.min(o.maxH || 10000, Math.max(o.minH || 0, w * (o.aspect || 0.6))));
      const dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    api.redraw = () => { if (!w) size(); ctx.clearRect(0, 0, w, h); o.draw(ctx, w, h); };
    size();
    let lastW = parent.clientWidth;
    const ro = new ResizeObserver(() => { if (parent.clientWidth !== lastW) { lastW = parent.clientWidth; size(); api.redraw(); } });
    ro.observe(parent);
    document.addEventListener('themechange', () => api.redraw());
    /* pointer: o.onpointer(type, x, y, e) with CSS-pixel coords; returns true to capture */
    if (o.onpointer) {
      let dragging = false;
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      cv.addEventListener('pointerdown', (e) => { const [x, y] = pos(e); if (o.onpointer('down', x, y, e)) { dragging = true; cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
      cv.addEventListener('pointermove', (e) => { const [x, y] = pos(e); o.onpointer(dragging ? 'drag' : 'hover', x, y, e); });
      const up = (e) => { if (dragging) { dragging = false; const [x, y] = pos(e); o.onpointer('up', x, y, e); } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.style.touchAction = o.touchAction || 'none';
    }
    return api;
  };

  /* Linear scale */
  W.scale = (d0, d1, r0, r1) => { const f = (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0); f.inv = (p) => d0 + ((p - r0) / (r1 - r0)) * (d1 - d0); return f; };

  /* Draw a 2-D plot frame; returns {sx, sy, box}. o: {x:[x0,x1], y:[y0,y1], pad:{l,r,t,b}, xticks, yticks, grid, xlabel, ylabel} */
  W.axes = (ctx, w, h, o) => {
    const c = W.colors();
    const pad = Object.assign({ l: 36, r: 10, t: 10, b: 24 }, o.pad || {});
    const box = { l: pad.l, t: pad.t, r: w - pad.r, b: h - pad.b };
    const sx = W.scale(o.x[0], o.x[1], box.l, box.r), sy = W.scale(o.y[0], o.y[1], box.b, box.t);
    ctx.save();
    ctx.font = '11px ui-sans-serif, -apple-system, system-ui, sans-serif';
    ctx.fillStyle = c.muted; ctx.strokeStyle = c.line; ctx.lineWidth = 1;
    const fmt = o.fmt || ((v) => +v.toFixed(2));
    (o.xticks || []).forEach((v) => {
      const X = Math.round(sx(v)) + 0.5;
      if (o.grid) { ctx.beginPath(); ctx.moveTo(X, box.t); ctx.lineTo(X, box.b); ctx.stroke(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(fmt(v), X, box.b + 5);
    });
    (o.yticks || []).forEach((v) => {
      const Y = Math.round(sy(v)) + 0.5;
      if (o.grid) { ctx.beginPath(); ctx.moveTo(box.l, Y); ctx.lineTo(box.r, Y); ctx.stroke(); }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(fmt(v), box.l - 5, Y);
    });
    ctx.strokeStyle = c.muted;
    ctx.beginPath();
    const y0 = o.y[0] <= 0 && o.y[1] >= 0 && o.zeroAxis !== false ? Math.round(sy(0)) + 0.5 : box.b + 0.5;
    ctx.moveTo(box.l, y0); ctx.lineTo(box.r, y0);
    if (o.yaxis !== false) { ctx.moveTo(box.l + 0.5, box.t); ctx.lineTo(box.l + 0.5, box.b); }
    ctx.stroke();
    if (o.xlabel) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(o.xlabel, box.r, y0 - 3); }
    if (o.ylabel) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(o.ylabel, box.l + 4, box.t); }
    ctx.restore();
    return { sx, sy, box };
  };
  /* Plot y=f(x) over [a,b] */
  W.curve = (ctx, sx, sy, f, a, b, o) => {
    o = o || {};
    const n = o.n || 300;
    ctx.save();
    ctx.strokeStyle = o.color; ctx.lineWidth = o.width || 2;
    if (o.dash) ctx.setLineDash(o.dash);
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n, y = f(x);
      if (!isFinite(y)) { started = false; continue; }
      const X = sx(x), Y = sy(y);
      if (!started) { ctx.moveTo(X, Y); started = true; } else ctx.lineTo(X, Y);
    }
    ctx.stroke();
    if (o.fill) { ctx.lineTo(sx(b), sy(0)); ctx.lineTo(sx(a), sy(0)); ctx.closePath(); ctx.fillStyle = o.fill; ctx.fill(); }
    ctx.restore();
  };
  W.arrow = (ctx, x0, y0, x1, y1, color, width) => {
    const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), hs = Math.min(10, L * 0.35);
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = width || 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(a) * hs * 0.6, y1 - Math.sin(a) * hs * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - hs * Math.cos(a - 0.4), y1 - hs * Math.sin(a - 0.4));
    ctx.lineTo(x1 - hs * Math.cos(a + 0.4), y1 - hs * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  W.text = (ctx, s, x, y, o) => {
    o = o || {};
    ctx.save();
    ctx.font = (o.bold ? '600 ' : '') + (o.size || 12) + 'px ' + (o.serif ? 'KaTeX_Math, "Times New Roman", serif' : 'ui-sans-serif, -apple-system, system-ui, sans-serif');
    ctx.fillStyle = o.color || W.colors().fg;
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'middle';
    ctx.fillText(s, x, y);
    ctx.restore();
  };
  W.dot = (ctx, x, y, r, color, stroke) => {
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.restore();
  };

  /* Seeded RNG (mulberry32) + standard normal (Box–Muller) */
  W.rng = (seed) => {
    let a = seed >>> 0 || 1;
    const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let spare = null;
    const n = () => { if (spare != null) { const s = spare; spare = null; return s; } let x, y; do { x = u(); } while (x === 0); y = u(); const r = Math.sqrt(-2 * Math.log(x)); spare = r * Math.sin(2 * Math.PI * y); return r * Math.cos(2 * Math.PI * y); };
    return { u, n };
  };

  /* Numerics */
  W.softmax = (z, T) => { T = T || 1; const m = Math.max(...z); const e = z.map((v) => Math.exp((v - m) / T)); const s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
  W.logsumexp = (z) => { const m = Math.max(...z); return m + Math.log(z.reduce((a, v) => a + Math.exp(v - m), 0)); };
  W.fmt = (x, d) => { d = d == null ? 3 : d; if (!isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : 'NaN'; const s = (+x.toFixed(d)).toString(); return s.replace('-', '−'); };
  W.normpdf = (x, mu, s) => Math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

  /* One-sided Jacobi SVD of an m×n matrix A (array of rows). Returns {U (m×n), S (n), V (n×n)}, sorted desc. */
  W.svd = (A) => {
    const m = A.length, n = A[0].length;
    const U = A.map((r) => r.slice());
    const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0;
      for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        let a = 0, b = 0, c = 0;
        for (let i = 0; i < m; i++) { a += U[i][p] * U[i][p]; b += U[i][q] * U[i][q]; c += U[i][p] * U[i][q]; }
        if (Math.abs(c) <= 1e-15 * Math.sqrt(a * b) || c === 0) continue;
        off = Math.max(off, Math.abs(c) / Math.sqrt(a * b));
        const zeta = (b - a) / (2 * c);
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const cs = 1 / Math.sqrt(1 + t * t), sn = cs * t;
        for (let i = 0; i < m; i++) { const x = U[i][p], y = U[i][q]; U[i][p] = cs * x - sn * y; U[i][q] = sn * x + cs * y; }
        for (let i = 0; i < n; i++) { const x = V[i][p], y = V[i][q]; V[i][p] = cs * x - sn * y; V[i][q] = sn * x + cs * y; }
      }
      if (off < 1e-12) break;
    }
    const S = [];
    for (let j = 0; j < n; j++) {
      let s = 0; for (let i = 0; i < m; i++) s += U[i][j] * U[i][j];
      s = Math.sqrt(s); S.push(s);
      if (s > 1e-14) for (let i = 0; i < m; i++) U[i][j] /= s;
    }
    const idx = [...Array(n).keys()].sort((i, j) => S[j] - S[i]);
    return { U: U.map((r) => idx.map((j) => r[j])), S: idx.map((j) => S[j]), V: V.map((r) => idx.map((j) => r[j])) };
  };
  /* Symmetric 2x2 eigen: [[a,b],[b,d]] -> {vals:[l1>=l2], vecs:[[x,y],[x,y]]} */
  W.eigSym2 = (a, b, d) => {
    const tr = a + d, det = a * d - b * b, disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
    const l1 = tr / 2 + disc, l2 = tr / 2 - disc;
    let v1 = Math.abs(b) > 1e-12 ? [l1 - d, b] : a >= d ? [1, 0] : [0, 1];
    const nv = Math.hypot(...v1); v1 = [v1[0] / nv, v1[1] / nv];
    return { vals: [l1, l2], vecs: [v1, [-v1[1], v1[0]]] };
  };
})();
