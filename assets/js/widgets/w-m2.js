/* Widgets for module 2 (linear algebra). */
(function () {
  'use strict';
  const C = window.Course;

  /* linmap: a 2×2 matrix as a linear map of the plane.
     Shows image of the grid, unit square (area = |det|), unit circle -> ellipse (semi-axes = singular values),
     real eigen-directions, and readouts. opts: {a,b,c,d} initial entries. */
  Course.widget('linmap', (root, o, W) => {
    const body = W.frame(root, o.title || '矩阵就是平面的线性变换');
    const ctl = W.controls(body);
    const M = { a: o.a ?? 1, b: o.b ?? 0.5, c: o.c ?? 0, d: o.d ?? 1 };
    const S = {};
    [['a', 'A_{11}'], ['b', 'A_{12}'], ['c', 'A_{21}'], ['d', 'A_{22}']].forEach(([k, l]) => {
      S[k] = W.slider(ctl, { label: '$' + l + '$', min: -2, max: 2, step: 0.05, value: M[k], oninput: (v) => { M[k] = v; draw(); } });
    });
    const presets = {
      '旋转 30°': [Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6), Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)],
      '剪切': [1, 1, 0, 1], '缩放': [1.5, 0, 0, 0.5], '投影 (秩 1)': [1, 0, 0, 0], '反射': [0, 1, 1, 0], '对称正定': [1.5, 0.5, 0.5, 1],
    };
    W.buttons(body, Object.entries(presets).map(([name, v]) => [name, () => { ['a', 'b', 'c', 'd'].forEach((k, i) => { M[k] = Math.round(v[i] * 1000) / 1000; S[k].set(M[k]); }); draw(); }]));
    const cv = W.canvas(body, { aspect: 0.62, maxH: 420, minH: 260, draw: paint, aria: '线性变换示意图' });
    const out = W.readout(body);

    function paint(ctx, w, h) {
      const col = W.colors();
      const R = 3.2, sc = Math.min(w, h) / (2 * R) * 0.95, cx = w / 2, cy = h / 2;
      const X = (x) => cx + x * sc, Y = (y) => cy - y * sc;
      const T = (x, y) => [M.a * x + M.b * y, M.c * x + M.d * y];
      // original grid (faint)
      ctx.lineWidth = 1;
      ctx.strokeStyle = col.line;
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(w, Y(i)); ctx.stroke();
      }
      // transformed grid
      ctx.strokeStyle = W.alpha(col.c1, 0.22);
      for (let i = -6; i <= 6; i++) {
        let p = T(i, -6), q = T(i, 6); ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[1])); ctx.lineTo(X(q[0]), Y(q[1])); ctx.stroke();
        p = T(-6, i); q = T(6, i); ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[1])); ctx.lineTo(X(q[0]), Y(q[1])); ctx.stroke();
      }
      // unit square image
      const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => T(x, y));
      ctx.beginPath(); sq.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.closePath();
      ctx.fillStyle = W.alpha(col.c4, 0.16); ctx.fill();
      // unit circle and its image
      ctx.setLineDash([4, 4]); ctx.strokeStyle = col.faint; ctx.beginPath(); ctx.arc(cx, cy, sc, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = col.c3; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 120; i++) { const t = (i / 120) * 2 * Math.PI; const [x, y] = T(Math.cos(t), Math.sin(t)); i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)); }
      ctx.stroke();
      // eigen-directions (real only)
      const tr = M.a + M.d, det = M.a * M.d - M.b * M.c, disc = (tr * tr) / 4 - det;
      if (disc >= -1e-12) {
        const ls = [tr / 2 + Math.sqrt(Math.max(0, disc)), tr / 2 - Math.sqrt(Math.max(0, disc))];
        ls.forEach((l) => {
          let v = Math.abs(M.b) > 1e-9 ? [M.b, l - M.a] : Math.abs(M.c) > 1e-9 ? [l - M.d, M.c] : null;
          if (!v) v = Math.abs(l - M.a) < 1e-9 ? [1, 0] : [0, 1];
          const n = Math.hypot(...v); v = [v[0] / n, v[1] / n];
          ctx.strokeStyle = W.alpha(col.c5, 0.7); ctx.setLineDash([6, 5]); ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(X(-5 * v[0]), Y(-5 * v[1])); ctx.lineTo(X(5 * v[0]), Y(5 * v[1])); ctx.stroke(); ctx.setLineDash([]);
        });
      }
      // basis vectors
      const e1 = T(1, 0), e2 = T(0, 1);
      W.arrow(ctx, cx, cy, X(e1[0]), Y(e1[1]), col.c1, 2.5);
      W.arrow(ctx, cx, cy, X(e2[0]), Y(e2[1]), col.c2, 2.5);
      W.text(ctx, 'Ae₁', X(e1[0]) + 6, Y(e1[1]) - 8, { color: col.c1, bold: true });
      W.text(ctx, 'Ae₂', X(e2[0]) + 6, Y(e2[1]) - 8, { color: col.c2, bold: true });
      // readout
      const ata = [M.a * M.a + M.c * M.c, M.a * M.b + M.c * M.d, M.b * M.b + M.d * M.d];
      const ev = W.eigSym2(ata[0], ata[1], ata[2]).vals.map((x) => Math.sqrt(Math.max(0, x)));
      const rank = ev[0] < 1e-9 ? 0 : ev[1] < 1e-9 ? 1 : 2;
      const eig = disc >= 0 ? `\\lambda = ${W.fmt(tr / 2 + Math.sqrt(disc), 2)},\\ ${W.fmt(tr / 2 - Math.sqrt(disc), 2)}` : `\\lambda = ${W.fmt(tr / 2, 2)} \\pm ${W.fmt(Math.sqrt(-disc), 2)}i`;
      const f = (x) => W.fmt(x, 2).replace('−', '-');
      out.innerHTML = '<div class="row">' + [
        W.tex(`A=\\begin{bmatrix}${f(M.a)} & ${f(M.b)}\\\\ ${f(M.c)} & ${f(M.d)}\\end{bmatrix}`),
        '<span><span class="k">面积缩放</span> ' + W.tex(`\\det A = ${f(det)}`) + '</span>',
        '<span><span class="k">特征值</span> ' + W.tex(eig.replace(/−/g, '-')) + '</span>',
        '<span><span class="k">奇异值（椭圆半轴）</span> ' + W.tex(`\\sigma = ${f(ev[0])},\\ ${f(ev[1])}`) + '</span>',
        '<span><span class="k">秩</span> ' + rank + '</span>',
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '蓝/橙箭头是 $A$ 的两列（$Ae_1, Ae_2$）；紫色区域是单位正方形的像，面积 $=|\\det A|$；绿色椭圆是单位圆的像，半轴长 = 奇异值；红色虚线是实特征方向（该方向上的向量只被缩放）。');
  });
  /* shared marching-squares contour helper (also defined in w-m3.js; idempotent) */
  function installContour(W) {
    if (W.contour) return;
    /* grid: {g, nx, ny, x0, x1, y0, y1}; draws the iso-line f = level using sx/sy scales */
    W.grid = (f, x0, x1, y0, y1, nx, ny) => {
      const g = [];
      for (let i = 0; i <= nx; i++) { const r = []; const x = x0 + ((x1 - x0) * i) / nx; for (let j = 0; j <= ny; j++) r.push(f(x, y0 + ((y1 - y0) * j) / ny)); g.push(r); }
      return { g, nx, ny, x0, x1, y0, y1 };
    };
    W.contour = (ctx, G, level, sx, sy) => {
      const { g, nx, ny, x0, x1, y0, y1 } = G;
      const dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
      ctx.beginPath();
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const v = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]];
        const P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const pts = [];
        for (let e = 0; e < 4; e++) {
          const a = v[e] - level, b = v[(e + 1) % 4] - level;
          if ((a < 0) !== (b < 0)) {
            const t = a / (a - b), p = P[e], q = P[(e + 1) % 4];
            pts.push([x0 + (p[0] + t * (q[0] - p[0])) * dx, y0 + (p[1] + t * (q[1] - p[1])) * dy]);
          }
        }
        for (let k = 0; k + 1 < pts.length; k += 2) { ctx.moveTo(sx(pts[k][0]), sy(pts[k][1])); ctx.lineTo(sx(pts[k + 1][0]), sy(pts[k + 1][1])); }
      }
      ctx.stroke();
    };
  }

  /* dotproj: two draggable vectors; inner product, norms, cosine, projection; unit-normalised mode
     shows ||x-y||^2 = 2 - 2cos. */
  Course.widget('dotproj', (root, o, W) => {
    const body = W.frame(root, o.title || '点积、余弦与投影（拖动箭头端点）');
    const ctl = W.controls(body);
    let unit = false;
    W.seg(ctl, { options: [['raw', '原始向量'], ['unit', '单位化后']], value: 'raw', aria: '是否单位化', onchange: (v) => { unit = v === 'unit'; cv.redraw(); } });
    const V = { x: [2.4, 0.5], y: [1.1, 1.9] };
    let drag = null, geo = null;
    const cv = W.canvas(body, { aspect: 0.58, maxH: 380, minH: 250, draw: paint, onpointer, aria: '两个可拖动向量' });
    const out = W.readout(body);
    const shown = (v) => { if (!unit) return v; const n = Math.hypot(v[0], v[1]) || 1; return [v[0] / n, v[1] / n]; };
    function onpointer(type, px, py) {
      if (!geo) return false;
      const wx = (px - geo.cx) / geo.sc, wy = (geo.cy - py) / geo.sc;
      if (type === 'down' || type === 'hover') {
        let best = null, bd = 22;
        ['x', 'y'].forEach((k) => { const s = shown(V[k]); const d = Math.hypot(geo.cx + s[0] * geo.sc - px, geo.cy - s[1] * geo.sc - py); if (d < bd) { bd = d; best = k; } });
        cv.cv.style.cursor = best ? 'grab' : 'default';
        if (type === 'down') { drag = best; return !!best; }
        return false;
      }
      if (type === 'drag' && drag) {
        const lim = geo.R * 0.95;
        let nx = Math.max(-lim * geo.w / geo.h, Math.min(lim * geo.w / geo.h, wx)), ny = Math.max(-lim, Math.min(lim, wy));
        if (Math.hypot(nx, ny) < 0.15) return true;
        V[drag] = [nx, ny];
        cv.redraw();
        return true;
      }
      if (type === 'up') drag = null;
      return false;
    }
    function paint(ctx, w, h) {
      const col = W.colors();
      const R = 3, sc = (h / (2 * R)) * 0.95, cx = w / 2, cy = h / 2;
      geo = { R, sc, cx, cy, w, h };
      const X = (x) => cx + x * sc, Y = (y) => cy - y * sc;
      ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), h); ctx.stroke(); }
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(w, Y(i)); ctx.stroke(); }
      ctx.strokeStyle = col.faint; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
      if (unit) { ctx.setLineDash([4, 4]); ctx.strokeStyle = col.faint; ctx.beginPath(); ctx.arc(cx, cy, sc, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]); }
      const x = shown(V.x), y = shown(V.y);
      const dot = x[0] * y[0] + x[1] * y[1], nx = Math.hypot(...x), ny = Math.hypot(...y);
      const cos = dot / (nx * ny), c = dot / (nx * nx), p = [c * x[0], c * x[1]];
      // span of x
      ctx.strokeStyle = W.alpha(col.c1, 0.25); ctx.beginPath(); ctx.moveTo(X(-6 * x[0] / nx), Y(-6 * x[1] / nx)); ctx.lineTo(X(6 * x[0] / nx), Y(6 * x[1] / nx)); ctx.stroke();
      // angle arc
      const a1 = Math.atan2(x[1], x[0]), a2 = Math.atan2(y[1], y[0]);
      let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      ctx.strokeStyle = col.c4; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, 26, -a1, -(a1 + da), da > 0); ctx.stroke();
      // projection
      ctx.setLineDash([5, 4]); ctx.strokeStyle = col.muted; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X(y[0]), Y(y[1])); ctx.lineTo(X(p[0]), Y(p[1])); ctx.stroke(); ctx.setLineDash([]);
      W.arrow(ctx, cx, cy, X(p[0]), Y(p[1]), col.c3, 3.5);
      W.arrow(ctx, cx, cy, X(x[0]), Y(x[1]), col.c1, 2.5);
      W.arrow(ctx, cx, cy, X(y[0]), Y(y[1]), col.c2, 2.5);
      W.dot(ctx, X(x[0]), Y(x[1]), 5, col.c1); W.dot(ctx, X(y[0]), Y(y[1]), 5, col.c2);
      W.text(ctx, 'x', X(x[0]) + 8, Y(x[1]) - 10, { color: col.c1, bold: true, serif: true, size: 15 });
      W.text(ctx, 'y', X(y[0]) + 8, Y(y[1]) - 10, { color: col.c2, bold: true, serif: true, size: 15 });
      W.text(ctx, 'proj', X(p[0]) + 6, Y(p[1]) + 12, { color: col.c3, size: 11 });
      const f = (v, d) => W.fmt(v, d == null ? 2 : d).replace('−', '-');
      const d2 = (x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2;
      const rows = [
        W.tex(`x=(${f(x[0])},\\ ${f(x[1])}),\\ y=(${f(y[0])},\\ ${f(y[1])})`),
        '<span><span class="k">点积</span> ' + W.tex(`x^\\top y=${f(dot)}`) + '</span>',
        '<span><span class="k">范数</span> ' + W.tex(`\\|x\\|_2=${f(nx)},\\ \\|y\\|_2=${f(ny)}`) + '</span>',
        '<span><span class="k">余弦</span> ' + W.tex(`\\cos\\theta=${f(cos, 3)}\\ (\\theta=${f((Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI, 1)}^\\circ)`) + '</span>',
        '<span><span class="k">投影</span> ' + W.tex(`\\tfrac{x^\\top y}{\\|x\\|^2}\\,x = ${f(c)}\\,x`) + '</span>',
        '<span><span class="k">距离²</span> ' + W.tex(`\\|x-y\\|_2^2=${f(d2, 3)}` + (unit ? `=2-2\\cos\\theta=${f(2 - 2 * cos, 3)}` : `=\\|x\\|^2+\\|y\\|^2-2x^\\top y`)) + '</span>',
      ];
      out.innerHTML = '<div class="row">' + rows.join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '绿色是 $y$ 在 $x$ 方向上的正交投影，虚线（残差）与 $x$ 垂直。切到“单位化后”：点积 = 余弦，且 $\\|x-y\\|^2 = 2-2\\cos\\theta$ —— 按 L2 距离、点积、余弦排序完全一致。');
  });

  /* quadform: symmetric A = [[a,b],[b,d]]; contours of q(x) = x^T A x, eigen-axes, definiteness. */
  Course.widget('quadform', (root, o, W) => {
    installContour(W);
    const body = W.frame(root, o.title || '二次型 $x^\\top A x$ 的等高线与特征方向');
    const ctl = W.controls(body);
    const M = { a: o.a ?? 2, b: o.b ?? 0.8, d: o.d ?? 1 };
    const S = {};
    [['a', 'A_{11}', -2, 3], ['b', 'A_{12}=A_{21}', -2, 2], ['d', 'A_{22}', -2, 3]].forEach(([k, l, mn, mx]) => {
      S[k] = W.slider(ctl, { label: '$' + l + '$', min: mn, max: mx, step: 0.05, value: M[k], oninput: (v) => { M[k] = v; cv.redraw(); } });
    });
    W.buttons(body, [['正定', [2, 0.8, 1]], ['半正定（秩 1）', [1, 1, 1]], ['不定（鞍形）', [1, 1.5, -0.5]], ['负定', [-1.5, 0.3, -1]]].map(([n, v]) => [n, () => { ['a', 'b', 'd'].forEach((k, i) => { M[k] = v[i]; S[k].set(v[i]); }); cv.redraw(); }]));
    const cv = W.canvas(body, { aspect: 0.58, maxH: 380, minH: 250, draw: paint, aria: '二次型等高线' });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const Ry = 2, Rx = Ry * (w / h);
      const sx = W.scale(-Rx, Rx, 0, w), sy = W.scale(-Ry, Ry, h, 0);
      const q = (x, y) => M.a * x * x + 2 * M.b * x * y + M.d * y * y;
      // shading by sign
      const cell = 6;
      for (let px = 0; px < w; px += cell) for (let py = 0; py < h; py += cell) {
        const v = q(sx.inv(px + cell / 2), sy.inv(py + cell / 2));
        const t = Math.min(1, Math.abs(v) / 10) * 0.2;
        if (t > 0.004) { ctx.fillStyle = W.alpha(v > 0 ? col.c1 : col.c2, t); ctx.fillRect(px, py, cell, cell); }
      }
      ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, sy(0)); ctx.lineTo(w, sy(0)); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), h); ctx.stroke();
      const G = W.grid(q, -Rx, Rx, -Ry, Ry, Math.round(w / 5), Math.round(h / 5));
      [0.25, 1, 2.5, 5].forEach((L) => {
        ctx.lineWidth = 1.6; ctx.strokeStyle = col.c1; W.contour(ctx, G, L, sx, sy);
        ctx.strokeStyle = col.c2; W.contour(ctx, G, -L, sx, sy);
      });
      ctx.setLineDash([3, 4]); ctx.strokeStyle = col.muted; ctx.lineWidth = 1; W.contour(ctx, G, 1e-9, sx, sy); ctx.setLineDash([]);
      const E = W.eigSym2(M.a, M.b, M.d);
      E.vecs.forEach((v, i) => {
        const L = 1.4;
        W.arrow(ctx, sx(0), sy(0), sx(L * v[0]), sy(L * v[1]), col.c5, 2);
        W.text(ctx, 'q' + (i ? '₂' : '₁') + '  λ=' + W.fmt(E.vals[i], 2), sx(L * v[0]) + 6, sy(L * v[1]) - 9, { color: col.c5, size: 12, bold: true });
      });
      const [l1, l2] = E.vals, eps = 1e-9;
      const cls = l2 > eps ? '正定 (PD)：所有方向 $q>0$，等高线是椭圆' : l2 >= -eps && l1 > eps ? '半正定 (PSD)：有一个方向 $q=0$，等高线是平行线' : l1 < -eps && l2 < -eps ? '负定：所有方向 $q<0$' : l1 <= eps && l2 < -eps ? '半负定' : l1 > eps && l2 < -eps ? '不定 (indefinite)：鞍形，等高线是双曲线' : '零矩阵';
      const f = (v) => W.fmt(v, 2).replace('−', '-');
      out.innerHTML = '<div class="row">' + [
        W.tex(`A=\\begin{bmatrix}${f(M.a)} & ${f(M.b)}\\\\ ${f(M.b)} & ${f(M.d)}\\end{bmatrix}`),
        '<span><span class="k">特征值</span> ' + W.tex(`\\lambda_1=${f(l1)},\\ \\lambda_2=${f(l2)}`) + '</span>',
        '<span><span class="k">迹 = 和</span> ' + W.tex(`\\operatorname{tr}A=${f(M.a + M.d)}`) + '</span>',
        '<span><span class="k">行列式 = 积</span> ' + W.tex(`\\det A=${f(M.a * M.d - M.b * M.b)}`) + '</span>',
      ].join('') + '</div><div>' + W.inline(cls) + '</div>';
    }
    cv.redraw();
    W.caption(body, '蓝色等高线 $q>0$，橙色 $q<0$，灰虚线 $q=0$。在特征基下 $q=\\lambda_1u^2+\\lambda_2v^2$：椭圆半轴长 $\\propto 1/\\sqrt{\\lambda_i}$，特征值越大，该方向越“陡”。');
  });

  /* svdimg: rank-k truncation of a 28x28 image-like matrix; checks Eckart–Young error identity live. */
  Course.widget('svdimg', (root, o, W) => {
    const body = W.frame(root, o.title || 'SVD 截断：秩-$k$ 近似');
    const ctl = W.controls(body);
    const m = 28, n = 28;
    const rnd = W.rng(7);
    const A = [];
    for (let i = 0; i < m; i++) {
      const r = [];
      for (let j = 0; j < n; j++) {
        let v = 0.12 + 0.22 * (j / (n - 1));
        if ((i - 10) ** 2 + (j - 9) ** 2 <= 36) v = 0.92;
        if (i >= 17 && i <= 24 && j >= 13 && j <= 25) v = 0.62;
        if (Math.abs(i - (27 - j)) <= 1 && i < 14) v = 0.75;
        v += (rnd.u() - 0.5) * 0.06;
        r.push(v);
      }
      A.push(r);
    }
    const { U, S, V } = W.svd(A);
    let k = o.k || 3;
    const sl = W.slider(ctl, { label: '秩 $k$', min: 1, max: n, step: 1, value: k, fmt: (v) => String(v), oninput: (v) => { k = v; cv.redraw(); } });
    const cv = W.canvas(body, { aspect: 0.35, minH: 292, maxH: 340, draw: paint, aria: '原矩阵、秩 k 近似与奇异值谱' });
    const out = W.readout(body);
    function recon(kk) {
      const B = Array.from({ length: m }, () => new Array(n).fill(0));
      for (let t = 0; t < kk; t++) for (let i = 0; i < m; i++) { const ui = U[i][t] * S[t]; for (let j = 0; j < n; j++) B[i][j] += ui * V[j][t]; }
      return B;
    }
    function heat(ctx, M, x, y, s, col) {
      const c = s / n, px = (t) => Math.round(x + t * c), py = (t) => Math.round(y + t * c);
      ctx.fillStyle = col.bg; ctx.fillRect(x, y, s, s);
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
        ctx.fillStyle = W.alpha(col.c1, Math.max(0, Math.min(1, M[i][j])));
        ctx.fillRect(px(j), py(i), px(j + 1) - px(j), py(i + 1) - py(i));
      }
      ctx.strokeStyle = col.line; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    }
    function paint(ctx, w, h) {
      const col = W.colors();
      const B = recon(k);
      ctx.save();
      const gap = 14, lab = 18;
      let s, boxes, spec;
      if (w >= 560) {
        s = Math.min((w - 2 * gap) / 3, h - lab - 4);
        const top = Math.max(0, Math.floor((h - s - lab) / 2));
        ctx.translate(0, top);
        boxes = [[0, lab], [s + gap, lab]];
        spec = { x: 2 * (s + gap), y: lab, w: w - 2 * (s + gap), h: s };
      } else {
        const sh = 92;
        s = Math.min((w - gap) / 2, h - lab - sh - lab - 8);
        boxes = [[0, lab], [s + gap, lab]];
        spec = { x: 0, y: lab + s + lab + 6, w: w, h: sh };
      }
      W.text(ctx, '原矩阵 A (28×28)', boxes[0][0], 9, { color: col.muted, size: 12 });
      W.text(ctx, '秩-' + k + ' 近似 Aₖ', boxes[1][0], 9, { color: col.muted, size: 12 });
      heat(ctx, A, boxes[0][0], boxes[0][1], s, col);
      heat(ctx, B, boxes[1][0], boxes[1][1], s, col);
      // spectrum
      W.text(ctx, '奇异值 σᵢ（蓝 = 保留）', spec.x, spec.y - 9, { color: col.muted, size: 12 });
      const bw = spec.w / n, smax = S[0];
      for (let i = 0; i < n; i++) {
        const bh = (S[i] / smax) * (spec.h - 4);
        ctx.fillStyle = i < k ? col.c1 : col.faint;
        ctx.fillRect(spec.x + i * bw + 1, spec.y + spec.h - bh, Math.max(1, bw - 2), bh);
      }
      ctx.strokeStyle = col.line; ctx.beginPath(); ctx.moveTo(spec.x, spec.y + spec.h + 0.5); ctx.lineTo(spec.x + spec.w, spec.y + spec.h + 0.5); ctx.stroke();
      ctx.restore();
      // readout
      let direct = 0, total = 0;
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { direct += (A[i][j] - B[i][j]) ** 2; total += A[i][j] ** 2; }
      let tail = 0; for (let i = k; i < n; i++) tail += S[i] * S[i];
      const f = (v, d) => W.fmt(v, d == null ? 3 : d);
      out.innerHTML = '<div class="row">' + [
        '<span><span class="k">直接计算</span> ' + W.tex(`\\|A-A_k\\|_F^2=${f(direct, 4)}`) + '</span>',
        '<span><span class="k">Eckart–Young</span> ' + W.tex(`\\textstyle\\sum_{i>k}\\sigma_i^2=${f(tail, 4)}`) + '</span>',
        '<span><span class="k">谱范数误差</span> ' + W.tex(`\\|A-A_k\\|_2=\\sigma_{k+1}=${k < n ? f(S[k]) : '0'}`) + '</span>',
        '<span><span class="k">保留能量</span> ' + W.tex(`\\textstyle\\sum_{i\\le k}\\sigma_i^2/\\|A\\|_F^2=${f((100 * (total - tail)) / total, 1)}\\%`) + '</span>',
        '<span><span class="k">存储</span> ' + W.tex(`k(m+n+1)=${k * (m + n + 1)}\\ \\text{vs}\\ mn=${m * n}`) + '</span>',
      ].join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '同一个数被算了两遍：左边逐元素求 $\\|A-A_k\\|_F^2$，右边只用被丢弃的奇异值。二者相等就是 Eckart–Young 的误差公式。注意前几个奇异值就抓住了大部分结构。');
    void sl;
  });
})();
