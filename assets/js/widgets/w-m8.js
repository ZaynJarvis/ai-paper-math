/* Widgets for module 8 (VAE / diffusion / RL / preference alignment). */
(function () {
  'use strict';
  const C = window.Course;
  const LOG2PI = Math.log(2 * Math.PI);
  const sigmoid = (u) => (u >= 0 ? 1 / (1 + Math.exp(-u)) : Math.exp(u) / (1 + Math.exp(u)));
  const softplus = (u) => (u > 0 ? u + Math.log1p(Math.exp(-u)) : Math.log1p(Math.exp(u))); // log(1+e^u)
  const niceTicks = (lo, hi) => {
    const raw = (hi - lo) / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    const step = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.abs(v) < 1e-9 ? 0 : v);
    return out;
  };
  const clipBox = (ctx, box) => { ctx.save(); ctx.beginPath(); ctx.rect(box.l, box.t - 1, box.r - box.l, box.b - box.t + 2); ctx.clip(); };

  /* ---------------------------------------------------------------
   * elbo-gap: exact ELBO decomposition in a 1-D linear-Gaussian model
   *   p(z)=N(0,1), p(x|z)=N(x; a z, s2) with a=2, s2=1
   *   p(x)=N(0, a^2+s2);  p(z|x)=N(a x/(s2+a^2), s2/(s2+a^2))
   *   q(z|x)=N(m, v):  ELBO = E_q[log p(x|z)] - KL(q||p(z));  gap = KL(q||p(z|x))
   * --------------------------------------------------------------- */
  Course.widget('elbo-gap', (root, o, W) => {
    const body = W.frame(root, o.title || '$\\log p(x) = \\mathrm{ELBO} + \\mathrm{KL}(q\\,\\|\\,p(z\\mid x))$：调 $q$ 看缺口');
    const ctl = W.controls(body);
    const a = 2, s2 = 1;
    let m = -0.5, sd = 1, x = 1.5;
    const sM = W.slider(ctl, { label: '$q$ 的均值 $m$', min: -2, max: 2, step: 0.01, value: m, oninput: (v) => { m = v; draw(); } });
    const sS = W.slider(ctl, { label: '$q$ 的标准差 $s$', min: 0.1, max: 1.5, step: 0.01, value: sd, oninput: (v) => { sd = v; draw(); } });
    W.slider(ctl, { label: '观测 $x$', min: -3, max: 3, step: 0.1, value: x, oninput: (v) => { x = v; draw(); } });
    W.buttons(body, [['令 $q$ = 真实后验', () => { const p = post(); m = p.mean; sd = Math.sqrt(p.v); sM.set(+m.toFixed(2)); sS.set(+sd.toFixed(2)); draw(); }]]);
    const cv = W.canvas(body, { aspect: 0.55, maxH: 380, minH: 270, draw: paint, aria: 'ELBO 缺口示意图' });
    const out = W.readout(body);

    function post() { const prec = 1 + (a * a) / s2; return { mean: (a * x) / s2 / prec, v: 1 / prec }; }
    function calc() {
      const v = sd * sd, p = post();
      const logpx = -0.5 * Math.log(2 * Math.PI * (a * a + s2)) - (x * x) / (2 * (a * a + s2));
      const rec = -0.5 * Math.log(2 * Math.PI * s2) - ((x - a * m) ** 2 + a * a * v) / (2 * s2);
      const klPrior = 0.5 * (v + m * m - 1 - Math.log(v));
      const elbo = rec - klPrior;
      const gap = 0.5 * (Math.log(p.v / v) + (v + (m - p.mean) ** 2) / p.v - 1);
      return { v, p, logpx, rec, klPrior, elbo, gap };
    }
    function paint(ctx, w, h) {
      const col = W.colors(), r = calc();
      const lineH = 58;
      const ax = W.axes(ctx, w, h, { x: [-3, 3], y: [0, 1.6], pad: { l: 34, r: 12, t: 10, b: lineH + 20 }, xticks: [-3, -2, -1, 0, 1, 2, 3], yticks: [0, 0.5, 1, 1.5], grid: true, xlabel: 'z' });
      clipBox(ctx, ax.box);
      W.curve(ctx, ax.sx, ax.sy, (z) => W.normpdf(z, 0, 1), -3, 3, { color: col.faint, width: 1.5, dash: [5, 4] });
      W.curve(ctx, ax.sx, ax.sy, (z) => W.normpdf(z, r.p.mean, Math.sqrt(r.p.v)), -3, 3, { color: col.c1, width: 2, fill: W.alpha(col.c1, 0.14) });
      W.curve(ctx, ax.sx, ax.sy, (z) => W.normpdf(z, m, sd), -3, 3, { color: col.c2, width: 2.5, n: 500 });
      ctx.restore();
      // legend
      const lx = ax.box.l + 8;
      [[col.c1, '真实后验 p(z|x)'], [col.c2, '近似 q(z|x)'], [col.faint, '先验 p(z)']].forEach(([c, t], i) => {
        ctx.fillStyle = c; ctx.fillRect(lx, 14 + i * 16, 12, 3);
        W.text(ctx, t, lx + 18, 16 + i * 16, { color: col.muted, size: 11 });
      });
      // number line for log p(x), ELBO
      const y0 = h - lineH + 18, lo = -10, hi = 0;
      const nx = W.scale(lo, hi, ax.box.l, ax.box.r);
      ctx.strokeStyle = col.muted; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ax.box.l, y0); ctx.lineTo(ax.box.r, y0); ctx.stroke();
      for (let t = lo; t <= hi; t += 2) { ctx.beginPath(); ctx.moveTo(nx(t), y0 - 3); ctx.lineTo(nx(t), y0 + 3); ctx.stroke(); W.text(ctx, String(t).replace('-', '−'), nx(t), y0 + 13, { color: col.muted, size: 10, align: 'center' }); }
      const ex = nx(Math.max(lo, r.elbo)), px = nx(r.logpx);
      ctx.fillStyle = W.alpha(col.c5, 0.25); ctx.fillRect(Math.min(ex, px), y0 - 7, Math.abs(px - ex), 14);
      W.dot(ctx, px, y0, 5, col.c1);
      W.dot(ctx, ex, y0, 5, col.c2);
      W.text(ctx, 'log p(x)', px, y0 - 16, { color: col.c1, size: 11, align: 'center', bold: true });
      W.text(ctx, (r.elbo < lo ? '◀ ' : '') + 'ELBO', ex, y0 - 16, { color: col.c2, size: 11, align: r.elbo < lo ? 'left' : 'center', bold: true });
      const f = (v) => W.fmt(v, 3).replace('−', '-');
      out.innerHTML = '<div class="row">' + [
        W.tex(`\\underbrace{${f(r.logpx)}}_{\\log p(x)} = \\underbrace{${f(r.elbo)}}_{\\text{ELBO}} + \\underbrace{${f(r.gap)}}_{\\mathrm{KL}(q\\,\\|\\,p(z\\mid x))}`),
        W.tex(`\\text{ELBO} = \\underbrace{${f(r.rec)}}_{\\mathbb{E}_q[\\log p(x\\mid z)]} - \\underbrace{${f(r.klPrior)}}_{\\mathrm{KL}(q\\,\\|\\,p(z))}`),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '模型：$p(z)=\\mathcal{N}(0,1)$，$p(x\\mid z)=\\mathcal{N}(2z,1)$，所以 $\\log p(x)$ 与真实后验都有闭式。$\\log p(x)$ 不随 $q$ 变；移动 $q$ 只改变 ELBO 与缺口的分配。缺口（红色段）恰为 $\\mathrm{KL}(q\\,\\|\\,p(z\\mid x))$，在 $q$ 等于后验时归零。');
  });

  /* ---------------------------------------------------------------
   * diff-forward: marginal q(x_t) of a 1-D Gaussian-mixture under the
   * DDPM forward process. x_0 ~ sum_k w_k N(mu_k, s^2)  =>
   * q(x_t) = sum_k w_k N( sqrt(abar_t) mu_k , abar_t s^2 + 1 - abar_t ).
   * --------------------------------------------------------------- */
  Course.widget('diff-forward', (root, o, W) => {
    const body = W.frame(root, o.title || '前向加噪：$q(x_t)$ 如何从数据分布变成 $\\mathcal{N}(0,1)$');
    const ctl = W.controls(body);
    const T = 1000;
    const wts = [0.3, 0.5, 0.2], mus = [-2, 0.4, 2.2], s0 = 0.25;
    const sched = { linear: abarLinear(), cosine: abarCosine() };
    let t = 100, kind = 'linear';
    W.slider(ctl, { label: '步数 $t$', min: 0, max: T, step: 1, value: t, fmt: (v) => String(v), oninput: (v) => { t = Math.round(v); draw(); } });
    W.seg(ctl, { options: [['linear', '线性 β（DDPM）'], ['cosine', '余弦 ᾱ']], value: kind, aria: '噪声日程', onchange: (v) => { kind = v; draw(); } });
    const cv = W.canvas(body, { aspect: 0.66, maxH: 440, minH: 320, draw: paint, aria: '前向扩散边缘分布' });
    const out = W.readout(body);
    // fixed samples (x0, eps): x_t = sqrt(abar) x0 + sqrt(1-abar) eps is a sample from q(x_t) for every t
    const rng = W.rng(7), N = 160, samples = [];
    for (let i = 0; i < N; i++) {
      const u = rng.u(); let k = 0, acc = wts[0]; while (u > acc && k < 2) { k++; acc += wts[k]; }
      samples.push([mus[k] + s0 * rng.n(), rng.n()]);
    }
    function abarLinear() {
      const ab = [1]; let p = 1, betas = [0];
      for (let i = 1; i <= T; i++) { const b = 1e-4 + ((0.02 - 1e-4) * (i - 1)) / (T - 1); betas.push(b); p *= 1 - b; ab.push(p); }
      return { ab, betas };
    }
    function abarCosine() {
      const s = 0.008, f = (i) => Math.cos(((i / T + s) / (1 + s)) * (Math.PI / 2)) ** 2;
      const ab = [1], betas = [0]; let p = 1;
      for (let i = 1; i <= T; i++) { const b = Math.min(1 - f(i) / f(i - 1), 0.999); betas.push(b); p *= 1 - b; ab.push(p); }
      return { ab, betas };
    }
    function paint(ctx, w, h) {
      const col = W.colors(), S = sched[kind], ab = S.ab[t];
      const split = Math.round(h * 0.64);
      const A = W.axes(ctx, w, h, { x: [-4, 4], y: [0, 0.85], pad: { l: 34, r: 20, t: 10, b: h - split + 22 }, xticks: [-4, -2, 0, 2, 4], yticks: [0, 0.4, 0.8], grid: true, xlabel: 'x' });
      clipBox(ctx, A.box);
      const mix0 = (x) => wts.reduce((acc, wk, k) => acc + wk * W.normpdf(x, mus[k], s0), 0);
      const mixT = (x) => wts.reduce((acc, wk, k) => acc + wk * W.normpdf(x, Math.sqrt(ab) * mus[k], Math.sqrt(ab * s0 * s0 + 1 - ab)), 0);
      W.curve(ctx, A.sx, A.sy, mix0, -4, 4, { color: W.alpha(col.c4, 0.55), width: 1.2, n: 500 });
      W.curve(ctx, A.sx, A.sy, (x) => W.normpdf(x, 0, 1), -4, 4, { color: col.faint, width: 1.5, dash: [5, 4] });
      W.curve(ctx, A.sx, A.sy, mixT, -4, 4, { color: col.c1, width: 2.5, n: 500, fill: W.alpha(col.c1, 0.12) });
      ctx.restore();
      // rug of samples
      ctx.strokeStyle = W.alpha(col.c2, 0.55); ctx.lineWidth = 1;
      samples.forEach(([x0, e]) => { const xt = Math.sqrt(ab) * x0 + Math.sqrt(1 - ab) * e; if (xt < -4 || xt > 4) return; const X = A.sx(xt); ctx.beginPath(); ctx.moveTo(X, A.box.b - 9); ctx.lineTo(X, A.box.b - 1); ctx.stroke(); });
      const lx = A.box.l + 8;
      [[col.c1, 'q(xₜ)'], [W.alpha(col.c4, 0.8), 'q(x₀) 数据'], [col.faint, 'N(0,1)']].forEach(([c, s], i) => { ctx.fillStyle = c; ctx.fillRect(lx, 14 + i * 16, 12, 3); W.text(ctx, s, lx + 18, 16 + i * 16, { color: col.muted, size: 11 }); });
      // schedule panel
      const B = W.axes(ctx, w, h, { x: [0, T], y: [0, 1], pad: { l: 34, r: 20, t: split + 8, b: 22 }, xticks: [0, 250, 500, 750, 1000], yticks: [0, 0.5, 1], grid: true, fmt: (v) => String(+v.toFixed(2)) });
      W.curve(ctx, B.sx, B.sy, (i) => S.ab[Math.round(i)], 0, T, { color: col.c3, width: 2, n: 400 });
      W.curve(ctx, B.sx, B.sy, (i) => 1 - S.ab[Math.round(i)], 0, T, { color: col.c5, width: 1.5, n: 400, dash: [4, 3] });
      ctx.strokeStyle = col.muted; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(B.sx(t), B.box.t); ctx.lineTo(B.sx(t), B.box.b); ctx.stroke(); ctx.setLineDash([]);
      W.dot(ctx, B.sx(t), B.sy(ab), 4, col.c3);
      W.text(ctx, 'ᾱₜ', B.box.r - 4, B.sy(0.12), { color: col.c3, size: 11, bold: true, align: 'right' });
      W.text(ctx, '1 − ᾱₜ', B.box.r - 4, B.sy(0.86), { color: col.c5, size: 11, bold: true, align: 'right' });
      const f = (v, d) => (v !== 0 && Math.abs(v) < 1e-3 ? v.toExponential(2).replace('e', '\\times10^{') + '}' : W.fmt(v, d || 4));
      out.innerHTML = '<div class="row">' + [
        W.tex(`t=${t}`), W.tex(`\\beta_t=${f(S.betas[t])}`), W.tex(`\\bar\\alpha_t=${f(ab)}`),
        W.tex(`\\sqrt{\\bar\\alpha_t}=${f(Math.sqrt(ab), 3)}`), W.tex(`\\sqrt{1-\\bar\\alpha_t}=${f(Math.sqrt(1 - ab), 3)}`),
        W.tex(`\\mathrm{SNR}=\\tfrac{\\bar\\alpha_t}{1-\\bar\\alpha_t}=${t === 0 ? '\\infty' : f(ab / (1 - ab), 3)}`),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '数据是三峰混合 $q(x_0)$。由闭式 $q(x_t\\mid x_0)=\\mathcal{N}(\\sqrt{\\bar\\alpha_t}x_0,(1-\\bar\\alpha_t))$，混合的每一峰被缩向 0、同时被加宽。线性日程：$\\beta_1=10^{-4}\\to\\beta_T=0.02$，$T=1000$（DDPM）；余弦日程来自 Nichol & Dhariwal (2021)。下方刻线是 160 个样本 $x_t=\\sqrt{\\bar\\alpha_t}x_0+\\sqrt{1-\\bar\\alpha_t}\\,\\epsilon$（每点固定一组 $x_0,\\epsilon$，所以它们是各 $t$ 的边缘样本，而非同一条马尔可夫链轨迹）。');
  });

  /* ---------------------------------------------------------------
   * pg-bandit: REINFORCE single-sample gradient estimator on a 2-armed bandit
   *   pi(a=1)=sigmoid(theta); rewards r|a ~ N(c + [a=1], sr^2)
   *   g = (r - b) d/dtheta log pi(a) ;  d log pi(1) = 1-p, d log pi(0) = -p
   *   E[g] = p(1-p)  (independent of b);  baselines: b=0 vs b=V=c+p
   * --------------------------------------------------------------- */
  Course.widget('pg-bandit', (root, o, W) => {
    const body = W.frame(root, o.title || '基线不改变均值，只改变方差：双臂老虎机上的 REINFORCE');
    const ctl = W.controls(body);
    let c = 5, th = 0, seed = 1;
    const sr = 0.5, M = 2000;
    W.slider(ctl, { label: '奖励整体偏移 $c$', min: 0, max: 10, step: 0.1, value: c, oninput: (v) => { c = v; draw(); } });
    W.slider(ctl, { label: '策略参数 $\\theta$', min: -3, max: 3, step: 0.05, value: th, oninput: (v) => { th = v; draw(); } });
    W.buttons(body, [['重新采样', () => { seed++; draw(); }]]);
    const cv = W.canvas(body, { aspect: 0.5, maxH: 340, minH: 250, draw: paint, aria: '梯度估计直方图' });
    const out = W.readout(body);

    function stats(b) {
      const p = sigmoid(th), r1 = c + 1, r0 = c;
      const eg = p * (1 - p);
      const eg2 = p * (1 - p) ** 2 * ((r1 - b) ** 2 + sr * sr) + (1 - p) * p * p * ((r0 - b) ** 2 + sr * sr);
      return { mean: eg, sd: Math.sqrt(Math.max(0, eg2 - eg * eg)) };
    }
    function simulate(b) {
      const rng = W.rng(1000 * seed + 17), p = sigmoid(th), g = [];
      for (let i = 0; i < M; i++) {
        const a1 = rng.u() < p, r = (a1 ? c + 1 : c) + sr * rng.n();
        g.push((r - b) * (a1 ? 1 - p : -p));
      }
      return g;
    }
    function paint(ctx, w, h) {
      const col = W.colors(), p = sigmoid(th), V = c + p;
      const s0 = stats(0), s1 = stats(V), g0 = simulate(0), g1 = simulate(V);
      const all = g0.concat(g1), mn = Math.min(...all), mx = Math.max(...all), padx = 0.06 * (mx - mn || 1);
      const lo = mn - padx, hi = mx + padx, nb = 48, bw = (hi - lo) / nb;
      const hist = (g) => { const hh = new Array(nb).fill(0); g.forEach((v) => { const k = Math.floor((v - lo) / bw); if (k >= 0 && k < nb) hh[k]++; }); return hh.map((n) => n / (M * bw)); };
      const h0 = hist(g0), h1 = hist(g1), ymax = Math.max(...h0, ...h1) * 1.12 || 1;
      const A = W.axes(ctx, w, h, { x: [lo, hi], y: [0, ymax], pad: { l: 40, r: 12, t: 12, b: 24 }, xticks: niceTicks(lo, hi), yticks: [], grid: false, fmt: (v) => W.fmt(v, 2), xlabel: 'g' });
      const bars = (hh, color) => {
        ctx.beginPath(); ctx.moveTo(A.sx(lo), A.sy(0));
        hh.forEach((d, k) => { ctx.lineTo(A.sx(lo + k * bw), A.sy(d)); ctx.lineTo(A.sx(lo + (k + 1) * bw), A.sy(d)); });
        ctx.lineTo(A.sx(hi), A.sy(0)); ctx.closePath();
        ctx.fillStyle = W.alpha(color, 0.18); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
      };
      bars(h0, col.c2); bars(h1, col.c1);
      ctx.strokeStyle = col.fg; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(A.sx(s0.mean), A.box.t); ctx.lineTo(A.sx(s0.mean), A.box.b); ctx.stroke(); ctx.setLineDash([]);
      const lx = A.box.l + 8;
      [[col.c2, '无基线 b = 0'], [col.c1, '基线 b = V = E[r]'], [col.fg, '真梯度 ∇J']].forEach(([cc, s], i) => { ctx.fillStyle = cc; ctx.fillRect(lx, 16 + i * 16, 12, 3); W.text(ctx, s, lx + 18, 18 + i * 16, { color: col.muted, size: 11 }); });
      const mean = (g) => g.reduce((x, y) => x + y, 0) / g.length;
      const f = (v) => W.fmt(v, 3).replace('−', '-');
      out.innerHTML = '<div class="row">' + [
        W.tex(`\\pi_\\theta(a{=}1)=\\sigma(\\theta)=${f(p)}`),
        W.tex(`\\nabla_\\theta J = \\pi(1-\\pi)(\\bar r_1-\\bar r_0) = ${f(s0.mean)}`),
      ].join('') + '</div><div class="row">' + [
        '<span><span class="k">无基线</span> ' + W.tex(`\\mathrm{sd}=${f(s0.sd)},\\ \\hat{\\mathbb{E}}=${f(mean(g0))}`) + '</span>',
        '<span><span class="k">基线 b=V</span> ' + W.tex(`\\mathrm{sd}=${f(s1.sd)},\\ \\hat{\\mathbb{E}}=${f(mean(g1))}`) + '</span>',
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '策略 $\\pi_\\theta(a{=}1)=\\sigma(\\theta)$；奖励 $r\\mid a\\sim\\mathcal{N}(c+\\mathbf{1}[a{=}1],\\,0.5^2)$。每个直方图是 2000 个单样本估计 $g=(r-b)\\,\\nabla_\\theta\\log\\pi_\\theta(a)$。sd 为解析值，$\\hat{\\mathbb{E}}$ 为样本均值。把 $c$ 调大：无基线的方差随 $c^2$ 增长，均值始终不变；减去 $V$ 后与 $c$ 无关。');
  });

  /* ---------------------------------------------------------------
   * ppo-clip: one term of L^CLIP as a function of the ratio r
   * --------------------------------------------------------------- */
  Course.widget('ppo-clip', (root, o, W) => {
    const body = W.frame(root, o.title || 'PPO 的裁剪目标：$\\min(r\\hat A,\\ \\mathrm{clip}(r,1-\\epsilon,1+\\epsilon)\\hat A)$');
    const ctl = W.controls(body);
    let eps = 0.2, A = 1, r = 1.35;
    W.slider(ctl, { label: '$\\epsilon$', min: 0.05, max: 0.5, step: 0.01, value: eps, oninput: (v) => { eps = v; draw(); } });
    W.slider(ctl, { label: '当前比率 $r$', min: 0, max: 2.5, step: 0.01, value: r, oninput: (v) => { r = v; draw(); } });
    W.seg(ctl, { options: [['1', '$\\hat A>0$'], ['-1', '$\\hat A<0$']], value: '1', aria: '优势符号', onchange: (v) => { A = +v; draw(); } });
    const cv = W.canvas(body, { aspect: 0.55, maxH: 360, minH: 250, draw: paint, aria: 'PPO 裁剪目标曲线' });
    const out = W.readout(body);
    const clip = (x) => Math.min(Math.max(x, 1 - eps), 1 + eps);
    const L = (x) => Math.min(x * A, clip(x) * A);
    function grad(x) { // dL/dr (one-sided, interior points)
      const un = x * A, cl = clip(x) * A;
      if (un <= cl) return A;              // unclipped branch is the min
      return x > 1 - eps && x < 1 + eps ? A : 0; // clipped branch: slope 0 outside the band
    }
    function paint(ctx, w, h) {
      const col = W.colors();
      const y = A > 0 ? [-0.3, 2.7] : [-2.7, 0.3];
      const ax = W.axes(ctx, w, h, { x: [0, 2.5], y, pad: { l: 36, r: 12, t: 12, b: 24 }, xticks: [0, 0.5, 1, 1.5, 2, 2.5], yticks: A > 0 ? [0, 1, 2] : [-2, -1, 0], grid: true, xlabel: 'r' });
      // flat (zero-gradient) region
      const [f0, f1] = A > 0 ? [1 + eps, 2.5] : [0, 1 - eps];
      ctx.fillStyle = W.alpha(col.c5, 0.1); ctx.fillRect(ax.sx(f0), ax.box.t, ax.sx(f1) - ax.sx(f0), ax.box.b - ax.box.t);
      W.text(ctx, '梯度 = 0', (ax.sx(f0) + ax.sx(f1)) / 2, ax.box.t + 12, { color: col.c5, size: 11, align: 'center' });
      // band [1-eps, 1+eps]
      ctx.strokeStyle = col.faint; ctx.setLineDash([2, 3]);
      [1 - eps, 1 + eps].forEach((v) => { ctx.beginPath(); ctx.moveTo(ax.sx(v), ax.box.t); ctx.lineTo(ax.sx(v), ax.box.b); ctx.stroke(); });
      ctx.setLineDash([]);
      W.curve(ctx, ax.sx, ax.sy, (x) => x * A, 0, 2.5, { color: col.faint, width: 1.5, dash: [6, 4] });
      W.curve(ctx, ax.sx, ax.sy, (x) => clip(x) * A, 0, 2.5, { color: col.c2, width: 1.5, dash: [2, 3] });
      W.curve(ctx, ax.sx, ax.sy, L, 0, 2.5, { color: col.c1, width: 3, n: 600 });
      W.dot(ctx, ax.sx(1), ax.sy(A), 4, col.bg, col.fg);
      W.dot(ctx, ax.sx(r), ax.sy(L(r)), 5.5, col.c1);
      const lx = ax.box.l + 8, ly = A > 0 ? ax.box.t + 30 : ax.box.b - 52;
      [[col.c1, 'L^CLIP'], [col.faint, 'r·Â（未裁剪）'], [col.c2, 'clip(r)·Â']].forEach(([c, s], i) => { ctx.fillStyle = c; ctx.fillRect(lx, ly + i * 16, 12, 3); W.text(ctx, s, lx + 18, ly + 2 + i * 16, { color: col.muted, size: 11 }); });
      const f = (v) => W.fmt(v, 3).replace('−', '-');
      const g = grad(r);
      const why = g === 0 ? (A > 0 ? '$r>1+\\epsilon$ 且 $\\hat A>0$：再增大概率也不加分' : '$r<1-\\epsilon$ 且 $\\hat A<0$：再降低概率也不加分') : (A > 0 && r < 1 - eps ? '$r<1-\\epsilon$ 但 $\\hat A>0$：未裁剪项更小，梯度照常把 $r$ 往回拉' : A < 0 && r > 1 + eps ? '$r>1+\\epsilon$ 但 $\\hat A<0$：未裁剪项更小，梯度照常把 $r$ 往回压' : '$r$ 在信任区间内：与普通策略梯度相同');
      out.innerHTML = '<div class="row">' + [
        W.tex(`r\\hat A=${f(r * A)}`), W.tex(`\\mathrm{clip}(r)\\hat A=${f(clip(r) * A)}`), W.tex(`L^{\\mathrm{CLIP}}=${f(L(r))}`), W.tex(`\\partial L/\\partial r=${f(g)}`),
      ].join('') + '</div><div>' + W.inline(why) + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '空心点是 $r=1$（$\\pi_\\theta=\\pi_{\\theta_{\\text{old}}}$，优化起点）。取 $\\min$ 让目标成为未裁剪目标的**悲观下界**：只有在“改动会让目标变好”的方向上才被截平。这对应 PPO 论文 Figure 1。');
  });

  /* ---------------------------------------------------------------
   * dpo-loss: -log sigma(beta * Delta) vs. log-ratio margin Delta
   *   Delta = log pi(yw)/pi_ref(yw) - log pi(yl)/pi_ref(yl)
   * --------------------------------------------------------------- */
  Course.widget('dpo-loss', (root, o, W) => {
    const body = W.frame(root, o.title || 'DPO 损失与梯度权重随对数比差 $\\Delta$ 的变化');
    const ctl = W.controls(body);
    let beta = 0.5, D = 1;
    W.slider(ctl, { label: '$\\beta$', min: 0.05, max: 2, step: 0.01, value: beta, oninput: (v) => { beta = v; draw(); } });
    W.slider(ctl, { label: '$\\Delta$', min: -10, max: 10, step: 0.1, value: D, oninput: (v) => { D = v; draw(); } });
    const cv = W.canvas(body, { aspect: 0.52, maxH: 340, minH: 240, draw: paint, aria: 'DPO 损失曲线' });
    const out = W.readout(body);
    function paint(ctx, w, h) {
      const col = W.colors();
      const ax = W.axes(ctx, w, h, { x: [-10, 10], y: [0, 3], pad: { l: 32, r: 12, t: 12, b: 24 }, xticks: [-10, -5, 0, 5, 10], yticks: [0, 1, 2, 3], grid: true, xlabel: 'Δ' });
      clipBox(ctx, ax.box);
      ctx.strokeStyle = col.faint; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(ax.box.l, ax.sy(Math.LN2)); ctx.lineTo(ax.box.r, ax.sy(Math.LN2)); ctx.stroke(); ctx.setLineDash([]);
      W.curve(ctx, ax.sx, ax.sy, (d) => softplus(-beta * d), -10, 10, { color: col.c1, width: 2.5 });
      W.curve(ctx, ax.sx, ax.sy, (d) => sigmoid(-beta * d), -10, 10, { color: col.c2, width: 2, dash: [6, 4] });
      ctx.restore();
      W.dot(ctx, ax.sx(D), ax.sy(Math.min(3, softplus(-beta * D))), 5, col.c1);
      W.dot(ctx, ax.sx(D), ax.sy(sigmoid(-beta * D)), 4.5, col.c2);
      W.text(ctx, 'log 2', ax.box.r - 4, ax.sy(Math.LN2) - 8, { color: col.muted, size: 10, align: 'right' });
      const lx = ax.box.r - 170, ly = ax.box.t + 10;
      [[col.c1, '损失 −log σ(βΔ)'], [col.c2, '梯度权重 σ(−βΔ)']].forEach(([c, s], i) => { ctx.fillStyle = c; ctx.fillRect(lx, ly + i * 16, 12, 3); W.text(ctx, s, lx + 18, ly + 2 + i * 16, { color: col.muted, size: 11 }); });
      const f = (v) => W.fmt(v, 3).replace('−', '-');
      out.innerHTML = '<div class="row">' + [
        W.tex(`\\beta\\Delta=${f(beta * D)}`), W.tex(`\\sigma(\\beta\\Delta)=${f(sigmoid(beta * D))}`),
        W.tex(`\\mathcal{L}=-\\log\\sigma(\\beta\\Delta)=${f(softplus(-beta * D))}`), W.tex(`\\text{weight}=\\sigma(-\\beta\\Delta)=${f(sigmoid(-beta * D))}`),
      ].join('') + '</div>';
    }
    function draw() { cv.redraw(); }
    draw();
    W.caption(body, '$\\Delta=\\log\\frac{\\pi_\\theta(y_w\\mid x)}{\\pi_{\\mathrm{ref}}(y_w\\mid x)}-\\log\\frac{\\pi_\\theta(y_l\\mid x)}{\\pi_{\\mathrm{ref}}(y_l\\mid x)}$。初始化时 $\\pi_\\theta=\\pi_{\\mathrm{ref}}$，$\\Delta=0$，损失 $=\\log 2$，权重 $=0.5$，与 $\\beta$ 无关。排序已正确且间隔大的样本权重趋于 0；排反了的样本权重趋于 1。');
  });
})();
