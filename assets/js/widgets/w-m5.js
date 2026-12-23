/* Widgets for module 5 (information theory). All quantities in nats unless switched to bits. */
(function () {
  'use strict';
  const C = window.Course;

  /* catkl: entropy, cross-entropy and KL in both directions for two categorical distributions over 3 outcomes. */
  Course.widget('catkl', (root, o, W) => {
    const body = W.frame(root, o.title || '两个类别分布：熵、交叉熵、KL（两个方向）');
    const ctl = W.controls(body);
    const pw = [0.6, 0.3, 0.1], qw = [0.2, 0.3, 0.5];
    let base = 'nat';
    const S = { p: [], q: [] };
    [0, 1, 2].forEach((k) => { S.p[k] = W.slider(ctl, { label: '$p_' + (k + 1) + '$', min: 0, max: 1, step: 0.01, value: pw[k], oninput: (v) => { pw[k] = v; cv.redraw(); } }); });
    [0, 1, 2].forEach((k) => { S.q[k] = W.slider(ctl, { label: '$q_' + (k + 1) + '$', min: 0, max: 1, step: 0.01, value: qw[k], oninput: (v) => { qw[k] = v; cv.redraw(); } }); });
    const ctl2 = W.controls(body);
    const set = (a, b) => { a.forEach((v, k) => { pw[k] = v; S.p[k].set(v); }); b.forEach((v, k) => { qw[k] = v; S.q[k].set(v); }); cv.redraw(); };
    W.buttons(ctl2, [
      ['$q=p$', () => set(pw.slice(), pw.slice())],
      ['$q$ 均匀', () => set(pw.slice(), [1, 1, 1])],
      ['$q$ 漏掉第 3 类', () => set([0.5, 0.3, 0.2], [0.5, 0.5, 0])],
      ['$p$ 是 one-hot', () => set([0, 1, 0], qw.slice())],
    ]);
    W.seg(ctl2, { options: [['nat', 'nats (ln)'], ['bit', 'bits (log₂)']], value: base, onchange: (v) => { base = v; cv.redraw(); } });
    const cv = W.canvas(body, { aspect: 0.36, maxH: 230, minH: 170, draw: paint, aria: '两个分布的柱状图' });
    const out = W.readout(body);
    const norm = (a) => { const s = a.reduce((x, y) => x + y, 0); return s > 0 ? a.map((x) => x / s) : a.map(() => 1 / a.length); };
    /* conventions: 0 log 0 = 0; p log(p/0) = +inf for p > 0 */
    const xlogy = (x, y) => (x === 0 ? 0 : y === 0 ? -Infinity : x * Math.log(y));

    function paint(ctx, w, h) {
      const c = W.colors(), p = norm(pw), q = norm(qw);
      const { sx, sy, box } = W.axes(ctx, w, h, { x: [0, 3], y: [0, 1], xticks: [], yticks: [0, 0.5, 1], grid: true, pad: { l: 30, b: 22 } });
      const gw = (box.r - box.l) / 3, bw = Math.min(42, gw * 0.3);
      [0, 1, 2].forEach((k) => {
        const x0 = box.l + gw * k + gw / 2;
        [[p[k], c.c1, -1], [q[k], c.c2, 1]].forEach(([v, col, side]) => {
          const X = x0 + side * (bw / 2 + 2) - bw / 2;
          ctx.fillStyle = W.alpha(col, 0.85); ctx.fillRect(X, sy(v), bw, sy(0) - sy(v));
          W.text(ctx, W.fmt(v, 2), X + bw / 2, sy(v) - 8, { color: col, size: 11, align: 'center' });
        });
        W.text(ctx, String(k + 1), x0, box.b + 11, { color: c.muted, size: 11, align: 'center' });
      });
      void sx;
      W.text(ctx, '■ p', box.r - 60, box.t + 8, { color: c.c1, size: 12, bold: true });
      W.text(ctx, '■ q', box.r - 26, box.t + 8, { color: c.c2, size: 12, bold: true });
      const L = base === 'bit' ? Math.LN2 : 1, u = base === 'bit' ? '\\text{ bits}' : '\\text{ nats}';
      const H = (a) => -a.reduce((s, v) => s + xlogy(v, v), 0) / L;
      const CE = (a, b) => -a.reduce((s, v, k) => s + xlogy(v, b[k]), 0) / L;
      const KL = (a, b) => CE(a, b) - H(a);
      const f = (x) => (isFinite(x) ? W.fmt(x, 3) : '\\infty');
      const t = (s) => W.tex(s.replace(/−/g, '-'));
      out.innerHTML = '<div class="row">' + [
        t('H(p)=' + f(H(p))), t('H(q)=' + f(H(q))),
        t('H(p,q)=' + f(CE(p, q))), t('H(q,p)=' + f(CE(q, p))),
      ].join('') + '</div><div class="row">' + [
        '<span><b>' + t('\\mathrm{KL}(p\\,\\|\\,q)=' + f(KL(p, q)) + u) + '</b></span>',
        '<span><b>' + t('\\mathrm{KL}(q\\,\\|\\,p)=' + f(KL(q, p)) + u) + '</b></span>',
        '<span class="k">' + t('H(p,q)-H(p)=' + f(CE(p, q) - H(p))) + '</span>',
      ].join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '滑块是未归一化权重，柱高是归一化后的概率。试“$q$ 漏掉第 3 类”：$p_3>0$ 而 $q_3=0$ ⇒ $\\mathrm{KL}(p\\|q)=\\infty$，反方向却有限。试“$p$ 是 one-hot”：$H(p)=0$，交叉熵 $=-\\log q_2$ 就是分类损失。');
  });

  /* Mixture target p = w N(-d, s0^2) + (1-w) N(d, s0^2); fit a single Gaussian q by forward and reverse KL. */
  const S0 = 0.6, LOG2PI = Math.log(2 * Math.PI);
  function logNorm(x, m, s) { const z = (x - m) / s; return -0.5 * z * z - Math.log(s) - 0.5 * LOG2PI; }
  function logMix(x, d, w) {
    const a = Math.log(w) + logNorm(x, -d, S0), b = Math.log(1 - w) + logNorm(x, d, S0);
    const m = Math.max(a, b); return m + Math.log(Math.exp(a - m) + Math.exp(b - m));
  }
  function zGrid(n) { const z = [], wt = []; const h = 12 / (n - 1); for (let i = 0; i < n; i++) { const v = -6 + i * h; z.push(v); wt.push((i === 0 || i === n - 1 ? 0.5 : 1) * h * Math.exp(-0.5 * v * v) / Math.sqrt(2 * Math.PI)); } return { z, wt }; }
  const ZC = zGrid(121), ZF = zGrid(401);
  /* KL(q || p) for q = N(m, s^2): -H(q) - E_q[log p] */
  function revKL(m, s, d, w, G) { let e = 0; for (let i = 0; i < G.z.length; i++) e += G.wt[i] * logMix(m + s * G.z[i], d, w); return -(0.5 * Math.log(2 * Math.PI * Math.E * s * s)) - e; }
  /* KL(p || q) by quadrature over each mixture component */
  function fwdKL(m, s, d, w) {
    let e = 0;
    [[w, -d], [1 - w, d]].forEach(([wi, mu]) => { for (let i = 0; i < ZF.z.length; i++) { const x = mu + S0 * ZF.z[i]; e += wi * ZF.wt[i] * (logMix(x, d, w) - logNorm(x, m, s)); } });
    return e;
  }
  function fitRev(d, w) {
    let best = [0, 1], bv = Infinity;
    for (let m = -4; m <= 4.0001; m += 0.1) for (let s = 0.1; s <= 3.0001; s += 0.05) { const v = revKL(m, s, d, w, ZC); if (v < bv) { bv = v; best = [m, s]; } }
    const [m0, s0] = best;
    for (let m = m0 - 0.1; m <= m0 + 0.1001; m += 0.01) for (let s = Math.max(0.05, s0 - 0.05); s <= s0 + 0.0501; s += 0.005) { const v = revKL(m, s, d, w, ZF); if (v < bv) { bv = v; best = [m, s]; } }
    return { m: best[0], s: best[1], kl: revKL(best[0], best[1], d, w, ZF) };
  }
  function fitFwd(d, w) { const m = -w * d + (1 - w) * d; const s = Math.sqrt(S0 * S0 + d * d - m * m); return { m, s, kl: fwdKL(m, s, d, w) }; }
  C.m5 = { logMix, revKL, fwdKL, fitRev, fitFwd };

  Course.widget('klfit', (root, o, W) => {
    const body = W.frame(root, o.title || '用一个高斯拟合双峰分布：前向 KL vs 反向 KL');
    const ctl = W.controls(body);
    let d = 2, w = 0.5, show = 'both';
    W.slider(ctl, { label: '峰间距 $d$', min: 0, max: 3, step: 0.05, value: d, oninput: (v) => { d = v; cv.redraw(); } });
    W.slider(ctl, { label: '左峰权重 $w$', min: 0.1, max: 0.9, step: 0.01, value: w, oninput: (v) => { w = v; cv.redraw(); } });
    W.seg(ctl, { options: [['both', '两者'], ['fwd', '前向'], ['rev', '反向']], value: show, onchange: (v) => { show = v; cv.redraw(); } });
    const cv = W.canvas(body, { aspect: 0.5, maxH: 320, minH: 220, draw: paint, aria: '双峰目标与两种 KL 拟合' });
    const out = W.readout(body);

    function paint(ctx, wd, h) {
      const c = W.colors();
      const F = fitFwd(d, w), Rv = fitRev(d, w);
      const pdf = (x) => Math.exp(logMix(x, d, w));
      const ymax = Math.max(0.75, 1.1 * Math.max(pdf(-d), pdf(d), W.normpdf(Rv.m, Rv.m, Rv.s)));
      const { sx, sy, box } = W.axes(ctx, wd, h, { x: [-6, 6], y: [0, ymax], xticks: [-6, -4, -2, 0, 2, 4, 6], yticks: [0, 0.5, 1].filter((v) => v <= ymax), grid: true, pad: { l: 30 } });
      ctx.save(); ctx.beginPath(); ctx.rect(box.l, box.t, box.r - box.l, box.b - box.t); ctx.clip();
      W.curve(ctx, sx, sy, pdf, -6, 6, { color: c.c1, width: 2, fill: W.alpha(c.c1, 0.14), n: 400 });
      if (show !== 'rev') W.curve(ctx, sx, sy, (x) => W.normpdf(x, F.m, F.s), -6, 6, { color: c.c2, width: 2.2, dash: [7, 4] });
      if (show !== 'fwd') W.curve(ctx, sx, sy, (x) => W.normpdf(x, Rv.m, Rv.s), -6, 6, { color: c.c3, width: 2.2 });
      ctx.restore();
      let y = box.t + 9;
      [['p（目标）', c.c1], show !== 'rev' ? ['q：argmin KL(p‖q)', c.c2] : null, show !== 'fwd' ? ['q：argmin KL(q‖p)', c.c3] : null].filter(Boolean).forEach(([s, col]) => { W.text(ctx, s, box.r - 4, y, { color: col, size: 12, bold: true, align: 'right' }); y += 17; });
      const f = (x) => W.fmt(x, 2).replace('−', '-');
      out.innerHTML = '<div class="row">' + [
        '<span><span class="k">前向（mass-covering）</span> ' + W.tex(`q=\\mathcal{N}(${f(F.m)},\\,${f(F.s)}^2),\\ \\mathrm{KL}(p\\|q)=${f(F.kl)}`) + '</span>',
        '<span><span class="k">反向（mode-seeking）</span> ' + W.tex(`q=\\mathcal{N}(${f(Rv.m)},\\,${f(Rv.s)}^2),\\ \\mathrm{KL}(q\\|p)=${f(Rv.kl)}`) + '</span>',
      ].join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '目标 $p=w\\,\\mathcal{N}(-d,0.6^2)+(1-w)\\,\\mathcal{N}(d,0.6^2)$。前向 KL 对高斯族的最优解就是**矩匹配**（均值、方差与 $p$ 相同），于是横跨两峰、在两峰之间的低谷放了大量质量。反向 KL 由数值网格搜索求得：$q$ 缩进一个峰里，因为 $q$ 在 $p\\approx0$ 处放质量会被 $\\log\\frac{q}{p}$ 重罚。$d$ 小时两者趋同。');
  });

  /* gausskl: closed-form KL between two univariate Gaussians, both directions. */
  Course.widget('gausskl', (root, o, W) => {
    const body = W.frame(root, o.title || '两个一维高斯之间的 KL（闭式）');
    const ctl = W.controls(body);
    const v = { m1: 1, s1: 0.6, m2: 0, s2: 1 };
    const S = {};
    [['m1', '$\\mu_1$', -3, 3], ['s1', '$\\sigma_1$', 0.2, 3], ['m2', '$\\mu_2$', -3, 3], ['s2', '$\\sigma_2$', 0.2, 3]].forEach(([k, l, a, b]) => {
      S[k] = W.slider(ctl, { label: l, min: a, max: b, step: 0.01, value: v[k], oninput: (x) => { v[k] = x; cv.redraw(); } });
    });
    W.buttons(ctl, [['VAE 情形：$p_2=\\mathcal{N}(0,1)$', () => { v.m2 = 0; v.s2 = 1; S.m2.set(0); S.s2.set(1); cv.redraw(); }]]);
    const cv = W.canvas(body, { aspect: 0.45, maxH: 300, minH: 200, draw: paint, aria: '两个高斯密度' });
    const out = W.readout(body);
    const kl = (a, sa, b, sb) => Math.log(sb / sa) + (sa * sa + (a - b) * (a - b)) / (2 * sb * sb) - 0.5;

    function paint(ctx, w, h) {
      const c = W.colors();
      const ymax = Math.max(0.5, 1.1 / (Math.min(v.s1, v.s2) * Math.sqrt(2 * Math.PI)));
      const { sx, sy, box } = W.axes(ctx, w, h, { x: [-6, 6], y: [0, ymax], xticks: [-6, -4, -2, 0, 2, 4, 6], yticks: [0, 0.5, 1, 1.5, 2].filter((t) => t <= ymax), grid: true, pad: { l: 30 } });
      ctx.save(); ctx.beginPath(); ctx.rect(box.l, box.t, box.r - box.l, box.b - box.t); ctx.clip();
      W.curve(ctx, sx, sy, (x) => W.normpdf(x, v.m1, v.s1), -6, 6, { color: c.c1, width: 2.2, fill: W.alpha(c.c1, 0.12) });
      W.curve(ctx, sx, sy, (x) => W.normpdf(x, v.m2, v.s2), -6, 6, { color: c.c2, width: 2.2, fill: W.alpha(c.c2, 0.12) });
      ctx.restore();
      W.text(ctx, 'p₁', sx(v.m1), sy(W.normpdf(v.m1, v.m1, v.s1)) - 10, { color: c.c1, bold: true, align: 'center' });
      W.text(ctx, 'p₂', sx(v.m2), sy(W.normpdf(v.m2, v.m2, v.s2)) - 10, { color: c.c2, bold: true, align: 'center' });
      const a = kl(v.m1, v.s1, v.m2, v.s2), b = kl(v.m2, v.s2, v.m1, v.s1);
      out.innerHTML = '<div class="row">' + [
        W.tex(`\\mathrm{KL}(p_1\\|p_2)=\\log\\tfrac{\\sigma_2}{\\sigma_1}+\\tfrac{\\sigma_1^2+(\\mu_1-\\mu_2)^2}{2\\sigma_2^2}-\\tfrac12=${W.fmt(a, 3)}`),
        '<span><span class="k">反方向</span> ' + W.tex(`\\mathrm{KL}(p_2\\|p_1)=${W.fmt(b, 3)}`) + '</span>',
      ].join('') + '</div>';
    }
    cv.redraw();
    W.caption(body, '均值差按 $(\\mu_1-\\mu_2)^2/2\\sigma_2^2$ 计价——除以的是**第二个**分布的方差，这就是不对称的来源。$p_2=\\mathcal{N}(0,1)$ 时公式化为 VAE 的 $\\tfrac12(\\mu^2+\\sigma^2-1-\\log\\sigma^2)$。');
  });
})();
