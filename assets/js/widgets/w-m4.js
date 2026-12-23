/* Widgets for module 4 (probability & statistics). */
(function () {
  'use strict';
  const C = window.Course;

  /* erfc with fractional error < 1.2e-7 everywhere (Numerical Recipes erfcc), good in the tails */
  function erfc(x) {
    const z = Math.abs(x), t = 1 / (1 + 0.5 * z);
    const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
      t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0 ? r : 2 - r;
  }
  const Phi = (x) => 0.5 * erfc(-x / Math.SQRT2);   // standard normal CDF
  const Qtail = (x) => 0.5 * erfc(x / Math.SQRT2);  // 1 - Phi(x)
  C.m4 = { erfc, Phi, Qtail };

  function niceTicks(lo, hi, target) {
    const span = hi - lo, raw = span / (target || 5), mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= (target || 5) + 0.5) || 10 * mag;
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }
  const sci = (x) => {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -3) return (+x.toPrecision(3)).toString();
    return (x / Math.pow(10, e)).toFixed(2) + '\\times 10^{' + e + '}';
  };

  /* gauss1d: density vs probability. */
  Course.widget('gauss1d', (root, o, W) => {
    const body = W.frame(root, o.title || '一维高斯：密度不是概率');
    const ctl = W.controls(body);
    let mu = o.mu != null ? o.mu : 0, sg = o.sigma != null ? o.sigma : 1, mode = 'pdf';
    W.slider(ctl, { label: '$\\mu$', min: -3, max: 3, step: 0.05, value: mu, oninput: (v) => { mu = v; cv.redraw(); } });
    W.slider(ctl, { label: '$\\sigma$', min: 0.1, max: 2.5, step: 0.01, value: sg, oninput: (v) => { sg = v; cv.redraw(); } });
    W.seg(ctl, { options: [['pdf', '密度 $p(x)$'], ['cdf', 'CDF $F(x)$']], value: 'pdf', onchange: (v) => { mode = v; cv.redraw(); } });
    const cv = W.canvas(body, { aspect: 0.5, maxH: 330, minH: 220, draw: paint, aria: '一维高斯密度' });
    const out = W.readout(body);

    function paint(ctx, w, h) {
      const c = W.colors();
      const peak = 1 / (sg * Math.sqrt(2 * Math.PI));
      const ymax = mode === 'pdf' ? Math.max(0.5, peak * 1.12) : 1.08;
      const { sx, sy, box } = W.axes(ctx, w, h, { x: [-6, 6], y: [0, ymax], xticks: [-6, -4, -2, 0, 2, 4, 6], yticks: niceTicks(0, ymax, 4), grid: true, pad: { l: 34 } });
      const f = mode === 'pdf' ? (x) => W.normpdf(x, mu, sg) : (x) => Phi((x - mu) / sg);
      ctx.save();
      ctx.beginPath(); ctx.rect(box.l, box.t, box.r - box.l, box.b - box.t); ctx.clip();
      if (mode === 'pdf') {
        const band = (k, a) => {
          const a0 = Math.max(-6, mu - k * sg), a1 = Math.min(6, mu + k * sg);
          ctx.beginPath(); ctx.moveTo(sx(a0), sy(0));
          for (let i = 0; i <= 200; i++) { const x = a0 + ((a1 - a0) * i) / 200; ctx.lineTo(sx(x), sy(f(x))); }
          ctx.lineTo(sx(a1), sy(0)); ctx.closePath(); ctx.fillStyle = W.alpha(c.c1, a); ctx.fill();
        };
        band(2, 0.1); band(1, 0.2);
        if (peak > 1) {
          ctx.setLineDash([5, 4]); ctx.strokeStyle = c.c5; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(box.l, sy(1)); ctx.lineTo(box.r, sy(1)); ctx.stroke(); ctx.setLineDash([]);
          W.text(ctx, 'p = 1', box.r - 4, sy(1) - 8, { color: c.c5, align: 'right', size: 11 });
        }
      } else {
        [[-1, mu - sg], [1, mu + sg]].forEach(([, x]) => {
          ctx.setLineDash([4, 4]); ctx.strokeStyle = c.faint;
          ctx.beginPath(); ctx.moveTo(sx(x), sy(0)); ctx.lineTo(sx(x), sy(f(x))); ctx.lineTo(box.l, sy(f(x))); ctx.stroke(); ctx.setLineDash([]);
          W.dot(ctx, sx(x), sy(f(x)), 3.5, c.c2);
        });
      }
      W.curve(ctx, sx, sy, f, -6, 6, { color: c.c1, width: 2.2, n: 500 });
      ctx.restore();
    }
    function readout() {
      const peak = 1 / (sg * Math.sqrt(2 * Math.PI));
      out.innerHTML = '<div class="row">' + [
        '<span><span class="k">峰值密度</span> ' + W.tex('p(\\mu)=\\tfrac{1}{\\sigma\\sqrt{2\\pi}}=' + W.fmt(peak, 3)) + '</span>',
        '<span><span class="k">±1σ 概率</span> ' + W.tex('\\Pr(|X-\\mu|\\le\\sigma)=' + W.fmt(Phi(1) - Phi(-1), 4)) + '</span>',
        '<span><span class="k">±2σ</span> ' + W.tex(W.fmt(Phi(2) - Phi(-2), 4)) + '</span>',
      ].join('') + '</div>' + (peak > 1 ? '<div class="k">密度峰值超过 1，但曲线下总面积仍是 1——密度的单位是“每单位 $x$ 的概率”。</div>'.replace('$x$', W.tex('x')) : '');
    }
    const r0 = cv.redraw; cv.redraw = () => { r0(); readout(); };
    cv.redraw();
    W.caption(body, '深色带 = $[\\mu-\\sigma,\\mu+\\sigma]$，浅色带 = $\\pm2\\sigma$。改变 $\\mu,\\sigma$：这两块面积（68.3%、95.4%）始终不变。CDF 模式下，$F(\\mu+\\sigma)-F(\\mu-\\sigma)$ 就是那块面积。');
  });

  /* gauss2d: covariance geometry, Cholesky sampling, contour probabilities. */
  Course.widget('gauss2d', (root, o, W) => {
    const body = W.frame(root, o.title || '二维高斯：协方差 = 椭圆');
    const ctl = W.controls(body);
    let s1 = 1.5, s2 = 0.8, rho = 0.6;
    W.slider(ctl, { label: '$\\sigma_1$', min: 0.3, max: 2, step: 0.01, value: s1, oninput: (v) => { s1 = v; draw(); } });
    W.slider(ctl, { label: '$\\sigma_2$', min: 0.3, max: 2, step: 0.01, value: s2, oninput: (v) => { s2 = v; draw(); } });
    W.slider(ctl, { label: '$\\rho$', min: -0.95, max: 0.95, step: 0.01, value: rho, oninput: (v) => { rho = v; draw(); } });
    const cv = W.canvas(body, { aspect: 0.62, maxH: 400, minH: 260, draw: paint, aria: '二维高斯样本与等密度椭圆' });
    const out = W.readout(body);
    const rng = W.rng(11);
    const E = Array.from({ length: 600 }, () => [rng.n(), rng.n()]);

    function paint(ctx, w, h) {
      const c = W.colors();
      const sc = Math.min(w / 10, h / 7.2), cx = w / 2, cy = h / 2;
      const X = (x) => cx + x * sc, Y = (y) => cy - y * sc;
      // L = chol(Sigma)
      const L = [[s1, 0], [rho * s2, s2 * Math.sqrt(1 - rho * rho)]];
      const tf = (e) => [L[0][0] * e[0], L[1][0] * e[0] + L[1][1] * e[1]];
      ctx.strokeStyle = c.line; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke();
      E.forEach((e) => { const p = tf(e); const r2 = e[0] * e[0] + e[1] * e[1]; W.dot(ctx, X(p[0]), Y(p[1]), 1.9, W.alpha(r2 <= 1 ? c.c2 : c.c1, 0.55)); });
      [1, 2].forEach((k) => {
        ctx.strokeStyle = k === 1 ? c.c2 : c.c3; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i <= 160; i++) { const t = (i / 160) * 2 * Math.PI; const p = tf([k * Math.cos(t), k * Math.sin(t)]); i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }
        ctx.stroke();
      });
      const eg = W.eigSym2(s1 * s1, rho * s1 * s2, s2 * s2);
      eg.vecs.forEach((v, i) => { const l = Math.sqrt(eg.vals[i]); W.arrow(ctx, cx, cy, X(v[0] * l), Y(v[1] * l), c.c5, 2); });
      const inside = E.filter((e) => e[0] * e[0] + e[1] * e[1] <= 1).length / E.length;
      const in2 = E.filter((e) => e[0] * e[0] + e[1] * e[1] <= 4).length / E.length;
      const f = (x) => W.fmt(x, 2).replace('−', '-');
      const cov = rho * s1 * s2;
      out.innerHTML = '<div class="row">' + [
        W.tex(`\\Sigma=\\begin{bmatrix}${f(s1 * s1)} & ${f(cov)}\\\\ ${f(cov)} & ${f(s2 * s2)}\\end{bmatrix}`),
        '<span><span class="k">特征值</span> ' + W.tex(`\\lambda=${f(eg.vals[0])},\\ ${f(eg.vals[1])}`) + '</span>',
        '<span><span class="k">样本落在橙色椭圆内</span> ' + W.tex(W.fmt(inside * 100, 1) + '\\%') + ' <span class="k">（理论 ' + W.tex('1-e^{-1/2}\\approx 39.3\\%') + '）</span></span>',
        '<span><span class="k">绿色椭圆内</span> ' + W.tex(W.fmt(in2 * 100, 1) + '\\%') + ' <span class="k">（理论 ' + W.tex('1-e^{-2}\\approx 86.5\\%') + '）</span></span>',
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '样本由 $x=L\\varepsilon,\\ \\varepsilon\\sim\\mathcal{N}(0,I),\\ \\Sigma=LL^\\top$（Cholesky）生成。椭圆是 $x^\\top\\Sigma^{-1}x=1$ 与 $=4$ 的等密度线；红色箭头沿特征向量、长度 $\\sqrt{\\lambda}$。注意：二维中“1 个标准差”的椭圆只装 39%，不是一维的 68%。');
  });

  /* mcest: Monte Carlo running mean with ±σ/√n band. */
  Course.widget('mcest', (root, o, W) => {
    const body = W.frame(root, o.title || '蒙特卡洛：误差按 $1/\\sqrt{N}$ 缩小');
    const ctl = W.controls(body);
    const FS = {
      sq: { label: '$x^2$', f: (x) => x * x, truth: 1, sd: Math.SQRT2, tex: '\\mathbb{E}[X^2]=1', exact: true },
      exp: { label: '$e^{x}$', f: (x) => Math.exp(x), truth: Math.exp(0.5), sd: Math.sqrt(Math.E * Math.E - Math.E), tex: '\\mathbb{E}[e^X]=e^{1/2}' },
      ind: { label: '$\\mathbb{1}[x>1]$', f: (x) => (x > 1 ? 1 : 0), truth: Qtail(1), sd: Math.sqrt(Qtail(1) * (1 - Qtail(1))), tex: '\\Pr(X>1)' },
    };
    let k = 3, fk = 'sq', seed = 1, xs = [];
    const NMAX = 10000;
    const gen = () => { const r = W.rng(1000 + seed * 7919); xs = Array.from({ length: NMAX }, () => r.n()); };
    gen();
    W.slider(ctl, { label: '$N$', min: 1, max: 4, step: 0.05, value: k, fmt: (v) => String(Math.round(Math.pow(10, v))), oninput: (v) => { k = v; cv.redraw(); } });
    W.seg(ctl, { options: Object.entries(FS).map(([key, v]) => [key, v.label]), value: fk, onchange: (v) => { fk = v; cv.redraw(); } });
    W.buttons(ctl, [['换一组样本', () => { seed++; gen(); cv.redraw(); }]]);
    const cv = W.canvas(body, { aspect: 0.5, maxH: 320, minH: 220, draw: paint, aria: '蒙特卡洛估计收敛曲线' });
    const out = W.readout(body);

    function paint(ctx, w, h) {
      const c = W.colors(), F = FS[fk], N = Math.round(Math.pow(10, k));
      const half = 2.6 * F.sd / Math.sqrt(4);
      const y0 = F.truth - half, y1 = F.truth + half;
      const { sx, sy, box } = W.axes(ctx, w, h, { x: [0, 4], y: [y0, y1], xticks: [], yticks: niceTicks(y0, y1, 4), grid: true, zeroAxis: false, pad: { l: 40, b: 26 } });
      ['1', '10', '100', '1k', '10k'].forEach((lab, i) => {
        ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(sx(i)) + 0.5, box.t); ctx.lineTo(Math.round(sx(i)) + 0.5, box.b); ctx.stroke();
        W.text(ctx, lab, sx(i), box.b + 12, { color: c.muted, size: 11, align: 'center' });
      });
      ctx.save(); ctx.beginPath(); ctx.rect(box.l, box.t, box.r - box.l, box.b - box.t); ctx.clip();
      const band = (m, a) => {
        ctx.beginPath();
        for (let i = 0; i <= 200; i++) { const L = (4 * i) / 200, n = Math.pow(10, L); const y = F.truth + m * F.sd / Math.sqrt(n); i ? ctx.lineTo(sx(L), sy(y)) : ctx.moveTo(sx(L), sy(y)); }
        for (let i = 200; i >= 0; i--) { const L = (4 * i) / 200, n = Math.pow(10, L); ctx.lineTo(sx(L), sy(F.truth - m * F.sd / Math.sqrt(n))); }
        ctx.closePath(); ctx.fillStyle = W.alpha(c.c3, a); ctx.fill();
      };
      band(2, 0.1); band(1, 0.18);
      ctx.strokeStyle = c.c3; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(box.l, sy(F.truth)); ctx.lineTo(box.r, sy(F.truth)); ctx.stroke(); ctx.setLineDash([]);
      let s = 0; ctx.strokeStyle = c.c1; ctx.lineWidth = 1.8; ctx.beginPath();
      for (let i = 1; i <= N; i++) { s += F.f(xs[i - 1]); const X = sx(Math.log10(i)), Y = sy(s / i); i === 1 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); }
      ctx.stroke();
      ctx.restore();
      W.text(ctx, 'n', box.r - 2, box.b - 9, { color: c.muted, align: 'right', size: 11 });
      const est = s / N;
      out.innerHTML = '<div class="row">' + [
        '<span><span class="k">目标</span> ' + W.tex(F.exact ? F.tex : F.tex + '\\approx' + W.fmt(F.truth, 4)) + '</span>',
        '<span><span class="k">估计</span> ' + W.tex('\\hat\\mu_{' + N + '}=' + W.fmt(est, 4)) + '</span>',
        '<span><span class="k">实际误差</span> ' + W.tex(W.fmt(Math.abs(est - F.truth), 4)) + '</span>',
        '<span><span class="k">标准误差</span> ' + W.tex('\\sigma_f/\\sqrt{N}=' + W.fmt(F.sd / Math.sqrt(N), 4)) + '</span>',
      ].join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '$X\\sim\\mathcal{N}(0,1)$。蓝线是前 $n$ 个样本的均值；绿带是 $\\pm\\sigma_f/\\sqrt{n}$ 与 $\\pm2\\sigma_f/\\sqrt{n}$。$e^X$ 的方差大（$\\sigma_f\\approx2.16$），同样的 $N$ 下更抖。');
  });

  /* impsamp: rare-event probability P(X>3), naive MC vs importance sampling with q = N(mu_q, 1). */
  Course.widget('impsamp', (root, o, W) => {
    const body = W.frame(root, o.title || '重要性采样：估计 $\\Pr(X>3)$');
    const ctl = W.controls(body);
    let mq = 3, k = 3, seed = 1;
    const T = 3, P = Qtail(T);
    W.slider(ctl, { label: '$q$ 的均值 $\\mu_q$', min: 0, max: 5, step: 0.05, value: mq, oninput: (v) => { mq = v; cv.redraw(); } });
    W.slider(ctl, { label: '$N$', min: 2, max: 4, step: 0.05, value: k, fmt: (v) => String(Math.round(Math.pow(10, v))), oninput: (v) => { k = v; cv.redraw(); } });
    W.buttons(ctl, [['换一组样本', () => { seed++; cv.redraw(); }]]);
    const cv = W.canvas(body, { aspect: 0.45, maxH: 300, minH: 200, draw: paint, aria: '目标分布与提议分布' });
    const out = W.readout(body);

    function paint(ctx, w, h) {
      const c = W.colors(), N = Math.round(Math.pow(10, k));
      const { sx, sy, box } = W.axes(ctx, w, h, { x: [-4, 8], y: [0, 0.45], xticks: [-4, -2, 0, 2, 4, 6, 8], yticks: [0, 0.2, 0.4], grid: true, pad: { l: 32 } });
      ctx.save(); ctx.beginPath(); ctx.rect(box.l, box.t, box.r - box.l, box.b - box.t); ctx.clip();
      ctx.fillStyle = W.alpha(c.c5, 0.18); ctx.fillRect(sx(T), box.t, box.r - sx(T), box.b - box.t);
      W.curve(ctx, sx, sy, (x) => W.normpdf(x, 0, 1), -4, 8, { color: c.c1, width: 2.2 });
      W.curve(ctx, sx, sy, (x) => W.normpdf(x, mq, 1), -4, 8, { color: c.c2, width: 2, dash: [6, 4] });
      ctx.restore();
      W.text(ctx, 'p = N(0,1)', sx(-0.2), sy(0.42), { color: c.c1, size: 12, bold: true, align: 'right' });
      W.text(ctx, 'q = N(μq,1)', Math.min(box.r - 4, sx(mq) + 8), sy(0.42), { color: c.c2, size: 12, bold: true, align: sx(mq) + 90 > box.r ? 'right' : 'left' });
      W.text(ctx, 'x > 3', sx(T) + 4, box.b - 10, { color: c.c5, size: 11 });
      // samples
      const r1 = W.rng(500 + seed * 104729), r2 = W.rng(900 + seed * 1299709);
      let hit = 0, isum = 0;
      for (let i = 0; i < N; i++) { if (r1.n() > T) hit++; const x = mq + r2.n(); if (x > T) isum += Math.exp(-mq * x + mq * mq / 2); }
      const naive = hit / N, is = isum / N;
      // exact per-sample second moment under q: e^{mu^2} * Q(T + mu)
      const varIS = Math.max(0, Math.exp(mq * mq) * Qtail(T + mq) - P * P), varN = P * (1 - P);
      const rel = (v) => Math.sqrt(v / N) / P;
      out.innerHTML = '<div class="row">' + [
        '<span><span class="k">真值</span> ' + W.tex('\\Pr(X>3)=' + sci(P)) + '</span>',
        '<span><span class="k">朴素 MC</span> ' + W.tex('\\hat P=' + sci(naive)) + ' <span class="k">相对误差 ±' + W.fmt(rel(varN) * 100, 0) + '%</span></span>',
        '<span><span class="k">重要性采样</span> ' + W.tex('\\hat P_{\\text{IS}}=' + sci(is)) + ' <span class="k">相对误差 ±' + (rel(varIS) * 100 >= 1000 ? '>999' : W.fmt(rel(varIS) * 100, 1)) + '%</span></span>',
        '<span><span class="k">方差缩小</span> ' + W.tex((varIS > 0 ? W.fmt(varN / varIS, 0) : '\\infty') + '\\times') + '</span>',
      ].join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '朴素 MC 从 $p$ 采样，几乎采不到 $x>3$；IS 从 $q$ 采样再乘权重 $w(x)=p(x)/q(x)=e^{-\\mu_q x+\\mu_q^2/2}$。相对误差是理论标准误差 / 真值（随 $N$ 按 $1/\\sqrt N$ 缩小）。把 $\\mu_q$ 推过约 3.2 会过冲：方差又开始变大。');
  });

  /* markov: 3-state chain converging to its stationary distribution. P = s I + (1 - s) Q. */
  Course.widget('markov', (root, o, W) => {
    const body = W.frame(root, o.title || '马尔可夫链：$\\pi_{t+1}=\\pi_t P$ 收敛到平稳分布');
    const ctl = W.controls(body);
    const Q = [[0.1, 0.6, 0.3], [0.4, 0.2, 0.4], [0.5, 0.3, 0.2]];
    let s = 0, init = 0;
    W.slider(ctl, { label: '自转移 $s$', min: 0, max: 0.95, step: 0.01, value: s, oninput: (v) => { s = v; cv.redraw(); } });
    W.seg(ctl, { options: [[0, '从 A 出发'], [1, '从 B'], [2, '从 C']], value: 0, onchange: (v) => { init = v; cv.redraw(); } });
    const cv = W.canvas(body, { aspect: 0.48, maxH: 300, minH: 210, draw: paint, aria: '状态分布随时间变化' });
    const out = W.readout(body);
    const step = (pi, P) => [0, 1, 2].map((j) => pi[0] * P[0][j] + pi[1] * P[1][j] + pi[2] * P[2][j]);
    let st = [1 / 3, 1 / 3, 1 / 3];
    for (let i = 0; i < 5000; i++) st = step(st, Q);
    const TMAX = 30;

    function paint(ctx, w, h) {
      const c = W.colors(), cols = [c.c1, c.c2, c.c3];
      const P = Q.map((r, i) => r.map((v, j) => s * (i === j ? 1 : 0) + (1 - s) * v));
      const traj = [[0, 1, 2].map((j) => (j === init ? 1 : 0))];
      for (let t = 1; t <= TMAX; t++) traj.push(step(traj[t - 1], P));
      const { sx, sy } = W.axes(ctx, w, h, { x: [0, TMAX], y: [0, 1], xticks: [0, 5, 10, 15, 20, 25, 30], yticks: [0, 0.5, 1], grid: true, pad: { l: 30 }, xlabel: 't' });
      [0, 1, 2].forEach((j) => {
        ctx.setLineDash([5, 4]); ctx.strokeStyle = W.alpha(cols[j], 0.7); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(sx(0), sy(st[j])); ctx.lineTo(sx(TMAX), sy(st[j])); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = cols[j]; ctx.lineWidth = 2; ctx.beginPath();
        traj.forEach((p, t) => (t ? ctx.lineTo(sx(t), sy(p[j])) : ctx.moveTo(sx(t), sy(p[j]))));
        ctx.stroke();
        traj.forEach((p, t) => W.dot(ctx, sx(t), sy(p[j]), 2.2, cols[j]));
        W.text(ctx, '■ ' + 'ABC'[j], sx(TMAX) - 4 - (2 - j) * 34, sy(1) + 2, { color: cols[j], bold: true, align: 'right', size: 12, base: 'top' });
      });
      const d10 = traj[10].reduce((a, v, j) => a + Math.abs(v - st[j]), 0);
      const f = (x) => W.fmt(x, 2).replace('−', '-');
      out.innerHTML = '<div class="row">' + [
        W.tex('P=\\begin{bmatrix}' + P.map((r) => r.map(f).join(' & ')).join('\\\\') + '\\end{bmatrix}'),
        '<span><span class="k">平稳分布</span> ' + W.tex('\\pi=(' + st.map((v) => W.fmt(v, 3)).join(',\\ ') + ')') + '</span>',
        '<span><span class="k">第 10 步的距离</span> ' + W.tex('\\|\\pi_{10}-\\pi\\|_1=' + sci(d10)) + '</span>',
      ].join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '$P_{ij}=\\Pr(X_{t+1}=j\\mid X_t=i)$，每行和为 1，分布是**行向量**、右乘 $P$。增大自转移 $s$（$P=sI+(1-s)Q$）只会**减慢**收敛，平稳分布不变：$\\pi Q=\\pi\\Rightarrow\\pi P=s\\pi+(1-s)\\pi Q=\\pi$。');
  });
})();
