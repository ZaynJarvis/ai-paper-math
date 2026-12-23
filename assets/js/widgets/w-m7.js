/* Widgets for module 7 (math of LLMs). */
(function () {
  'use strict';
  const C = window.Course;
  const entropy = (p) => p.reduce((a, x) => (x > 0 ? a - x * Math.log(x) : a), 0);
  const fmtBig = (x) => {
    const a = Math.abs(x);
    if (a >= 1e12) return (x / 1e12).toFixed(2) + ' T';
    if (a >= 1e9) return (x / 1e9).toFixed(2) + ' B';
    if (a >= 1e6) return (x / 1e6).toFixed(2) + ' M';
    if (a >= 1e3) return (x / 1e3).toFixed(1) + ' K';
    return String(Math.round(x));
  };
  const sci = (x) => { const e = Math.floor(Math.log10(x)); return (x / 10 ** e).toFixed(2) + '\\times 10^{' + e + '}'; };
  const kv = (k, v) => '<span><span class="k">' + k + '</span> ' + v + '</span>';

  /* ---------------- sampler: temperature + top-k + top-p ---------------- */
  Course.widget('sampler', (root, o, W) => {
    const body = W.frame(root, o.title || '温度、top-k、top-p 如何改写下一个 token 的分布');
    const toks = o.tokens || ['the', 'a', 'cat', 'dog', 'sat', 'ran', 'xyz'];
    const z = (o.logits || [2.2, 1.6, 1.1, 0.7, 0.2, -0.4, -1.5]).slice();
    const n = toks.length;
    const ctl = W.controls(body);
    let T = 1, K = n, P = 1;
    W.slider(ctl, { label: '温度 $T$', min: 0.1, max: 3, step: 0.05, value: T, oninput: (v) => { T = v; draw(); } });
    W.slider(ctl, { label: 'top-$k$', min: 1, max: n, step: 1, value: K, fmt: (v) => String(v), oninput: (v) => { K = v; draw(); } });
    W.slider(ctl, { label: 'top-$p$', min: 0.05, max: 1, step: 0.01, value: P, oninput: (v) => { P = v; draw(); } });
    const LO = -3, HI = 4;
    let geo = null, drag = -1;
    const cv = W.canvas(body, {
      aspect: 0.56, minH: 300, maxH: 400, draw: paint, aria: 'logits 与采样分布柱状图',
      onpointer: (type, x, y) => {
        if (!geo) return false;
        if (type === 'down') {
          if (y < geo.top0 || y > geo.top1) return false;
          drag = Math.floor((x - geo.l) / geo.cw);
          if (drag < 0 || drag >= n) { drag = -1; return false; }
        }
        if ((type === 'down' || type === 'drag') && drag >= 0) {
          const v = LO + ((geo.top1 - y) / (geo.top1 - geo.top0)) * (HI - LO);
          z[drag] = Math.round(Math.max(LO, Math.min(HI, v)) * 10) / 10;
          draw();
          return true;
        }
        if (type === 'up') drag = -1;
        return false;
      },
    });
    const out = W.readout(body);
    function compute() {
      const pT = W.softmax(z, T);
      const idx = [...Array(n).keys()].sort((a, b) => pT[b] - pT[a]);
      const keep = new Set(idx.slice(0, K));
      // top-p on the top-k-renormalised distribution (temperature -> top-k -> top-p)
      const mk = idx.filter((i) => keep.has(i)).reduce((a, i) => a + pT[i], 0);
      let cum = 0;
      const keepP = new Set();
      for (const i of idx) {
        if (!keep.has(i)) continue;
        keepP.add(i);
        cum += pT[i] / mk;
        if (cum >= P - 1e-12) break;
      }
      const mass = [...keepP].reduce((a, i) => a + pT[i], 0);
      const fin = pT.map((p, i) => (keepP.has(i) ? p / mass : 0));
      return { pT, fin, kept: keepP.size, mass };
    }
    function paint(ctx, w, h) {
      const col = W.colors();
      const r = compute();
      const l = 44, rr = 8, cw = (w - l - rr) / n;
      const top0 = 18, top1 = h * 0.40, bot0 = h * 0.52, bot1 = h - 34;
      geo = { l, cw, top0, top1 };
      const sl = W.scale(LO, HI, top1, top0), sp = W.scale(0, 1, bot1, bot0);
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      // axes labels
      W.text(ctx, 'logit z（可拖动）', l, 8, { color: col.muted, size: 11 });
      W.text(ctx, '概率', l, bot0 - 10, { color: col.muted, size: 11 });
      ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      [[sl(0), '0'], [sl(HI), String(HI)], [sl(LO), String(LO)]].forEach(([Y, s]) => { ctx.beginPath(); ctx.moveTo(l, Y + 0.5); ctx.lineTo(w - rr, Y + 0.5); ctx.stroke(); W.text(ctx, s, l - 6, Y, { color: col.muted, size: 10, align: 'right' }); });
      [[sp(0), '0'], [sp(0.5), '.5'], [sp(1), '1']].forEach(([Y, s]) => { ctx.beginPath(); ctx.moveTo(l, Y + 0.5); ctx.lineTo(w - rr, Y + 0.5); ctx.stroke(); W.text(ctx, s, l - 6, Y, { color: col.muted, size: 10, align: 'right' }); });
      for (let i = 0; i < n; i++) {
        const x0 = l + i * cw + cw * 0.18, bw = cw * 0.64;
        // logit bar from 0
        const y0 = sl(0), y1 = sl(z[i]);
        ctx.fillStyle = W.alpha(col.c4, 0.75);
        ctx.fillRect(x0, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0)));
        W.text(ctx, W.fmt(z[i], 1), x0 + bw / 2, z[i] >= 0 ? y1 - 7 : y1 + 8, { color: col.fg, size: 10, align: 'center' });
        // base p(T) outline, final filled
        const yb = sp(r.pT[i]), yf = sp(r.fin[i]);
        ctx.fillStyle = r.fin[i] > 0 ? col.c1 : 'transparent';
        if (r.fin[i] > 0) ctx.fillRect(x0, yf, bw, bot1 - yf);
        ctx.strokeStyle = col.muted; ctx.setLineDash([3, 3]);
        ctx.strokeRect(x0 + 0.5, yb + 0.5, bw - 1, bot1 - yb);
        ctx.setLineDash([]);
        W.text(ctx, r.fin[i] > 0 ? W.fmt(r.fin[i], 2) : '0', x0 + bw / 2, Math.min(yf, yb) - 7, { color: r.fin[i] > 0 ? col.fg : col.faint, size: 10, align: 'center' });
        W.text(ctx, toks[i], x0 + bw / 2, bot1 + 14, { color: r.fin[i] > 0 ? col.fg : col.faint, size: 12, align: 'center' });
      }
      out.innerHTML = '<div class="row">' + [
        kv('保留', r.kept + ' / ' + n + ' 个 token'),
        kv('被保留的原始质量', W.tex("p' = " + W.fmt(r.mass, 3))),
        kv('熵', W.tex('H_{T} = ' + W.fmt(entropy(r.pT), 3)) + ' → ' + W.tex('H_{\\text{final}} = ' + W.fmt(entropy(r.fin), 3)) + ' nats'),
        kv('均匀分布上界', W.tex('\\ln ' + n + ' = ' + W.fmt(Math.log(n), 3))),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '虚线框 = 只加温度后的 $\\mathrm{softmax}(z/T)$；实心 = 再经 top-$k$、top-$p$ 截断并重新归一化后真正用来采样的分布。顺序：温度 → top-$k$ → top-$p$（常见实现的顺序）。拖动 logit 柱：概率只由 logit 的**差**决定（$p_i/p_j=e^{(z_i-z_j)/T}$）。');
  });

  /* ---------------- attention heatmap: scaling and causal mask ---------------- */
  Course.widget('attn-scale', (root, o, W) => {
    const body = W.frame(root, o.title || '为什么除以 $\\sqrt{d_k}$：随机 $q,k$ 下的注意力矩阵');
    const toks = ['The', 'cat', 'sat', 'on', 'the', 'mat'];
    const n = toks.length;
    const ctl = W.controls(body);
    let lg = 4, scaled = true, causal = false, seed = 7;
    W.slider(ctl, { label: '$d_k = 2^{j}$', min: 1, max: 10, step: 1, value: lg, fmt: (v) => String(2 ** v), oninput: (v) => { lg = v; draw(); } });
    W.seg(ctl, { options: [[1, '$\\div\\sqrt{d_k}$'], [0, '不缩放']], value: 1, onchange: (v) => { scaled = !!v; draw(); } });
    W.seg(ctl, { options: [[0, '双向'], [1, '因果 mask']], value: 0, onchange: (v) => { causal = !!v; draw(); } });
    W.buttons(ctl, [['重新采样', () => { seed++; draw(); }]]);
    const cv = W.canvas(body, { aspect: 0.62, minH: 280, maxH: 380, draw: paint, aria: '注意力权重热图' });
    const out = W.readout(body);
    function sample() {
      const dk = 2 ** lg, rng = W.rng(seed * 1000 + lg);
      const Q = toks.map(() => Array.from({ length: dk }, () => rng.n()));
      const K = toks.map(() => Array.from({ length: dk }, () => rng.n()));
      const S = Q.map((q) => K.map((k) => q.reduce((a, x, i) => a + x * k[i], 0)));
      // empirical variance of q·k over many fresh pairs
      const r2 = W.rng(99 + lg); let s1 = 0, s2 = 0; const M = 3000;
      for (let t = 0; t < M; t++) { let d = 0; for (let i = 0; i < dk; i++) d += r2.n() * r2.n(); s1 += d; s2 += d * d; }
      const varEmp = s2 / M - (s1 / M) ** 2;
      return { dk, S, varEmp };
    }
    function paint(ctx, w, h) {
      const col = W.colors();
      const { dk, S, varEmp } = sample();
      const c = scaled ? 1 / Math.sqrt(dk) : 1;
      const A = S.map((row, i) => {
        const zz = row.map((s, j) => (causal && j > i ? -Infinity : s * c));
        const m = Math.max(...zz.filter(isFinite));
        const e = zz.map((v) => (isFinite(v) ? Math.exp(v - m) : 0));
        const sum = e.reduce((a, b) => a + b, 0);
        return e.map((v) => v / sum);
      });
      const lab = 44, top = 22, size = Math.min((w - lab - 10) / n, (h - top - 10) / n);
      const x0 = lab + Math.max(0, (w - lab - 10 - size * n) / 2);
      toks.forEach((t, j) => W.text(ctx, t, x0 + (j + 0.5) * size, top - 10, { color: col.muted, size: 11, align: 'center' }));
      toks.forEach((t, i) => W.text(ctx, t, x0 - 6, top + (i + 0.5) * size, { color: col.muted, size: 11, align: 'right' }));
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const X = x0 + j * size, Y = top + i * size;
        if (causal && j > i) {
          ctx.fillStyle = W.alpha(col.faint, 0.12); ctx.fillRect(X + 1, Y + 1, size - 2, size - 2);
          W.text(ctx, '−∞', X + size / 2, Y + size / 2, { color: col.faint, size: 11, align: 'center' });
          continue;
        }
        ctx.fillStyle = col.bg; ctx.fillRect(X + 1, Y + 1, size - 2, size - 2);
        ctx.fillStyle = W.alpha(col.c1, 0.08 + 0.92 * A[i][j]); ctx.fillRect(X + 1, Y + 1, size - 2, size - 2);
        W.text(ctx, A[i][j].toFixed(2), X + size / 2, Y + size / 2, { color: A[i][j] > 0.55 ? '#fff' : col.fg, size: Math.max(9, Math.min(12, size / 4)), align: 'center' });
      }
      const rowMax = A.reduce((a, r) => a + Math.max(...r), 0) / n;
      const rowH = A.reduce((a, r) => a + entropy(r), 0) / n;
      out.innerHTML = '<div class="row">' + [
        kv('形状', W.tex(`Q,K\\in\\mathbb{R}^{${n}\\times ${dk}},\\ QK^\\top\\in\\mathbb{R}^{${n}\\times ${n}}`)),
        kv('打分方差', W.tex(`\\mathrm{Var}(q\\cdot k)\\approx ${W.fmt(varEmp, 1)}`) + '（理论 ' + W.tex('d_k=' + dk) + '）'),
        kv('缩放后方差', W.tex(scaled ? `\\approx ${W.fmt(varEmp / dk, 2)}` : `\\text{未缩放}`)),
        kv('平均行最大权重', W.fmt(rowMax, 2)),
        kv('平均行熵', W.fmt(rowH, 2) + ' / ' + W.tex('\\ln ' + n + '=' + W.fmt(Math.log(n), 2))),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '行 = query，列 = key，每行和为 1。$q,k$ 各分量独立 $\\mathcal{N}(0,1)$。关掉缩放再把 $d_k$ 调大：行几乎变成 one-hot（行熵 → 0），softmax 进入饱和区，梯度消失。');
  });

  /* ---------------- sinusoidal positional encoding ---------------- */
  Course.widget('pe-sin', (root, o, W) => {
    const body = W.frame(root, o.title || '正弦位置编码：热图与 $PE_p\\cdot PE_{p+k}$');
    const ctl = W.controls(body);
    let d = 64, p = 10;
    const N = 100;
    W.slider(ctl, { label: '$d_{\\text{model}}$', min: 16, max: 256, step: 16, value: d, fmt: (v) => String(v), oninput: (v) => { d = v; draw(); } });
    W.slider(ctl, { label: '起点 $p$', min: 0, max: 60, step: 1, value: p, fmt: (v) => String(v), oninput: (v) => { p = v; draw(); } });
    const PE = (pos, j) => { const i = Math.floor(j / 2); const a = pos / Math.pow(10000, (2 * i) / d); return j % 2 ? Math.cos(a) : Math.sin(a); };
    const dot = (a, b) => { let s = 0; for (let j = 0; j < d; j++) s += PE(a, j) * PE(b, j); return s; };
    const cv = W.canvas(body, { aspect: 0.75, minH: 340, maxH: 520, draw: paint, aria: '位置编码热图与点积曲线' });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const l = 34, r = 8, t = 16, hh = h * 0.5;
      const cwid = (w - l - r) / d, rh = (hh - t) / N;
      for (let pos = 0; pos < N; pos++) for (let j = 0; j < d; j++) {
        const v = PE(pos, j);
        ctx.fillStyle = W.alpha(v >= 0 ? col.c1 : col.c2, Math.abs(v));
        ctx.fillRect(l + j * cwid, t + pos * rh, Math.ceil(cwid), Math.ceil(rh));
      }
      ctx.strokeStyle = col.fg; ctx.lineWidth = 1;
      ctx.strokeRect(l, t + p * rh, w - l - r, rh);
      W.text(ctx, '维度 j →', w - r, 7, { color: col.muted, size: 10, align: 'right' });
      W.text(ctx, 'pos', 4, 7, { color: col.muted, size: 10 });
      [0, 50, 99].forEach((pos) => W.text(ctx, String(pos), l - 5, t + (pos + 0.5) * rh, { color: col.muted, size: 10, align: 'right' }));
      // dot-product curve
      const K = 60;
      const ys = [], ys0 = [];
      for (let k = 0; k <= K; k++) { ys.push(dot(p, p + k)); ys0.push(dot(0, k)); }
      const ax = W.axes(ctx, w, h, { x: [0, K], y: [-d / 4, d / 2], pad: { l, r, t: hh + 26, b: 22 }, xticks: [0, 20, 40, 60], yticks: [0, d / 2], grid: true, fmt: (v) => String(Math.round(v)) });
      W.text(ctx, '偏移 k', w - r, hh + 18, { color: col.muted, size: 10, align: 'right' });
      W.curve(ctx, ax.sx, ax.sy, (k) => ys0[Math.round(k)], 0, K, { color: col.c3, width: 4, n: K });
      W.curve(ctx, ax.sx, ax.sy, (k) => ys[Math.round(k)], 0, K, { color: col.c1, width: 1.6, n: K });
      W.text(ctx, '绿（粗）：p=0    蓝：p=' + p, w - r - 4, h - 32, { color: col.muted, size: 10, align: 'right' });
      const maxdiff = ys.reduce((a, v, k) => Math.max(a, Math.abs(v - ys0[k])), 0);
      out.innerHTML = '<div class="row">' + [
        kv('最短波长', W.tex('2\\pi\\approx 6.28')),
        kv('最长波长', W.tex(`2\\pi\\cdot 10000^{${d - 2}/${d}} \\approx ${W.fmt(2 * Math.PI * Math.pow(10000, (d - 2) / d), 0)}`)),
        kv('两条曲线最大差', W.fmt(maxdiff, 6)),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '上：$PE(pos, j)$，蓝正橙负；左侧（小 $j$）频率高、变化快。下：$PE_p\\cdot PE_{p+k}=\\sum_i\\cos(\\omega_i k)$——换任何起点 $p$，曲线完全重合：点积只依赖偏移 $k$。');
  });

  /* ---------------- RoPE: rotation, relative position ---------------- */
  Course.widget('rope', (root, o, W) => {
    const body = W.frame(root, o.title || 'RoPE：旋转后的打分只依赖 $m-n$');
    const ctl = W.controls(body);
    let m = 3, n = 1, th = 0.35;
    let q = [1.6, 0.4], k = [1.1, 1.0];
    const sm = W.slider(ctl, { label: 'query 位置 $m$', min: 0, max: 20, step: 1, value: m, fmt: (v) => String(v), oninput: (v) => { m = v; draw(); } });
    const sn = W.slider(ctl, { label: 'key 位置 $n$', min: 0, max: 20, step: 1, value: n, fmt: (v) => String(v), oninput: (v) => { n = v; draw(); } });
    W.slider(ctl, { label: '$\\theta$', min: 0.05, max: 1, step: 0.01, value: th, oninput: (v) => { th = v; draw(); } });
    W.buttons(ctl, [['$m, n$ 同时 +1', () => { if (m < 20 && n < 20) { m++; n++; sm.set(m); sn.set(n); draw(); } }], ['同时 −1', () => { if (m > 0 && n > 0) { m--; n--; sm.set(m); sn.set(n); draw(); } }]]);
    const rot = (v, a) => [Math.cos(a) * v[0] - Math.sin(a) * v[1], Math.sin(a) * v[0] + Math.cos(a) * v[1]];
    let G = null, dragV = null;
    const cv = W.canvas(body, {
      aspect: 0.55, minH: 300, maxH: 380, draw: paint, aria: 'RoPE 旋转示意',
      onpointer: (type, x, y) => {
        if (!G) return false;
        const vx = (x - G.cx) / G.sc, vy = (G.cy - y) / G.sc;
        if (type === 'down') {
          const dq = Math.hypot(vx - q[0], vy - q[1]), dk = Math.hypot(vx - k[0], vy - k[1]);
          if (x > G.split) return false;
          if (Math.min(dq, dk) > 0.35) return false;
          dragV = dq < dk ? q : k;
        }
        if ((type === 'down' || type === 'drag') && dragV) {
          const L = Math.hypot(vx, vy), cap = 2.2;
          dragV[0] = L > cap ? (vx * cap) / L : vx; dragV[1] = L > cap ? (vy * cap) / L : vy;
          draw(); return true;
        }
        if (type === 'up') dragV = null;
        return false;
      },
    });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const wide = w > 560;
      const split = wide ? w * 0.5 : w;
      const ph = wide ? h : h;
      const sc = Math.min(split, ph) / 5.2, cx = split / 2, cy = ph / 2;
      G = { cx, cy, sc, split: wide ? split : w };
      const X = (v) => cx + v[0] * sc, Y = (v) => cy - v[1] * sc;
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(cx - 2.4 * sc, cy); ctx.lineTo(cx + 2.4 * sc, cy); ctx.moveTo(cx, cy - 2.4 * sc); ctx.lineTo(cx, cy + 2.4 * sc); ctx.stroke();
      const qm = rot(q, m * th), kn = rot(k, n * th);
      W.arrow(ctx, cx, cy, X(q), Y(q), W.alpha(col.c1, 0.35), 2);
      W.arrow(ctx, cx, cy, X(k), Y(k), W.alpha(col.c2, 0.35), 2);
      W.arrow(ctx, cx, cy, X(qm), Y(qm), col.c1, 2.6);
      W.arrow(ctx, cx, cy, X(kn), Y(kn), col.c2, 2.6);
      W.dot(ctx, X(q), Y(q), 5, col.bg, W.alpha(col.c1, 0.6));
      W.dot(ctx, X(k), Y(k), 5, col.bg, W.alpha(col.c2, 0.6));
      W.text(ctx, 'Rₘq', X(qm) + 6, Y(qm) - 8, { color: col.c1, bold: true, size: 12 });
      W.text(ctx, 'Rₙk', X(kn) + 6, Y(kn) - 8, { color: col.c2, bold: true, size: 12 });
      W.text(ctx, '浅色：旋转前（可拖动）', 6, 10, { color: col.muted, size: 10 });
      // decay curve for d=64, q=k=ones
      if (wide) {
        const D = 64, Kmax = 200;
        const f = (dl) => { let s = 0; for (let i = 1; i <= D / 2; i++) s += 2 * Math.cos(dl * Math.pow(10000, (-2 * (i - 1)) / D)); return s / D; };
        const ax = W.axes(ctx, w, h, { x: [0, Kmax], y: [-0.4, 1], pad: { l: split + 34, r: 18, t: 26, b: 24 }, xticks: [0, 100, 200], yticks: [0, 0.5, 1], grid: true });
        W.curve(ctx, ax.sx, ax.sy, f, 0, Kmax, { color: col.c3, width: 1.6, n: 400 });
        const dl = Math.abs(n - m);
        W.dot(ctx, ax.sx(dl), ax.sy(f(dl)), 4, col.c5);
        W.text(ctx, 'd=64, q=k=1 时 q·R(Δ)k / d', split + 34, 12, { color: col.muted, size: 10 });
        W.text(ctx, '|m−n|', w - 18, h - 30, { color: col.muted, size: 10, align: 'right' });
      }
      const s1 = qm[0] * kn[0] + qm[1] * kn[1];
      const kr = rot(k, (n - m) * th);
      const s2 = q[0] * kr[0] + q[1] * kr[1];
      out.innerHTML = '<div class="row">' + [
        kv('', W.tex(`(R_m q)^\\top (R_n k) = ${W.fmt(s1, 4)}`)),
        kv('', W.tex(`q^\\top R_{n-m}\\,k = ${W.fmt(s2, 4)}`)),
        kv('', W.tex(`m-n = ${m - n}`)),
        kv('范数不变', W.tex(`\\|R_m q\\| = \\|q\\| = ${W.fmt(Math.hypot(...q), 3)}`)),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '一对维度（一个频率 $\\theta$）的二维视图。点“同时 +1”：两个向量都多转一个 $\\theta$，夹角不变，打分不变。右图（宽屏）：$d=64$、$\\theta_i=10000^{-2(i-1)/d}$ 时，全 1 向量的打分随相对距离振荡衰减。');
  });

  /* ---------------- parameter & FLOPs calculator ---------------- */
  Course.widget('tfcalc', (root, o, W) => {
    const body = W.frame(root, o.title || '参数量与训练算力估算');
    const ctl = W.controls(body);
    const ds = [256, 512, 768, 1024, 1280, 1600, 2048, 2560, 4096, 5120, 8192, 12288, 16384];
    let L = 12, di = 2, V = 50257, lgD = 10;
    const sL = W.slider(ctl, { label: '层数 $L$', min: 1, max: 128, step: 1, value: L, fmt: (v) => String(v), oninput: (v) => { L = v; draw(); } });
    const sd = W.slider(ctl, { label: '$d_{\\text{model}}$', min: 0, max: ds.length - 1, step: 1, value: di, fmt: (v) => String(ds[v]), oninput: (v) => { di = v; draw(); } });
    const sV = W.select(ctl, { label: '$|V|$', options: [[32000, '32000'], [50257, '50257'], [100277, '100277'], [128256, '128256']], value: V, onchange: (v) => { V = +v; draw(); } });
    const sD = W.slider(ctl, { label: '训练 token $D=10^{x}$', min: 9, max: 13.5, step: 0.1, value: lgD, fmt: (v) => '1e' + (+v).toFixed(1), oninput: (v) => { lgD = v; draw(); } });
    const preset = (l, d, v, lg) => () => { L = l; di = ds.indexOf(d); V = v; lgD = lg; sL.set(L); sd.set(di); sV.value = String(V); sD.set(lgD); draw(); };
    W.buttons(body, [['GPT-2 small', preset(12, 768, 50257, 10)], ['GPT-3 175B', preset(96, 12288, 50257, Math.log10(3e11))], ['$L{=}32,\\ d{=}4096$', preset(32, 4096, 32000, Math.log10(1e12))]]);
    const cv = W.canvas(body, { aspect: 0.16, minH: 70, maxH: 90, draw: paint, aria: '参数构成条形图' });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const d = ds[di];
      const attn = 4 * L * d * d, ffn = 8 * L * d * d, emb = V * d, N = attn + ffn + emb;
      const parts = [[attn, col.c1, '注意力 4Ld²'], [ffn, col.c2, 'FFN 8Ld²'], [emb, col.c3, '嵌入 |V|d']];
      let x = 0; const y = 8, bh = h - 34;
      parts.forEach(([v, c]) => { const ww = (v / N) * w; ctx.fillStyle = c; ctx.fillRect(x, y, Math.max(1, ww - 1), bh); x += ww; });
      let lx = 0;
      parts.forEach(([v, c, s]) => { W.text(ctx, '■ ' + s + ' ' + Math.round((100 * v) / N) + '%', lx, h - 12, { color: c, size: 11 }); lx += Math.min(w / 3, 150); });
      const D = 10 ** lgD, Cf = 6 * (attn + ffn) * D;
      out.innerHTML = '<div class="row">' + [
        kv('每层', W.tex(`12d^2 = \\text{${fmtBig(12 * d * d)}}`)),
        kv('非嵌入', W.tex(`N = 12Ld^2 = \\text{${fmtBig(attn + ffn)}}`)),
        kv('含嵌入（权重共享）', fmtBig(N)),
        kv('训练算力', W.tex(`C\\approx 6ND = ${sci(Cf)}`) + ' FLOPs'),
        kv('1 PFLOP/s 有效算力需', Cf / 1e15 / 86400 >= 1 ? W.fmt(Cf / 1e15 / 86400, 1) + ' 天' : W.fmt(Cf / 1e15 / 3600, 2) + ' 小时'),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '忽略偏置、LayerNorm 与位置嵌入（GPT-2 small：精确值 124,439,808，本估算 123.5M）。$6ND$ 用非嵌入参数 $N$（Kaplan et al. 2020 的约定），并忽略注意力打分的 $n^2$ 项。');
  });

  /* ---------------- LoRA shapes & parameter count ---------------- */
  Course.widget('lora', (root, o, W) => {
    const body = W.frame(root, o.title || 'LoRA：$\\Delta W = BA$ 的形状与参数量');
    const ctl = W.controls(body);
    const sizes = [256, 512, 768, 1024, 2048, 4096, 8192];
    let r = 8, di = 5, ki = 5, alpha = 16;
    W.slider(ctl, { label: '秩 $r$', min: 1, max: 64, step: 1, value: r, fmt: (v) => String(v), oninput: (v) => { r = v; draw(); } });
    W.slider(ctl, { label: '$d$（输出）', min: 0, max: sizes.length - 1, step: 1, value: di, fmt: (v) => String(sizes[v]), oninput: (v) => { di = v; draw(); } });
    W.slider(ctl, { label: '$k$（输入）', min: 0, max: sizes.length - 1, step: 1, value: ki, fmt: (v) => String(sizes[v]), oninput: (v) => { ki = v; draw(); } });
    W.slider(ctl, { label: '$\\alpha$', min: 1, max: 64, step: 1, value: alpha, fmt: (v) => String(v), oninput: (v) => { alpha = v; draw(); } });
    const cv = W.canvas(body, { aspect: 0.42, minH: 200, maxH: 280, draw: paint, aria: 'LoRA 矩阵形状' });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const d = sizes[di], k = sizes[ki];
      const avail = Math.min((w - 60) / 2.3, h - 52);
      const s = avail / Math.max(d, k);
      const Wd = d * s, Wk = k * s, rw = Math.max(3, r * s);
      const y0 = 22;
      let x = 10;
      ctx.fillStyle = W.alpha(col.faint, 0.25); ctx.fillRect(x, y0, Wk, Wd);
      ctx.strokeStyle = col.muted; ctx.strokeRect(x + 0.5, y0 + 0.5, Wk, Wd);
      W.text(ctx, 'W₀ (冻结)', x + Wk / 2, y0 + Wd / 2, { align: 'center', color: col.fg, size: 12, bold: true });
      W.text(ctx, d + '×' + k, x + Wk / 2, y0 - 8, { align: 'center', color: col.muted, size: 10 });
      x += Wk + 20;
      W.text(ctx, '+', x, y0 + Wd / 2, { size: 18, color: col.muted, align: 'center' });
      x += 16;
      ctx.fillStyle = col.c1; ctx.fillRect(x, y0, rw, Wd);
      W.text(ctx, 'B', x + rw / 2, y0 + Wd + 12, { align: 'center', color: col.c1, bold: true });
      W.text(ctx, d + '×' + r, x + rw / 2, y0 - 8, { align: 'center', color: col.muted, size: 10 });
      x += rw + 6;
      ctx.fillStyle = col.c2; ctx.fillRect(x, y0, Wk, rw);
      W.text(ctx, 'A  (' + r + '×' + k + ')', x + Wk / 2, y0 + rw + 12, { align: 'center', color: col.c2, bold: true, size: 11 });
      const full = d * k, lo = r * (d + k);
      out.innerHTML = '<div class="row">' + [
        kv('全量微调', W.tex(`dk = ${full.toLocaleString('en-US').replace(/,/g, '{,}')}`)),
        kv('LoRA', W.tex(`r(d+k) = ${lo.toLocaleString('en-US').replace(/,/g, '{,}')}`)),
        kv('比例', W.fmt((100 * lo) / full, 3) + '%'),
        kv('缩放', W.tex(`\\alpha/r = ${W.fmt(alpha / r, 3)}`)),
        kv('', W.tex(`\\operatorname{rank}(BA)\\le ${Math.min(r, d, k)}`)),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '按比例绘制（$r$ 很小时宽度被放大到可见）。初始化：$A$ 高斯、$B=0$，所以训练开始时 $\\Delta W = 0$。推理时可合并 $W = W_0 + \\frac{\\alpha}{r}BA$，无额外延迟。');
  });

  /* ---------------- uniform quantization ---------------- */
  Course.widget('quant', (root, o, W) => {
    const body = W.frame(root, o.title || '均匀量化：scale、zero-point 与误差');
    const ctl = W.controls(body);
    let b = 4, sym = true, outlier = false;
    W.slider(ctl, { label: '位宽 $b$', min: 2, max: 8, step: 1, value: b, fmt: (v) => v + ' bit', oninput: (v) => { b = v; draw(); } });
    W.seg(ctl, { options: [[1, '对称'], [0, '非对称']], value: 1, onchange: (v) => { sym = !!v; draw(); } });
    W.seg(ctl, { options: [[0, '无离群值'], [1, '加一个离群值']], value: 0, onchange: (v) => { outlier = !!v; draw(); } });
    const rng = W.rng(2024);
    const base = Array.from({ length: 32 }, () => 0.25 + 0.5 * rng.n());
    const cv = W.canvas(body, { aspect: 0.5, minH: 260, maxH: 360, draw: paint, aria: '量化前后权重' });
    const out = W.readout(body);
    function quantize(x) {
      let s, z, qmin, qmax;
      if (sym) { qmax = 2 ** (b - 1) - 1; qmin = -qmax; s = Math.max(...x.map(Math.abs)) / qmax; z = 0; }
      else { qmin = 0; qmax = 2 ** b - 1; const lo = Math.min(...x), hi = Math.max(...x); s = (hi - lo) / qmax; z = Math.round(-lo / s); }
      const q = x.map((v) => Math.max(qmin, Math.min(qmax, Math.round(v / s) + z)));
      return { s, z, qmin, qmax, q, xh: q.map((v) => s * (v - z)) };
    }
    function paint(ctx, w, h) {
      const col = W.colors();
      const x = outlier ? base.concat([4.0]) : base;
      const Q = quantize(x);
      const lo = Math.min(...x, Q.s * (Q.qmin - Q.z)), hi = Math.max(...x, Q.s * (Q.qmax - Q.z));
      const ax = W.axes(ctx, w, h, { x: [-0.5, x.length - 0.5], y: [lo - 0.1, hi + 0.1], pad: { l: 40, r: 10, t: 10, b: 20 }, yticks: [Math.round(lo), 0, Math.round(hi)].filter((v, i, a) => a.indexOf(v) === i), xticks: [] });
      // quantization levels
      const levels = Q.qmax - Q.qmin + 1;
      if (levels <= 64) for (let qv = Q.qmin; qv <= Q.qmax; qv++) {
        const Y = Math.round(ax.sy(Q.s * (qv - Q.z))) + 0.5;
        ctx.strokeStyle = W.alpha(col.c3, qv === Q.z ? 0.7 : 0.22); ctx.beginPath(); ctx.moveTo(ax.box.l, Y); ctx.lineTo(ax.box.r, Y); ctx.stroke();
      }
      x.forEach((v, i) => {
        const X = ax.sx(i);
        ctx.strokeStyle = W.alpha(col.c5, 0.6); ctx.beginPath(); ctx.moveTo(X, ax.sy(v)); ctx.lineTo(X, ax.sy(Q.xh[i])); ctx.stroke();
        W.dot(ctx, X, ax.sy(v), 3.2, col.c1);
        ctx.fillStyle = col.c2; ctx.fillRect(X - 3, ax.sy(Q.xh[i]) - 3, 6, 6);
      });
      const err = x.map((v, i) => v - Q.xh[i]);
      const mse = err.reduce((a, e) => a + e * e, 0) / x.length;
      const maxe = Math.max(...err.map(Math.abs));
      out.innerHTML = '<div class="row">' + [
        kv('', W.tex(`s = ${W.fmt(Q.s, 4)}`)),
        kv('', W.tex(`z = ${Q.z}`)),
        kv('整数范围', W.tex(`[${Q.qmin}, ${Q.qmax}]`)),
        kv('最大误差', W.tex(`${W.fmt(maxe, 4)}\\ \\ (s/2 = ${W.fmt(Q.s / 2, 4)})`)),
        kv('MSE', W.fmt(mse, 5)),
        kv('不同取值数', String(new Set(Q.q).size)),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '蓝点 = 原值 $x$，橙块 = 反量化值 $\\hat x = s(q-z)$，绿线 = 可表示的格点（深色为 0 对应的格点）。加一个离群值：$s$ 被它撑大，其余 32 个权重挤进少数几个格点，误差暴涨——这就是按通道 / 按组设 scale 的原因。');
  });

  /* ---------------- InfoNCE batch matrix ---------------- */
  Course.widget('infonce', (root, o, W) => {
    const body = W.frame(root, o.title || '批内 InfoNCE：相似度矩阵、温度与损失');
    const ctl = W.controls(body);
    let tau = 0.1, a = 0.3, N = 8;
    const dim = 32;
    W.slider(ctl, { label: '温度 $\\tau$', min: 0.02, max: 1, step: 0.01, value: tau, oninput: (v) => { tau = v; draw(); } });
    W.slider(ctl, { label: '正样本对齐度', min: 0, max: 1, step: 0.01, value: a, oninput: (v) => { a = v; draw(); } });
    W.slider(ctl, { label: '批大小 $N$', min: 2, max: 12, step: 1, value: N, fmt: (v) => String(v), oninput: (v) => { N = v; draw(); } });
    const unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
    const rng = W.rng(11);
    const U = Array.from({ length: 12 }, () => unit(Array.from({ length: dim }, () => rng.n())));
    const G = Array.from({ length: 12 }, () => unit(Array.from({ length: dim }, () => rng.n())));
    const cv = W.canvas(body, { aspect: 0.62, minH: 280, maxH: 400, draw: paint, aria: 'InfoNCE 相似度矩阵' });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const q = U.slice(0, N), dv = U.slice(0, N).map((u, i) => unit(u.map((x, j) => a * x + (1 - a) * G[i][j])));
      const S = q.map((qi) => dv.map((dj) => qi.reduce((s, x, k) => s + x * dj[k], 0)));
      const P = S.map((row) => W.softmax(row.map((s) => s / tau)));
      const loss = P.reduce((acc, row, i) => acc - Math.log(row[i]), 0) / N;
      const acc = P.filter((row, i) => row.indexOf(Math.max(...row)) === i).length / N;
      const lab = 30, top = 20, size = Math.min((w - lab - 10) / N, (h - top - 8) / N);
      const x0 = lab + Math.max(0, (w - lab - 10 - size * N) / 2);
      for (let j = 0; j < N; j++) W.text(ctx, 'd' + (j + 1), x0 + (j + 0.5) * size, top - 9, { color: col.muted, size: 10, align: 'center' });
      for (let i = 0; i < N; i++) {
        W.text(ctx, 'q' + (i + 1), x0 - 5, top + (i + 0.5) * size, { color: col.muted, size: 10, align: 'right' });
        for (let j = 0; j < N; j++) {
          const X = x0 + j * size, Y = top + i * size;
          ctx.fillStyle = col.bg; ctx.fillRect(X + 1, Y + 1, size - 2, size - 2);
          ctx.fillStyle = W.alpha(col.c1, 0.06 + 0.94 * P[i][j]); ctx.fillRect(X + 1, Y + 1, size - 2, size - 2);
          if (i === j) { ctx.strokeStyle = col.c3; ctx.lineWidth = 2; ctx.strokeRect(X + 1.5, Y + 1.5, size - 3, size - 3); ctx.lineWidth = 1; }
          if (size > 30) W.text(ctx, P[i][j].toFixed(2), X + size / 2, Y + size / 2, { color: P[i][j] > 0.55 ? '#fff' : col.fg, size: 10, align: 'center' });
        }
      }
      const meanPos = S.reduce((s, r, i) => s + r[i], 0) / N;
      const meanNeg = S.reduce((s, r, i) => s + r.reduce((t, v, j) => t + (j === i ? 0 : v), 0), 0) / (N * (N - 1));
      out.innerHTML = '<div class="row">' + [
        kv('损失', W.tex(`\\mathcal{L} = ${W.fmt(loss, 3)}`)),
        kv('随机猜', W.tex(`\\ln N = ${W.fmt(Math.log(N), 3)}`)),
        kv('MI 下界', W.tex(`\\ln N - \\mathcal{L} = ${W.fmt(Math.log(N) - loss, 3)}`)),
        kv('平均余弦', '正 ' + W.fmt(meanPos, 2) + ' · 负 ' + W.fmt(meanNeg, 2)),
        kv('top-1 准确率', W.fmt(acc, 2)),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '格子颜色 = 行 softmax $p_{ij}=\\frac{\\exp(s_{ij}/\\tau)}{\\sum_{j\'}\\exp(s_{ij\'}/\\tau)}$，绿框 = 正样本。损失 = 每行对角线的 $-\\log p_{ii}$ 的平均，就是 $N$ 类交叉熵。$\\tau$ 小：分布尖锐，梯度集中在最像正样本的难负样本上。');
  });

  /* ---------------- retrieval: dot vs cosine vs L2 ---------------- */
  Course.widget('retrieval', (root, o, W) => {
    const body = W.frame(root, o.title || '检索打分：点积、余弦、L2 什么时候给出同一个排序');
    const ctl = W.controls(body);
    let spread = 0.8, norm = false, metric = 'cos';
    const dirs = [10, 35, 62, 95, 140, 200, 300].map((d) => (d * Math.PI) / 180);
    const fac = [0.3, 1.6, -0.4, 0.9, 1.9, -0.2, 0.5];
    W.slider(ctl, { label: '文档范数差异', min: 0, max: 1, step: 0.01, value: spread, oninput: (v) => { spread = v; draw(); } });
    W.seg(ctl, { options: [['dot', '点积'], ['cos', '余弦'], ['l2', 'L2']], value: metric, onchange: (v) => { metric = v; draw(); } });
    W.seg(ctl, { options: [[0, '原始向量'], [1, '归一化']], value: 0, onchange: (v) => { norm = !!v; draw(); } });
    let q = [1.0, 0.45], G = null, drag = false;
    const cv = W.canvas(body, {
      aspect: 0.6, minH: 280, maxH: 380, draw: paint, aria: '检索向量示意',
      onpointer: (type, x, y) => {
        if (!G) return false;
        const vx = (x - G.cx) / G.sc, vy = (G.cy - y) / G.sc;
        if (type === 'down') drag = Math.hypot(vx - q[0], vy - q[1]) < 0.4;
        if ((type === 'down' || type === 'drag') && drag) { const L = Math.hypot(vx, vy); if (L > 0.15) q = L > 2.6 ? [(vx * 2.6) / L, (vy * 2.6) / L] : [vx, vy]; draw(); return true; }
        if (type === 'up') drag = false;
        return false;
      },
    });
    const out = W.readout(body);
    const docs = () => dirs.map((a, i) => { const r = norm ? 1 : Math.max(0.25, 1 + spread * fac[i]); return [r * Math.cos(a), r * Math.sin(a)]; });
    const qv = () => (norm ? [q[0] / Math.hypot(...q), q[1] / Math.hypot(...q)] : q);
    const score = (m, a, b) => (m === 'dot' ? a[0] * b[0] + a[1] * b[1] : m === 'cos' ? (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b)) : -((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2));
    const rank = (m, D, qq) => { const s = D.map((d) => score(m, qq, d)); const order = [...s.keys()].sort((i, j) => s[j] - s[i]); const r = []; order.forEach((i, k) => (r[i] = k + 1)); return { r, order, s }; };
    function paint(ctx, w, h) {
      const col = W.colors();
      const D = docs(), qq = qv();
      const sc = Math.min(w, h) / 6.2, cx = w / 2, cy = h / 2;
      G = { cx, cy, sc };
      ctx.strokeStyle = col.line;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
      ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(cx, cy, sc, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      const R = rank(metric, D, qq);
      D.forEach((d, i) => {
        const top = R.r[i] <= 2;
        W.arrow(ctx, cx, cy, cx + d[0] * sc, cy - d[1] * sc, top ? col.c3 : W.alpha(col.muted, 0.7), top ? 2.4 : 1.4);
        const L = Math.hypot(...d), ux = d[0] / L, uy = d[1] / L;
        W.text(ctx, 'd' + (i + 1) + ' #' + R.r[i], cx + d[0] * sc + ux * 16, cy - d[1] * sc - uy * 16, { color: top ? col.c3 : col.muted, size: 11, bold: top, align: 'center' });
      });
      W.arrow(ctx, cx, cy, cx + qq[0] * sc, cy - qq[1] * sc, col.c1, 2.8);
      W.dot(ctx, cx + qq[0] * sc, cy - qq[1] * sc, 6, col.c1);
      const qa = Math.atan2(qq[1], qq[0]) + 0.6;
      W.text(ctx, 'q', cx + qq[0] * sc + Math.cos(qa) * 16, cy - qq[1] * sc - Math.sin(qa) * 16, { color: col.c1, bold: true, size: 13, align: 'center' });
      const names = { dot: '点积', cos: '余弦', l2: 'L2（升序）' };
      const rows = ['dot', 'cos', 'l2'].map((m) => kv(names[m], rank(m, D, qq).order.slice(0, 3).map((i) => 'd' + (i + 1)).join(' › ')));
      const same = ['dot', 'l2'].every((m) => rank(m, D, qq).order.join() === rank('cos', D, qq).order.join());
      out.innerHTML = '<div class="row">' + rows.join('') + kv('三种排序', same ? '完全一致' : '不一致') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '拖动蓝色 $q$ 的端点。虚线圆 = 单位圆。原始向量下，点积偏爱长向量（范数大的文档），L2 偏爱离 $q$ 近（范数相近）的文档。切到“归一化”：$\\|u-v\\|^2 = 2-2\\cos$，点积 = 余弦，三种排序完全相同。');
  });

  /* ---------------- calibration: reliability diagram + temperature scaling ---------------- */
  Course.widget('calib', (root, o, W) => {
    const body = W.frame(root, o.title || '校准：可靠性图、ECE 与温度缩放');
    const ctl = W.controls(body);
    let T = 1;
    const kappa = 2.5;
    W.slider(ctl, { label: '温度 $T$', min: 0.5, max: 5, step: 0.05, value: T, oninput: (v) => { T = v; draw(); } });
    // synthetic binary task: latent logit m; true P(y=1|m)=σ(m); model logit z = κ m (overconfident)
    const rng = W.rng(5);
    const sig = (x) => 1 / (1 + Math.exp(-x));
    const data = Array.from({ length: 6000 }, () => { const m = 0.3 + 1.4 * rng.n(); const y = rng.u() < sig(m) ? 1 : 0; return { z: kappa * m, y }; });
    const cv = W.canvas(body, { aspect: 0.62, minH: 280, maxH: 380, draw: paint, aria: '可靠性图' });
    const out = W.readout(body);
    function stats() {
      const B = 10, bins = Array.from({ length: B }, () => ({ n: 0, acc: 0, conf: 0 }));
      let nll = 0, correct = 0;
      data.forEach(({ z, y }) => {
        const p1 = sig(z / T), yhat = z > 0 ? 1 : 0, c = Math.max(p1, 1 - p1), ok = yhat === y ? 1 : 0;
        const bi = Math.min(B - 1, Math.floor(((c - 0.5) / 0.5) * B));
        bins[bi].n++; bins[bi].acc += ok; bins[bi].conf += c;
        nll -= Math.log(y ? p1 : 1 - p1);
        correct += ok;
      });
      let ece = 0;
      bins.forEach((b) => { if (b.n) { ece += (b.n / data.length) * Math.abs(b.acc / b.n - b.conf / b.n); } });
      return { bins, ece, nll: nll / data.length, acc: correct / data.length };
    }
    function paint(ctx, w, h) {
      const col = W.colors();
      const s = stats();
      const ax = W.axes(ctx, w, h, { x: [0.5, 1], y: [0.4, 1], pad: { l: 40, r: 12, t: 12, b: 34 }, xticks: [0.5, 0.75, 1], yticks: [0.5, 0.75, 1], grid: true });
      W.text(ctx, '置信度（预测类的概率）', ax.box.r, h - 6, { color: col.muted, size: 10, align: 'right', base: 'bottom' });
      W.text(ctx, '准确率', ax.box.l + 4, ax.box.t + 6, { color: col.muted, size: 10 });
      ctx.strokeStyle = col.muted; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(ax.sx(0.5), ax.sy(0.5)); ctx.lineTo(ax.sx(1), ax.sy(1)); ctx.stroke(); ctx.setLineDash([]);
      const B = s.bins.length;
      s.bins.forEach((b, i) => {
        if (!b.n) return;
        const x0 = ax.sx(0.5 + (0.5 * i) / B), x1 = ax.sx(0.5 + (0.5 * (i + 1)) / B);
        const acc = b.acc / b.n, conf = b.conf / b.n;
        ctx.fillStyle = W.alpha(col.c1, 0.75); ctx.fillRect(x0 + 1, ax.sy(acc), x1 - x0 - 2, ax.sy(0.4) - ax.sy(acc));
        ctx.fillStyle = W.alpha(col.c5, 0.25);
        const ya = ax.sy(acc), yc = ax.sy(conf);
        ctx.fillRect(x0 + 1, Math.min(ya, yc), x1 - x0 - 2, Math.abs(ya - yc));
        W.dot(ctx, (x0 + x1) / 2, yc, 2.5, col.c5);
      });
      out.innerHTML = '<div class="row">' + [
        kv('ECE', W.fmt(s.ece, 4)),
        kv('NLL', W.fmt(s.nll, 4)),
        kv('准确率', W.fmt(s.acc, 4) + '（与 $T$ 无关）'.replace('$T$', W.tex('T'))),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '合成二分类：真实 $P(y{=}1\\mid m)=\\sigma(m)$，模型 logit $=2.5\\,m$（过度自信）。蓝柱 = 每个置信度区间的实际准确率，红点/红色带 = 平均置信度与差距。$T=1$ 时柱子低于对角线；把 $T$ 拉到约 2.5，ECE 与 NLL 同时接近最小。');
  });
})();
