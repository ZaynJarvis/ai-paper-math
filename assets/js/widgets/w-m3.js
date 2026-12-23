/* Widgets for module 3 (calculus & matrix calculus). */
(function () {
  'use strict';
  const C = window.Course;

  function installContour(W) {
    if (W.contour) return;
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

  /* gradfield: contours of f(x,y), draggable point, gradient (⟂ level set), directional derivative along u(φ). */
  Course.widget('gradfield', (root, o, W) => {
    installContour(W);
    const body = W.frame(root, o.title || '梯度垂直于等高线；方向导数 = $\\nabla f^\\top u$（拖动点）');
    const ctl = W.controls(body);
    const FN = {
      bowl: { tex: 'f=\\tfrac12x^2+\\tfrac32y^2', f: (x, y) => 0.5 * x * x + 1.5 * y * y },
      saddle: { tex: 'f=\\tfrac12(x^2-y^2)', f: (x, y) => 0.5 * (x * x - y * y) },
      bumps: { tex: 'f=-1.2e^{-\\|p-a\\|^2/0.8}-0.9e^{-\\|p-b\\|^2/0.6}+0.08\\|p\\|^2', f: (x, y) => -1.2 * Math.exp(-((x - 1) ** 2 + (y - 0.3) ** 2) / 0.8) - 0.9 * Math.exp(-((x + 1.1) ** 2 + (y + 0.4) ** 2) / 0.6) + 0.08 * (x * x + y * y) },
    };
    let fk = o.fn || 'bowl';
    let phi = 30;
    W.seg(ctl, { options: [['bowl', '椭圆碗'], ['saddle', '鞍点'], ['bumps', '双谷']], value: fk, aria: '函数', onchange: (v) => { fk = v; cv.redraw(); } });
    W.slider(ctl, { label: '方向 $u$ 的角度', min: 0, max: 360, step: 1, value: phi, fmt: (v) => v + '°', oninput: (v) => { phi = v; cv.redraw(); } });
    let P = [1.2, 0.7], geo = null, drag = false;
    const cv = W.canvas(body, { aspect: 0.58, maxH: 380, minH: 250, draw: paint, onpointer, aria: '等高线与梯度' });
    const out = W.readout(body);
    function onpointer(type, px, py) {
      if (!geo) return false;
      const near = Math.hypot(geo.sx(P[0]) - px, geo.sy(P[1]) - py) < 24;
      if (type === 'hover') { cv.cv.style.cursor = near ? 'grab' : 'crosshair'; return false; }
      if (type === 'down') { drag = true; P = [geo.sx.inv(px), geo.sy.inv(py)]; cv.redraw(); return true; }
      if (type === 'drag' && drag) { P = [Math.max(geo.x0 * 0.97, Math.min(-geo.x0 * 0.97, geo.sx.inv(px))), Math.max(-1.94, Math.min(1.94, geo.sy.inv(py)))]; cv.redraw(); return true; }
      if (type === 'up') drag = false;
      return false;
    }
    function grad(f, x, y) { const h = 1e-5; return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)]; }
    function paint(ctx, w, h) {
      const col = W.colors();
      const f = FN[fk].f;
      const Ry = 2, Rx = Ry * (w / h);
      const sx = W.scale(-Rx, Rx, 0, w), sy = W.scale(-Ry, Ry, h, 0);
      geo = { sx, sy, x0: -Rx };
      const G = W.grid(f, -Rx, Rx, -Ry, Ry, Math.round(w / 5), Math.round(h / 5));
      let mn = Infinity, mx = -Infinity;
      G.g.forEach((r) => r.forEach((v) => { if (v < mn) mn = v; if (v > mx) mx = v; }));
      const hi = fk === 'bumps' ? mx : Math.min(mx, 6);
      ctx.lineWidth = 1.2;
      for (let i = 1; i <= 14; i++) {
        const L = mn + ((hi - mn) * i) / 15;
        ctx.strokeStyle = W.alpha(col.c4, 0.25 + 0.5 * (1 - i / 15));
        W.contour(ctx, G, L, sx, sy);
      }
      const [gx, gy] = grad(f, P[0], P[1]);
      const gn = Math.hypot(gx, gy);
      const X = sx(P[0]), Y = sy(P[1]);
      const clampX = (v) => Math.max(4, Math.min(w - 22, v)), clampY = (v) => Math.max(10, Math.min(h - 8, v));
      // level-set tangent
      if (gn > 1e-9) {
        const tx = -gy / gn, ty = gx / gn;
        ctx.setLineDash([5, 4]); ctx.strokeStyle = col.muted; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(sx(P[0] - 0.8 * tx), sy(P[1] - 0.8 * ty)); ctx.lineTo(sx(P[0] + 0.8 * tx), sy(P[1] + 0.8 * ty)); ctx.stroke(); ctx.setLineDash([]);
        const s = Math.min(1.3, 0.55 * gn) / gn;
        W.arrow(ctx, X, Y, sx(P[0] + s * gx), sy(P[1] + s * gy), col.c1, 2.6);
        W.text(ctx, '∇f', clampX(sx(P[0] + s * gx) + 6), clampY(sy(P[1] + s * gy) - 8), { color: col.c1, bold: true, size: 13 });
      }
      const u = [Math.cos((phi * Math.PI) / 180), Math.sin((phi * Math.PI) / 180)];
      W.arrow(ctx, X, Y, sx(P[0] + 0.75 * u[0]), sy(P[1] + 0.75 * u[1]), col.c2, 2.2);
      W.text(ctx, 'u', clampX(sx(P[0] + 0.75 * u[0]) + 6), clampY(sy(P[1] + 0.75 * u[1]) + 10), { color: col.c2, bold: true, serif: true, size: 14 });
      W.dot(ctx, X, Y, 5.5, col.fg);
      const du = gx * u[0] + gy * u[1];
      const fm = (v, d) => W.fmt(v, d == null ? 3 : d).replace('−', '-');
      out.innerHTML = '<div class="row">' + [
        W.tex(FN[fk].tex),
        '<span><span class="k">点</span> ' + W.tex(`x=(${fm(P[0], 2)},\\ ${fm(P[1], 2)})`) + '</span>',
        '<span><span class="k">梯度</span> ' + W.tex(`\\nabla f=(${fm(gx)},\\ ${fm(gy)}),\\ \\|\\nabla f\\|=${fm(gn)}`) + '</span>',
        '<span><span class="k">方向导数</span> ' + W.tex(`D_u f=\\nabla f^\\top u=${fm(du)}`) + '</span>',
        '<span><span class="k">上界</span> ' + W.tex(`|D_uf|\\le\\|\\nabla f\\|\\ \\text{(取等:}\\ u\\parallel\\nabla f)`) + '</span>',
      ].join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '蓝箭头 $\\nabla f$（长度按比例缩放），灰虚线是等高线在该点的切线——二者垂直。转动 $u$：与 $\\nabla f$ 同向时 $D_uf$ 最大（$=\\|\\nabla f\\|$），沿切线时为 0，反向时最小。');
  });

  /* backprop: z = w x + b, a = σ(z), L = ½(a − y)²; step through the backward pass; finite-difference check. */
  Course.widget('backprop', (root, o, W) => {
    const body = W.frame(root, o.title || '计算图上的反向传播：$z=wx+b,\\ a=\\sigma(z),\\ L=\\tfrac12(a-y)^2$');
    const ctl = W.controls(body);
    const P = { w: 1.5, x: 0.8, b: -0.5, y: 1 };
    [['w', 'w', -3, 3], ['x', 'x', -3, 3], ['b', 'b', -3, 3], ['y', 'y', 0, 1]].forEach(([k, l, mn, mx]) => W.slider(ctl, { label: '$' + l + '$', min: mn, max: mx, step: 0.05, value: P[k], oninput: (v) => { P[k] = v; cv.redraw(); } }));
    let step = 0;
    const stepBtns = W.buttons(body, [['反向一步', () => { step = Math.min(3, step + 1); cv.redraw(); }, 'ghost'], ['全部反向', () => { step = 3; cv.redraw(); }], ['只看前向', () => { step = 0; cv.redraw(); }]]);
    void stepBtns;
    const cv = W.canvas(body, { aspect: 0.32, minH: 212, maxH: 236, draw: paint, aria: '计算图' });
    const out = W.readout(body);
    const sig = (z) => 1 / (1 + Math.exp(-z));
    const loss = (w, x, b, y) => 0.5 * (sig(w * x + b) - y) ** 2;
    function paint(ctx, w, h) {
      const col = W.colors();
      const z = P.w * P.x + P.b, a = sig(z), L = 0.5 * (a - P.y) ** 2;
      const dL = 1, da = a - P.y, dz = da * a * (1 - a), dw = dz * P.x, db = dz, dx = dz * P.w;
      const fm = (v) => W.fmt(v, 3);
      const cols = [0.1, 0.4, 0.65, 0.9].map((t) => t * w);
      const bw = Math.min(118, w * 0.2), bh = 42, fs = bw < 90 ? 10.5 : 12;
      const nodes = {
        x: { c: 0, y: 0.18, v: P.x, g: dx, gs: 3, label: 'x' },
        w: { c: 0, y: 0.5, v: P.w, g: dw, gs: 3, label: 'w' },
        b: { c: 0, y: 0.82, v: P.b, g: db, gs: 3, label: 'b' },
        z: { c: 1, y: 0.5, v: z, g: dz, gs: 2, label: 'z' },
        a: { c: 2, y: 0.5, v: a, g: da, gs: 1, label: 'a' },
        L: { c: 3, y: 0.5, v: L, g: dL, gs: 1, label: 'L' },
      };
      const pos = (n) => [cols[n.c], bh / 2 + 4 + n.y * (h - bh - 8) - (n.y - 0.5) * 0];
      const edge = (p, q, back) => {
        const [x0, y0] = pos(nodes[p]), [x1, y1] = pos(nodes[q]);
        ctx.strokeStyle = back ? W.alpha(col.c2, 0.7) : col.line; ctx.lineWidth = back ? 2 : 1.5;
        ctx.beginPath(); ctx.moveTo(x0 + bw / 2, y0); ctx.lineTo(x1 - bw / 2, y1); ctx.stroke();
        if (back) { const t = 0.42, mx = x0 + bw / 2 + t * (x1 - bw / 2 - x0 - bw / 2), my = y0 + t * (y1 - y0); W.arrow(ctx, mx + (x1 - x0) * 0.06, my + (y1 - y0) * 0.06, mx, my, col.c2, 2); }
      };
      edge('x', 'z', step >= 3); edge('w', 'z', step >= 3); edge('b', 'z', step >= 3); edge('z', 'a', step >= 2); edge('a', 'L', step >= 1);
      Object.values(nodes).forEach((n) => {
        const [cx, cy] = pos(n);
        const on = n.gs <= step;
        ctx.fillStyle = col.bg; ctx.strokeStyle = on ? col.c2 : col.line; ctx.lineWidth = 1.5;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 7); else ctx.rect(cx - bw / 2, cy - bh / 2, bw, bh); ctx.fill(); ctx.stroke();
        const narrow = bw < 100;
        W.text(ctx, n.label + (narrow ? '=' : ' = ') + fm(n.v), cx, cy - 9, { align: 'center', size: fs, color: col.fg });
        W.text(ctx, (narrow ? '' : '∂L/∂' + n.label + ' = ') + (on ? fm(n.g) : '?'), cx, cy + 10, { align: 'center', size: fs, color: on ? col.c2 : col.faint, bold: on });
      });
      // finite-difference check
      const e = 1e-5;
      const fd = (loss(P.w + e, P.x, P.b, P.y) - loss(P.w - e, P.x, P.b, P.y)) / (2 * e);
      const lines = [
        ['前向', `z=${fm(z)},\\ a=\\sigma(z)=${fm(a)},\\ L=${fm(L)}`],
        ['局部导数', `\\tfrac{\\partial L}{\\partial a}=a-y,\\ \\tfrac{\\partial a}{\\partial z}=a(1-a)=${fm(a * (1 - a))},\\ \\tfrac{\\partial z}{\\partial w}=x,\\ \\tfrac{\\partial z}{\\partial x}=w`],
        ['链式法则', `\\tfrac{\\partial L}{\\partial w}=(a-y)\\,a(1-a)\\,x=${step >= 3 ? fm(dw) : '?'}`],
        ['数值检验', `\\tfrac{L(w+\\epsilon)-L(w-\\epsilon)}{2\\epsilon}=${step >= 3 ? fm(fd) : '?'}`],
      ];
      out.innerHTML = lines.map(([k, t]) => '<div><span class="k">' + k + '</span> ' + W.tex(t.replace(/−/g, '-')) + '</div>').join('');
    }
    cv.redraw();
    W.caption(body, '每个节点上行是前向值，下行（橙色）是 $\\partial L/\\partial(\\text{该节点})$。反向传播从 $\\partial L/\\partial L=1$ 出发，**逆着边**每过一个节点乘上该节点的局部导数。每个节点只需知道自己的局部导数和上游传来的梯度——这就是 VJP 的局部性。');
  });

  /* taylor: 1st / 2nd-order Taylor approximation of f at x0; error at x0+δ. */
  Course.widget('taylor', (root, o, W) => {
    const body = W.frame(root, o.title || '一阶 / 二阶泰勒近似');
    const ctl = W.controls(body);
    const sig = (x) => 1 / (1 + Math.exp(-x));
    const FN = {
      sin: { tex: '\\sin x', f: Math.sin, d1: Math.cos, d2: (x) => -Math.sin(x), y: [-2, 2] },
      exp: { tex: 'e^x', f: Math.exp, d1: Math.exp, d2: Math.exp, y: [-1, 8] },
      softplus: { tex: '\\log(1+e^x)', f: (x) => (x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x))), d1: sig, d2: (x) => sig(x) * (1 - sig(x)), y: [-0.8, 3.4] },
      cubic: { tex: 'x^3-2x', f: (x) => x ** 3 - 2 * x, d1: (x) => 3 * x * x - 2, d2: (x) => 6 * x, y: [-6, 6] },
    };
    let fk = o.fn || 'sin', x0 = o.x0 ?? 0.6, dl = o.delta ?? 1;
    W.slider(ctl, { label: '$x_0$', min: -2.5, max: 2.5, step: 0.05, value: x0, oninput: (v) => { x0 = v; cv.redraw(); } });
    W.slider(ctl, { label: '$\\delta$', min: -2, max: 2, step: 0.05, value: dl, oninput: (v) => { dl = v; cv.redraw(); } });
    W.seg(ctl, { options: [['sin', '$\\sin$'], ['exp', '$e^x$'], ['softplus', 'softplus'], ['cubic', '$x^3-2x$']], value: fk, aria: '函数', onchange: (v) => { fk = v; cv.redraw(); } });
    const cv = W.canvas(body, { aspect: 0.5, maxH: 340, minH: 230, draw: paint, aria: '泰勒近似' });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const F = FN[fk];
      const { sx, sy, box } = W.axes(ctx, w, h, { x: [-3, 3], y: F.y, xticks: [-3, -2, -1, 0, 1, 2, 3], yticks: niceTicks(F.y), grid: true, pad: { l: 30 } });
      ctx.save(); ctx.beginPath(); ctx.rect(box.l, box.t, box.r - box.l, box.b - box.t); ctx.clip();
      const f0 = F.f(x0), g = F.d1(x0), H = F.d2(x0);
      const t1 = (x) => f0 + g * (x - x0), t2 = (x) => t1(x) + 0.5 * H * (x - x0) ** 2;
      W.curve(ctx, sx, sy, F.f, -3, 3, { color: col.fg, width: 2.2 });
      W.curve(ctx, sx, sy, t1, -3, 3, { color: col.c1, width: 1.8, dash: [6, 4] });
      W.curve(ctx, sx, sy, t2, -3, 3, { color: col.c2, width: 1.8 });
      const x1 = x0 + dl;
      ctx.strokeStyle = col.faint; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(sx(x1), box.t); ctx.lineTo(sx(x1), box.b); ctx.stroke(); ctx.setLineDash([]);
      W.dot(ctx, sx(x0), sy(f0), 5, col.fg);
      W.dot(ctx, sx(x1), sy(F.f(x1)), 4.5, col.fg);
      W.dot(ctx, sx(x1), sy(t1(x1)), 4, col.c1);
      W.dot(ctx, sx(x1), sy(t2(x1)), 4, col.c2);
      ctx.restore();
      const lg = [[col.fg, 'f'], [col.c1, '一阶'], [col.c2, '二阶']];
      lg.forEach(([c, t], i) => { ctx.fillStyle = c; ctx.fillRect(box.l + 8 + i * 58, box.t + 6, 14, 3); W.text(ctx, t, box.l + 26 + i * 58, box.t + 8, { color: col.muted, size: 11 }); });
      const fm = (v) => W.fmt(v, 4).replace('−', '-');
      const tv = F.f(x1);
      out.innerHTML = '<div class="row">' + [
        W.tex(`f(x)=${F.tex}`),
        '<span><span class="k">在 x₀</span> ' + W.tex(`f=${fm(f0)},\\ f'=${fm(g)},\\ f''=${fm(H)}`) + '</span>',
      ].join('') + '</div><div class="row">' + [
        '<span><span class="k">真值</span> ' + W.tex(`f(x_0+\\delta)=${fm(tv)}`) + '</span>',
        '<span><span class="k">一阶</span> ' + W.tex(`f+f'\\delta=${fm(t1(x1))}\\ (\\text{误差 }${fm(Math.abs(tv - t1(x1)))})`) + '</span>',
        '<span><span class="k">二阶</span> ' + W.tex(`+\\tfrac12f''\\delta^2=${fm(t2(x1))}\\ (\\text{误差 }${fm(Math.abs(tv - t2(x1)))})`) + '</span>',
      ].join('') + '</div>';
    }
    function niceTicks([a, b]) { const s = b - a > 8 ? 2 : b - a > 3 ? 1 : 0.5; const t = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) t.push(+v.toFixed(2)); return t; }
    cv.redraw();
    W.caption(body, '$\\delta$ 较小时，把它减半：一阶误差约变为 $1/4$（$O(\\delta^2)$），二阶误差约变为 $1/8$（$O(\\delta^3)$）。在 $f^{\\prime\\prime}$ 很大的地方，一阶近似很快失效——这就是大学习率下梯度下降会“冲过头”的原因。');
  });
})();
