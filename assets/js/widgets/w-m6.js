/* Widgets for module 6 (optimization). */
(function () {
  'use strict';
  const C = window.Course;

  /* ---------- shared helpers ---------- */
  function rgb(col) {
    let h = (col || '#888888').trim();
    if (h.startsWith('#')) {
      h = h.slice(1);
      if (h.length === 3) h = h.split('').map((x) => x + x).join('');
      const n = parseInt(h, 16);
      return [n >> 16 & 255, n >> 8 & 255, n & 255];
    }
    const m = h.match(/[\d.]+/g);
    return m ? m.slice(0, 3).map(Number) : [136, 136, 136];
  }
  /* equal-scale view: x span fixed, y span follows canvas aspect */
  function view(W, w, h, cx, cy, xspan) {
    const ppu = w / xspan, yspan = h / ppu;
    const sx = W.scale(cx - xspan / 2, cx + xspan / 2, 0, w);
    const sy = W.scale(cy - yspan / 2, cy + yspan / 2, h, 0);
    return { sx, sy, ppu };
  }
  /* banded contour field drawn from f via a half-resolution offscreen canvas (cached by key) */
  const fieldCache = new Map();
  function drawField(ctx, w, h, sx, sy, f, lev, key, W) {
    const col = W.colors();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const k = key + '|' + w + 'x' + h + '@' + dpr + '|' + col.c1 + col.bg;
    let off = fieldCache.get(k);
    if (!off) {
      const st = 1 / dpr, cw = Math.ceil(w / st), ch = Math.ceil(h / st);
      const L = new Float32Array(cw * ch);
      let lo = Infinity, hi = -Infinity;
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        const v = lev(f(sx.inv(i * st + st / 2), sy.inv(j * st + st / 2)));
        L[j * cw + i] = v;
        if (isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; }
      }
      const nb = 14, B = new Int16Array(cw * ch);
      for (let q = 0; q < L.length; q++) B[q] = Math.min(nb - 1, Math.floor(((L[q] - lo) / (hi - lo || 1)) * nb));
      off = document.createElement('canvas');
      off.width = cw; off.height = ch;
      const octx = off.getContext('2d');
      const img = octx.createImageData(cw, ch);
      const a = rgb(col.c1), bg = rgb(col.bg);
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        const q = j * cw + i, b = B[q];
        const edge = (i + 1 < cw && B[q + 1] !== b) || (j + 1 < ch && B[q + cw] !== b);
        const t = edge ? 0.42 : 0.24 * (1 - b / (nb - 1));
        const p = q * 4;
        for (let c = 0; c < 3; c++) img.data[p + c] = Math.round(bg[c] * (1 - t) + a[c] * t);
        img.data[p + 3] = 255;
      }
      octx.putImageData(img, 0, 0);
      if (fieldCache.size > 24) fieldCache.clear();
      fieldCache.set(k, off);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, off.width / dpr, off.height / dpr);
    ctx.restore();
  }
  function polyline(ctx, pts, sx, sy, color, width, dash) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = width || 2; ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))));
    ctx.stroke();
    ctx.restore();
  }
  const sci = (x) => {
    if (!isFinite(x)) return '—';
    if (x === 0) return '0';
    const a = Math.abs(x);
    return a >= 1e-2 && a < 1e4 ? String(+x.toPrecision(3)) : x.toExponential(2).replace('e', '×10^').replace('^+', '^');
  };
  const texNum = (x) => sci(x).replace(/×10\^(-?\d+)/, '\\times 10^{$1}');

  /* ---------- opt-gd1d: GD on f(θ)=½aθ², stability threshold η<2/a ---------- */
  Course.widget('opt-gd1d', (root, o, W) => {
    const body = W.frame(root, o.title || '一维二次函数上的梯度下降：$\\eta$ 太大就发散');
    const ctl = W.controls(body);
    const st = { eta: o.eta ?? 0.3, a: o.a ?? 2 };
    W.slider(ctl, { label: '$\\eta$', min: 0.02, max: 1.3, step: 0.01, value: st.eta, oninput: (v) => { st.eta = v; cv.redraw(); } });
    W.slider(ctl, { label: '曲率 $a$', min: 0.5, max: 4, step: 0.1, value: st.a, oninput: (v) => { st.a = v; cv.redraw(); } });
    const cv = W.canvas(body, { aspect: 0.5, maxH: 340, minH: 220, draw: paint, aria: '一维梯度下降迭代' });
    const out = W.readout(body);
    const th0 = 3, K = 14, X = 4;
    function paint(ctx, w, h) {
      const col = W.colors();
      const f = (t) => 0.5 * st.a * t * t;
      const ymax = f(X) * 1.04;
      const { sx, sy } = W.axes(ctx, w, h, { x: [-X, X], y: [0, ymax], xticks: [-4, -2, 0, 2, 4], yticks: [], pad: { l: 14, r: 14, t: 12, b: 22 }, yaxis: false });
      W.curve(ctx, sx, sy, f, -X, X, { color: col.muted, width: 1.5 });
      const r = 1 - st.eta * st.a;
      const pts = [];
      let t = th0, div = false;
      for (let k = 0; k <= K; k++) {
        if (Math.abs(t) > X) { div = true; break; }
        pts.push(t);
        t *= r;
      }
      for (let k = 1; k < pts.length; k++) {
        W.arrow(ctx, sx(pts[k - 1]), sy(f(pts[k - 1])), sx(pts[k]), sy(f(pts[k])), W.alpha(col.c1, 0.75), 1.5);
      }
      pts.forEach((p, k) => W.dot(ctx, sx(p), sy(f(p)), k === 0 ? 5 : 3.5, k === 0 ? col.c2 : col.c1));
      if (div) {
        const last = pts[pts.length - 1], nxt = last * r;
        const edge = Math.sign(nxt) * X;
        W.arrow(ctx, sx(last), sy(f(last)), sx(edge * 0.98), sy(ymax * 0.98), col.bad, 1.5);
        W.text(ctx, '发散', sx(edge) + (edge > 0 ? -8 : 8), sy(ymax) + 14, { color: col.bad, align: edge > 0 ? 'right' : 'left', bold: true });
      }
      W.text(ctx, 'θ₀', sx(th0), sy(f(th0)) - 12, { color: col.c2, align: 'center', bold: true });
      const ea = st.eta * st.a;
      const regime = Math.abs(ea - 1) < 0.005 ? '一步到达最小值（$\\eta a = 1$）' : ea < 1 ? '单调收敛（$0<\\eta a<1$）' : ea < 2 - 1e-9 ? '振荡收敛（$1<\\eta a<2$）' : Math.abs(ea - 2) < 1e-9 ? '永远在 $\\pm\\theta_0$ 间跳（$\\eta a = 2$）' : '发散（$\\eta a>2$）';
      out.innerHTML = '<div class="row">' +
        '<span><span class="k">每步</span> ' + W.tex('\\theta_{t+1} = (1-\\eta a)\\,\\theta_t = ' + W.fmt(r, 3).replace('−', '-') + '\\,\\theta_t') + '</span>' +
        '<span><span class="k">稳定上限</span> ' + W.tex('\\eta < 2/a = ' + W.fmt(2 / st.a, 3)) + '</span>' +
        '<span>' + W.inline(regime) + '</span>' +
        '<span><span class="k">10 步后</span> ' + W.tex('\\theta_{10} = ' + texNum(th0 * Math.pow(r, 10))) + '</span></div>';
    }
    cv.redraw();
    W.caption(body, '$f(\\theta)=\\tfrac12 a\\theta^2$，$f\'(\\theta)=a\\theta$。曲率 $a$ 就是这个一维问题的 Hessian（多维时换成最大特征值 $L$）：**稳定学习率的上限由最陡方向决定**。');
  });

  /* ---------- opt-race: GD / Momentum / RMSProp / Adam on 2-D surfaces ---------- */
  const SURF = {
    quad: {
      name: '病态二次型', f: (x, y) => 0.5 * (x * x + 25 * y * y), g: (x, y) => [x, 25 * y],
      cx: 0, cy: 0, span: 7.6, p0: [-3.2, 1.1], lev: (v) => Math.sqrt(v), lr: { gd: 0.07, mom: 0.01, rms: 0.05, adam: 0.1 },
      note: '$f=\\tfrac12(x^2+25y^2)$，Hessian 特征值 1 与 25，条件数 $\\kappa=25$。GD 的稳定上限 $\\eta<2/25$ 由陡峭的 $y$ 方向决定，于是平缓的 $x$ 方向走得很慢、$y$ 方向来回振荡。',
    },
    rosen: {
      name: '弯曲山谷', f: (x, y) => (1 - x) ** 2 + 10 * (y - x * x) ** 2, g: (x, y) => [-2 * (1 - x) - 40 * x * (y - x * x), 20 * (y - x * x)],
      cx: 0.1, cy: 1.0, span: 5.2, p0: [-1.6, 2.2], lev: (v) => Math.log(1 + 4 * v), lr: { gd: 0.01, mom: 0.002, rms: 0.01, adam: 0.05 },
      note: 'Rosenbrock 型 $f=(1-x)^2+10(y-x^2)^2$，最小值在 $(1,1)$。谷底弯曲且平坦：进入山谷后梯度很小，GD 沿谷底爬得慢，动量与 Adam 积累速度。',
    },
    saddle: {
      name: '鞍点', f: (x, y) => 0.5 * x * x + 0.25 * y ** 4 - 0.5 * y * y, g: (x, y) => [x, y * y * y - y],
      cx: 0, cy: 0, span: 7, p0: [2.6, 0.01], lev: (v) => Math.log(1.3 + v), lr: { gd: 0.1, mom: 0.02, rms: 0.02, adam: 0.05 },
      note: '$f=\\tfrac12x^2+\\tfrac14y^4-\\tfrac12y^2$：原点是鞍点（Hessian 特征值 $1,-1$），最小值在 $(0,\\pm1)$。从 $y\\approx0$ 出发，GD 先被吸到鞍点附近、靠 $|y|$ 每步乘 $(1+\\eta)$ 慢慢逃离；Adam 按坐标归一化，小梯度方向也走满步长，逃得快。把起点拖到 $y=0$ 上试试。',
    },
  };
  const OPTS = [['gd', 'GD', 'c1'], ['mom', 'Momentum', 'c2'], ['rms', 'RMSProp', 'c3'], ['adam', 'Adam', 'c5']];
  function simulate(kind, S, p0, lr, N) {
    const x = p0.slice(), b = [0, 0], m = [0, 0], v = [0, 0], path = [x.slice()];
    const b1 = 0.9, b2 = 0.999, rho = 0.9, mu = 0.9, eps = 1e-8;
    for (let t = 1; t <= N; t++) {
      const g = S.g(x[0], x[1]);
      for (let i = 0; i < 2; i++) {
        if (kind === 'gd') x[i] -= lr * g[i];
        else if (kind === 'mom') { b[i] = mu * b[i] + g[i]; x[i] -= lr * b[i]; }
        else if (kind === 'rms') { v[i] = rho * v[i] + (1 - rho) * g[i] * g[i]; x[i] -= lr * g[i] / (Math.sqrt(v[i]) + eps); }
        else {
          m[i] = b1 * m[i] + (1 - b1) * g[i];
          v[i] = b2 * v[i] + (1 - b2) * g[i] * g[i];
          const mh = m[i] / (1 - Math.pow(b1, t)), vh = v[i] / (1 - Math.pow(b2, t));
          x[i] -= lr * mh / (Math.sqrt(vh) + eps);
        }
      }
      if (!isFinite(x[0]) || !isFinite(x[1]) || Math.abs(x[0]) > 1e3 || Math.abs(x[1]) > 1e3) return { path, div: t };
      path.push(x.slice());
    }
    return { path, div: 0 };
  }
  Course.widget('opt-race', (root, o, W) => {
    const body = W.frame(root, o.title || '同一曲面，四种优化器');
    const ctl = W.controls(body);
    const st = { surf: o.surface || 'quad', mult: 1, N: o.steps || 80, p0: null, on: { gd: true, mom: true, rms: true, adam: true } };
    const lrS = W.slider(ctl, { label: '学习率倍数', min: -1, max: 1, step: 0.01, value: 0, fmt: (v) => '×' + (+Math.pow(10, v).toPrecision(2)), oninput: (v) => { st.mult = Math.pow(10, v); cv.redraw(); } });
    const nS = W.slider(ctl, { label: '步数 $T$', min: 0, max: 400, step: 1, value: st.N, fmt: (v) => String(v), oninput: (v) => { st.N = v; cv.redraw(); } });
    const ctl2 = W.controls(body);
    W.seg(ctl2, { options: Object.keys(SURF).map((k) => [k, SURF[k].name]), value: st.surf, aria: '曲面', onchange: (v) => { st.surf = v; st.p0 = null; cv.redraw(); } });
    let anim = 0;
    W.buttons(ctl2, [['▶ 播放', () => {
      cancelAnimationFrame(anim);
      const target = Math.max(80, st.N), t0 = performance.now();
      const tick = (now) => {
        if (!root.isConnected) return;
        const k = Math.min(target, Math.round(((now - t0) / 2500) * target));
        st.N = k; nS.set(k); cv.redraw();
        if (k < target) anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
    }], ['重置起点', () => { st.p0 = null; cv.redraw(); }]]);
    const cv = W.canvas(body, { aspect: 0.62, maxH: 460, minH: 250, draw: paint, aria: '优化轨迹与等高线', onpointer });
    const out = W.readout(body);
    const cap = W.el('div', { class: 'wg-cap' });
    body.append(cap);
    let V = null;
    function onpointer(type, x, y) {
      if (!V) return false;
      if (type === 'down' || type === 'drag') {
        st.p0 = [V.sx.inv(x), V.sy.inv(y)];
        cv.redraw();
        return true;
      }
      return false;
    }
    function paint(ctx, w, h) {
      const col = W.colors();
      const S = SURF[st.surf];
      V = view(W, w, h, S.cx, S.cy, w < 500 ? S.span * 1.15 : S.span);
      drawField(ctx, w, h, V.sx, V.sy, S.f, S.lev, 'race-' + st.surf + (w < 500 ? 's' : ''), W);
      const p0 = st.p0 || S.p0;
      const rows = [];
      OPTS.forEach(([k, name, ck]) => {
        const lr = S.lr[k] * st.mult;
        const r = simulate(k, S, p0, lr, st.N);
        const c = col[ck];
        polyline(ctx, r.path, V.sx, V.sy, c, 2);
        const end = r.path[r.path.length - 1];
        if (!r.div) W.dot(ctx, V.sx(end[0]), V.sy(end[1]), 4, c, col.bg);
        const fv = S.f(end[0], end[1]);
        const td = '<td style="white-space:nowrap;padding:.3rem .6rem .3rem 0;border:0">';
        rows.push('<tr>' + td + '<span style="color:' + c + ';font-weight:600">' + name + '</span></td>' + td + W.tex('\\eta=' + texNum(lr)) + '</td>' + td +
          (r.div ? '<span style="color:' + col.bad + '">第 ' + r.div + ' 步发散</span>' : W.tex('f(\\theta_T)=' + texNum(fv))) + '</td></tr>');
      });
      W.dot(ctx, V.sx(p0[0]), V.sy(p0[1]), 5, col.fg, col.bg);
      W.text(ctx, 'θ₀', V.sx(p0[0]) + 8, V.sy(p0[1]) - 10, { color: col.fg, bold: true });
      out.innerHTML = '<table class="tbl tbl-c" style="width:auto"><tbody>' + rows.join('') + '</tbody></table>';
      cap.innerHTML = C.ui.md(S.note + ' 点击/拖动图面可改起点。Momentum 为 $b_t=0.9\\,b_{t-1}+g_t$（PyTorch 形式）；RMSProp $\\rho=0.9$；Adam $\\beta_1=0.9,\\beta_2=0.999$。');
    }
    cv.redraw();
  });

  /* ---------- opt-ema: EMA initialization bias and Adam's correction ---------- */
  Course.widget('opt-ema', (root, o, W) => {
    const body = W.frame(root, o.title || 'EMA 从 0 起步的偏差，与 $\\hat m_t = m_t/(1-\\beta_1^t)$');
    const ctl = W.controls(body);
    const st = { beta: o.beta ?? 0.9, sigma: o.sigma ?? 0.3 };
    W.slider(ctl, { label: '$\\beta_1$', min: 0.5, max: 0.99, step: 0.01, value: st.beta, oninput: (v) => { st.beta = v; cv.redraw(); } });
    W.slider(ctl, { label: '噪声 $\\sigma$', min: 0, max: 1, step: 0.05, value: st.sigma, oninput: (v) => { st.sigma = v; cv.redraw(); } });
    const cv = W.canvas(body, { aspect: 0.45, maxH: 320, minH: 210, draw: paint, aria: 'EMA 偏差校正' });
    const out = W.readout(body);
    const T = 60;
    function paint(ctx, w, h) {
      const col = W.colors();
      const R = W.rng(7);
      const g = [], m = [], mh = [];
      let mm = 0;
      for (let t = 1; t <= T; t++) {
        const gt = 1 + st.sigma * R.n();
        mm = st.beta * mm + (1 - st.beta) * gt;
        g.push(gt); m.push(mm); mh.push(mm / (1 - Math.pow(st.beta, t)));
      }
      const { sx, sy } = W.axes(ctx, w, h, { x: [0, T], y: [-0.2, 2.2], xticks: [1, 10, 20, 30, 40, 50, 60], yticks: [0, 1, 2], grid: true, xlabel: 't', pad: { l: 28, r: 10, t: 10, b: 22 } });
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = col.muted; ctx.beginPath(); ctx.moveTo(sx(0), sy(1)); ctx.lineTo(sx(T), sy(1)); ctx.stroke(); ctx.restore();
      g.forEach((v, i) => W.dot(ctx, sx(i + 1), sy(Math.max(-0.2, Math.min(2.2, v))), 2.2, W.alpha(col.muted, 0.7)));
      const line = (arr, c) => polyline(ctx, arr.map((v, i) => [i + 1, Math.max(-0.2, Math.min(2.2, v))]), sx, sy, c, 2.2);
      line(m, col.c2); line(mh, col.c1);
      W.text(ctx, '原始 mₜ', sx(4), sy(m[3]) + 14, { color: col.c2, bold: true, size: 13 });
      W.text(ctx, '校正后', sx(3), sy(Math.min(2.1, mh[2])) - 12, { color: col.c1, bold: true, size: 13 });
      const b = st.beta;
      out.innerHTML = '<div class="row">' +
        '<span><span class="k">$t=1$</span> ' + W.tex('m_1=(1-\\beta_1)g_1=' + W.fmt((1 - b) * g[0], 3) + ',\\ \\hat m_1=g_1=' + W.fmt(g[0], 3)) + '</span>' +
        '<span><span class="k">校正因子</span> ' + W.tex('1-\\beta_1^{5}=' + W.fmt(1 - Math.pow(b, 5), 3) + ',\\ 1-\\beta_1^{20}=' + W.fmt(1 - Math.pow(b, 20), 3)) + '</span>' +
        '<span><span class="k">有效窗口</span> ' + W.tex('\\approx 1/(1-\\beta_1)=' + W.fmt(1 / (1 - b), 1)) + ' 步</span></div>';
      out.innerHTML = out.innerHTML.replace('$t=1$', W.tex('t=1'));
    }
    cv.redraw();
    W.caption(body, '灰点：$g_t = 1+\\sigma\\epsilon_t$（真实均值 1）。橙线：原始 EMA $m_t$，从 0 爬升，前若干步系统性偏小；蓝线：校正后的 $\\hat m_t$。$\\beta_1$ 越接近 1，偏差持续越久、$\\hat m_t$ 越平滑。');
  });

  /* ---------- opt-sched: warmup + cosine / linear / inverse-sqrt ---------- */
  Course.widget('opt-sched', (root, o, W) => {
    const body = W.frame(root, o.title || '学习率日程');
    const ctl = W.controls(body);
    const st = { wf: o.warmup ?? 0.05, minr: o.minRatio ?? 0.1, kind: o.kind || 'cos', hover: null };
    const T = 10000, peak = 3e-4;
    W.slider(ctl, { label: 'warmup 比例', min: 0, max: 0.3, step: 0.01, value: st.wf, oninput: (v) => { st.wf = v; cv.redraw(); } });
    W.slider(ctl, { label: '$\\eta_{\\min}/\\eta_{\\max}$', min: 0, max: 0.5, step: 0.01, value: st.minr, oninput: (v) => { st.minr = v; cv.redraw(); } });
    W.seg(ctl, { options: [['cos', 'cosine'], ['lin', 'linear'], ['isqrt', '1/√t']], value: st.kind, aria: '日程类型', onchange: (v) => { st.kind = v; cv.redraw(); } });
    let box = null, SX = null;
    const cv = W.canvas(body, { aspect: 0.42, maxH: 300, minH: 200, draw: paint, aria: '学习率随步数变化', touchAction: 'pan-y', onpointer: (type, x) => {
      if (!SX || !box) return false;
      st.hover = x >= box.l && x <= box.r ? Math.round(SX.inv(x)) : null;
      cv.redraw();
      return false;
    } });
    const out = W.readout(body);
    const lr = (t) => {
      const Tw = Math.round(st.wf * T), mn = st.minr * peak;
      if (st.kind === 'isqrt') { const tw = Math.max(1, Tw); return t <= 0 ? 0 : peak * Math.min(t / tw, Math.sqrt(tw / t)); }
      if (Tw > 0 && t < Tw) return (peak * t) / Tw;
      const p = (t - Tw) / Math.max(1, T - Tw);
      return st.kind === 'cos' ? mn + 0.5 * (peak - mn) * (1 + Math.cos(Math.PI * p)) : peak - (peak - mn) * p;
    };
    function paint(ctx, w, h) {
      const col = W.colors();
      const A = W.axes(ctx, w, h, { x: [0, T], y: [0, peak * 1.08], xticks: [0, 2500, 5000, 7500, 10000], yticks: [0, 1e-4, 2e-4, 3e-4], grid: true, fmt: (v) => (v >= 1 ? (v >= 1000 ? v / 1000 + 'k' : String(v)) : v === 0 ? '0' : (v * 1e4).toFixed(0) + 'e-4'), pad: { l: 40, r: 12, t: 10, b: 22 } });
      SX = A.sx; box = A.box;
      W.curve(ctx, A.sx, A.sy, lr, 0, T, { color: col.c1, width: 2.2, n: 500 });
      const Tw = Math.round(st.wf * T);
      if (Tw > 0) {
        ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = col.muted; ctx.beginPath(); ctx.moveTo(A.sx(Tw), A.box.t); ctx.lineTo(A.sx(Tw), A.box.b); ctx.stroke(); ctx.restore();
        W.text(ctx, 'warmup', A.sx(Tw) + 4, A.box.t + 8, { color: col.muted, size: 11 });
      }
      const ht = st.hover;
      if (ht != null) { W.dot(ctx, A.sx(ht), A.sy(lr(ht)), 4, col.c2, col.bg); }
      const f = (x) => texNum(x);
      let formula;
      if (st.kind === 'isqrt') formula = '\\eta_t=\\eta_{\\max}\\min\\!\\big(t/T_w,\\ \\sqrt{T_w/t}\\big)';
      else if (st.kind === 'cos') formula = '\\eta_t=\\eta_{\\min}+\\tfrac12(\\eta_{\\max}-\\eta_{\\min})\\big(1+\\cos\\tfrac{\\pi (t-T_w)}{T-T_w}\\big)';
      else formula = '\\eta_t=\\eta_{\\max}-(\\eta_{\\max}-\\eta_{\\min})\\tfrac{t-T_w}{T-T_w}';
      out.innerHTML = '<div>' + W.tex(formula + (st.kind !== 'isqrt' ? ',\\quad t\\ge T_w' : '')) + '</div><div class="row">' +
        '<span><span class="k">设置</span> ' + W.tex('T=10^4,\\ T_w=' + Tw + ',\\ \\eta_{\\max}=3\\times10^{-4}') + '</span>' +
        '<span>' + W.tex('\\eta_{T/2}=' + f(lr(T / 2))) + '</span><span>' + W.tex('\\eta_T=' + f(lr(T))) + '</span>' +
        (ht != null ? '<span style="color:' + col.c2 + '">' + W.tex('\\eta_{' + ht + '}=' + f(lr(ht))) + '</span>' : '') +
        (st.kind === 'isqrt' ? '<span class="k">此日程不使用 ' + W.tex('\\eta_{\\min}') + '</span>' : '') + '</div>';
    }
    cv.redraw();
    W.caption(body, '悬停曲线读数。$1/\\sqrt t$ 即 Transformer 原文的日程（按峰值归一化）：$\\text{lrate}=d^{-0.5}\\min(t^{-0.5},\\,t\\cdot T_w^{-1.5})$。');
  });

  /* ---------- opt-clip: clip-by-global-norm vs clip-by-value ---------- */
  Course.widget('opt-clip', (root, o, W) => {
    const body = W.frame(root, o.title || '按范数裁剪 vs 按值裁剪');
    const ctl = W.controls(body);
    const st = { c: o.c ?? 1.5, g: o.g || [3, 1.2] };
    W.slider(ctl, { label: '阈值 $c$', min: 0.3, max: 4, step: 0.05, value: st.c, oninput: (v) => { st.c = v; cv.redraw(); } });
    let V = null;
    const cv = W.canvas(body, { aspect: 0.58, maxH: 380, minH: 240, draw: paint, aria: '梯度裁剪示意', onpointer: (type, x, y) => {
      if (!V) return false;
      if (type === 'down' || type === 'drag') { st.g = [V.sx.inv(x), V.sy.inv(y)]; cv.redraw(); return true; }
      return false;
    } });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      V = view(W, w, h, 0.8, 0.4, w < 500 ? 9 : 10);
      const { sx, sy, ppu } = V;
      ctx.strokeStyle = col.line; ctx.lineWidth = 1;
      for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(sx(i), 0); ctx.lineTo(sx(i), h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, sy(i)); ctx.lineTo(w, sy(i)); ctx.stroke(); }
      ctx.strokeStyle = col.muted; ctx.beginPath(); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), h); ctx.moveTo(0, sy(0)); ctx.lineTo(w, sy(0)); ctx.stroke();
      const c = st.c, g = st.g, n = Math.hypot(g[0], g[1]);
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = col.c3; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(sx(0), sy(0), c * ppu, 0, 2 * Math.PI); ctx.stroke();
      ctx.strokeStyle = col.c2; ctx.strokeRect(sx(-c), sy(c), 2 * c * ppu, 2 * c * ppu); ctx.restore();
      const s = Math.min(1, c / (n || 1));
      const gn = [g[0] * s, g[1] * s];
      const gv = [Math.max(-c, Math.min(c, g[0])), Math.max(-c, Math.min(c, g[1]))];
      W.arrow(ctx, sx(0), sy(0), sx(g[0]), sy(g[1]), W.alpha(col.fg, 0.45), 2);
      W.arrow(ctx, sx(0), sy(0), sx(gv[0]), sy(gv[1]), col.c2, 2.5);
      W.arrow(ctx, sx(0), sy(0), sx(gn[0]), sy(gn[1]), col.c1, 2.5);
      W.dot(ctx, sx(g[0]), sy(g[1]), 5, col.fg, col.bg);
      W.text(ctx, 'g', sx(g[0]) + 8, sy(g[1]) - 8, { color: col.fg, bold: true });
      const ang = (a, b) => { const na = Math.hypot(...a), nb = Math.hypot(...b); return na && nb ? (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (na * nb)))) * 180) / Math.PI : 0; };
      out.innerHTML = '<div class="row">' +
        '<span>' + W.tex('\\|g\\|_2=' + W.fmt(n, 3)) + '</span>' +
        '<span><span class="k">缩放因子</span> ' + W.tex('\\min(1,\\,c/\\|g\\|_2)=' + W.fmt(s, 3)) + '</span>' +
        '<span style="color:' + col.c1 + '">范数裁剪：方向偏转 ' + W.fmt(ang(g, gn), 1) + '°</span>' +
        '<span style="color:' + col.c2 + '">按值裁剪：方向偏转 ' + W.fmt(ang(g, gv), 1) + '°</span></div>';
    }
    cv.redraw();
    W.caption(body, '拖动 $g$ 的端点。蓝：$g\\cdot\\min(1, c/\\|g\\|_2)$，落在绿色圆内且**方向不变**；橙：逐坐标截到 $[-c,c]$，落在方框内但方向会变。实际训练里 $g$ 是**所有参数梯度拼成的一个长向量**，$\\|g\\|_2$ 是全局范数。');
  });

  /* ---------- opt-ridge: norm constraint <-> L2 penalty, KKT at the boundary ---------- */
  Course.widget('opt-ridge', (root, o, W) => {
    const body = W.frame(root, o.title || '约束 $\\|\\theta\\|_2\\le c$ 与惩罚 $\\lambda\\|\\theta\\|_2^2$ 是同一条路径');
    const ctl = W.controls(body);
    const st = { c: o.c ?? 1.3 };
    W.slider(ctl, { label: '半径 $c$', min: 0.2, max: 3.2, step: 0.02, value: st.c, oninput: (v) => { st.c = v; cv.redraw(); } });
    // L(θ) = ½(θ−θ*)ᵀH(θ−θ*), H = R diag(1,6) Rᵀ, rotation 30°
    const ca = Math.cos(Math.PI / 6), sa = Math.sin(Math.PI / 6), e1 = 1, e2 = 6;
    const H = [[e1 * ca * ca + e2 * sa * sa, (e1 - e2) * ca * sa], [(e1 - e2) * ca * sa, e1 * sa * sa + e2 * ca * ca]];
    const ts = [2.2, 1.4];
    const Lf = (x, y) => { const d = [x - ts[0], y - ts[1]]; return 0.5 * (d[0] * (H[0][0] * d[0] + H[0][1] * d[1]) + d[1] * (H[1][0] * d[0] + H[1][1] * d[1])); };
    const Hts = [H[0][0] * ts[0] + H[0][1] * ts[1], H[1][0] * ts[0] + H[1][1] * ts[1]];
    const solve = (lam) => { // (H + 2λI)⁻¹ H θ*
      const a = H[0][0] + 2 * lam, b = H[0][1], d = H[1][1] + 2 * lam, det = a * d - b * b;
      return [(d * Hts[0] - b * Hts[1]) / det, (-b * Hts[0] + a * Hts[1]) / det];
    };
    const nts = Math.hypot(ts[0], ts[1]);
    const lamFor = (c) => {
      if (c >= nts) return 0;
      let lo = 0, hi = 1;
      while (Math.hypot(...solve(hi)) > c) hi *= 2;
      for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (Math.hypot(...solve(mid)) > c) lo = mid; else hi = mid; }
      return (lo + hi) / 2;
    };
    const path = [];
    for (let k = -40; k <= 40; k++) path.push(solve(Math.pow(10, k / 10)));
    path.unshift(ts.slice()); path.push([0, 0]);
    const cv = W.canvas(body, { aspect: 0.62, maxH: 420, minH: 250, draw: paint, aria: '约束与正则化路径' });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const { sx, sy, ppu } = view(W, w, h, 0.9, 0.6, w < 500 ? 6.4 : 7.2);
      drawField(ctx, w, h, sx, sy, Lf, (v) => Math.sqrt(v), 'ridge' + (w < 500 ? 's' : ''), W);
      ctx.strokeStyle = col.muted; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), h); ctx.moveTo(0, sy(0)); ctx.lineTo(w, sy(0)); ctx.stroke();
      polyline(ctx, path, sx, sy, W.alpha(col.c4, 0.85), 2, [6, 4]);
      ctx.save(); ctx.strokeStyle = col.c3; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx(0), sy(0), st.c * ppu, 0, 2 * Math.PI); ctx.stroke(); ctx.restore();
      const lam = lamFor(st.c), th = lam > 0 ? solve(lam) : ts.slice();
      W.dot(ctx, sx(ts[0]), sy(ts[1]), 4, col.fg);
      W.text(ctx, 'θ*', sx(ts[0]) + 8, sy(ts[1]) - 8, { color: col.fg, bold: true });
      const gr = [H[0][0] * (th[0] - ts[0]) + H[0][1] * (th[1] - ts[1]), H[1][0] * (th[0] - ts[0]) + H[1][1] * (th[1] - ts[1])];
      if (lam > 0) {
        const ng = Math.hypot(gr[0], gr[1]) || 1, nt = Math.hypot(th[0], th[1]);
        W.arrow(ctx, sx(th[0]), sy(th[1]), sx(th[0] - (1.3 * gr[0]) / ng), sy(th[1] - (1.3 * gr[1]) / ng), col.c1, 2.5);
        W.arrow(ctx, sx(th[0]), sy(th[1]), sx(th[0] + (0.7 * th[0]) / nt), sy(th[1] + (0.7 * th[1]) / nt), col.c3, 2.5);
      }
      W.dot(ctx, sx(th[0]), sy(th[1]), 5.5, col.c2, col.bg);
      const resid = Math.hypot(gr[0] + 2 * lam * th[0], gr[1] + 2 * lam * th[1]);
      out.innerHTML = '<div class="row">' +
        '<span>' + W.tex('\\|\\theta^*\\|_2=' + W.fmt(nts, 3)) + '</span>' +
        '<span><span class="k">对应惩罚系数</span> ' + W.tex('\\lambda=' + (lam > 0 ? texNum(lam) : '0')) + (lam > 0 ? '' : '（约束不起作用）') + '</span>' +
        '<span>' + W.tex('\\hat\\theta=(' + W.fmt(th[0], 3).replace('−', '-') + ',\\ ' + W.fmt(th[1], 3).replace('−', '-') + '),\\ \\mathcal{L}(\\hat\\theta)=' + W.fmt(Lf(th[0], th[1]), 3)) + '</span>' +
        '<span><span class="k">KKT 残差</span> ' + W.tex('\\|\\nabla\\mathcal{L}+2\\lambda\\hat\\theta\\|=' + texNum(resid < 1e-9 ? 0 : resid)) + '</span></div>';
    }
    cv.redraw();
    W.caption(body, '等高线：$\\mathcal{L}(\\theta)=\\tfrac12(\\theta-\\theta^*)^\\top H(\\theta-\\theta^*)$。紫色虚线：$\\lambda$ 从 0 到 $\\infty$ 时 $\\arg\\min_\\theta \\mathcal{L}+\\lambda\\|\\theta\\|_2^2=(H+2\\lambda I)^{-1}H\\theta^*$ 的轨迹。橙点：约束解，恰好落在这条路径上。在边界上，$-\\nabla\\mathcal{L}$（蓝）与法向 $\\theta$（绿）**共线**，比例就是 $2\\lambda$；$c\\ge\\|\\theta^*\\|$ 时约束不起作用，$\\lambda=0$（互补松弛）。');
  });
})();
