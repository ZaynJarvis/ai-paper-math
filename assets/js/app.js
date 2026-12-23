/* App shell: progress store, router, views, navigation, theme, keyboard. */
(function () {
  'use strict';
  const C = window.Course;
  const { el, md, inline, tex, renderBlocks, renderQuestion } = C.ui;
  const KEY = 'aimc:v1';
  const PASS = 0.8;

  /* ---------------- store ---------------- */
  const blank = () => ({ v: 1, done: {}, ans: {}, cp: {}, last: null, diag: null, exam: { history: [], draft: null }, theme: null });
  let S;
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = blank(); }
  let saveT = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 50); };
  const flush = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  window.addEventListener('pagehide', flush);

  const store = (C.store = {
    get state() { return S; },
    ans: (id) => S.ans[id],
    record(id, ok) {
      const a = S.ans[id] || { n: 0 };
      a.n++;
      if (a.n === 1) a.first = ok;
      a.ok = ok;
      a.ts = Date.now();
      S.ans[id] = a;
      save();
      refreshNav();
    },
    done: (uid) => !!S.done[uid],
    setDone(uid, v) { if (v) S.done[uid] = Date.now(); else delete S.done[uid]; save(); refreshNav(); },
    save, flush,
    reset() { S = blank(); flush(); },
  });

  /* ---------------- helpers ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const allUnits = () => C.modules.flatMap((m) => m.units);
  const modById = (id) => C.modules.find((m) => m.id === id);
  const modByN = (n) => C.modules.find((m) => String(m.n) === String(n));
  const unitItems = (u) => (u.blocks || []).filter((b) => b.type === 'q');
  const pct = (x) => Math.round(x * 100) + '%';

  function moduleStats(m) {
    const done = m.units.filter((u) => S.done[u.id]).length;
    return { done, total: m.units.length, cp: S.cp[m.id] };
  }
  function targetMastery(tid) {
    const items = Object.values(C.items).filter((it) => it.t && it.t.includes(tid) && it.ctx.kind !== 'exam' && it.ctx.kind !== 'diag');
    const answered = items.filter((it) => S.ans[it.id]);
    const ok = items.filter((it) => S.ans[it.id] && S.ans[it.id].ok);
    return { total: items.length, answered: answered.length, ok: ok.length, frac: items.length ? ok.length / items.length : 0 };
  }
  function bar(frac, cls) {
    return el('span', { class: 'bar ' + (cls || '') }, el('span', { style: 'width:' + Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%' }));
  }
  function wrongIds() {
    return Object.keys(S.ans).filter((id) => C.items[id] && !S.ans[id].ok && C.items[id].ctx.kind !== 'exam');
  }

  /* ---------------- theme ---------------- */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const t = S.theme || (mq.matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = t;
    document.dispatchEvent(new CustomEvent('themechange'));
  }
  function toggleTheme() {
    S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    save();
    applyTheme();
  }
  mq.addEventListener && mq.addEventListener('change', () => !S.theme && applyTheme());
  applyTheme();

  /* ---------------- shell ---------------- */
  const main = $('#main');
  const nav = $('#nav');

  function buildNav() {
    nav.innerHTML = '';
    const route = location.hash || '#/';
    const curUnit = /^#\/u\/(.+)$/.exec(route);
    const curMod = curUnit ? (C.units[decodeURIComponent(curUnit[1])] || {}).module
      : (/^#\/(?:m|cp)\/(\d+)/.exec(route) || [])[1] != null ? (modByN(/^#\/(?:m|cp)\/(\d+)/.exec(route)[1]) || {}).id : null;
    const ul = el('ol', { class: 'nav-m' });
    C.modules.forEach((m) => {
      const st = moduleStats(m);
      const open = m.id === curMod;
      const li = el('li', { class: open ? 'open' : '' });
      const a = el('a', { href: '#/m/' + m.n, class: 'nav-ma' + (route === '#/m/' + m.n ? ' cur' : '') },
        el('span', { class: 'nav-n', text: m.n }), el('span', { class: 'nav-t', text: m.short || m.title }),
        el('span', { class: 'nav-p' + (st.cp && st.cp.pass ? ' pass' : ''), text: st.cp && st.cp.pass ? '✓' : st.done ? st.done + '/' + st.total : '' }));
      li.append(a);
      if (open) {
        const uu = el('ol', { class: 'nav-u' });
        m.units.forEach((u) => uu.append(el('li', null, el('a', {
          href: '#/u/' + u.id, class: (route === '#/u/' + u.id ? 'cur ' : '') + (S.done[u.id] ? 'done' : ''),
        }, el('span', { class: 'nav-un', text: u.id }), el('span', { text: u.title })))));
        if (m.checkpoint.length) uu.append(el('li', null, el('a', { href: '#/cp/' + m.n, class: (route === '#/cp/' + m.n ? 'cur ' : '') + (st.cp && st.cp.pass ? 'done' : '') },
          el('span', { class: 'nav-un', text: '✦' }), el('span', { text: '检查点' }))));
        li.append(uu);
      }
      ul.append(li);
    });
    nav.append(ul);
    const nw = wrongIds().length;
    nav.append(el('div', { class: 'nav-x' },
      link('#/diag', '入门诊断', route), link('#/ref', '符号速查', route), link('#/map', '掌握度', route),
      link('#/review', '错题复习' + (nw ? ' · ' + nw : ''), route), link('#/exam', '毕业考试', route)));
    nav.append(el('div', { class: 'nav-keys', html: '<kbd>n</kbd>/<kbd>p</kbd> 下/上一节 · <kbd>/</kbd> 速查 · <kbd>t</kbd> 主题' }));
  }
  function link(href, text, route) { return el('a', { href, class: route.startsWith(href) ? 'cur' : '', text }); }
  function refreshNav() { clearTimeout(refreshNav.t); refreshNav.t = setTimeout(buildNav, 30); }

  /* ---------------- router ---------------- */
  const routes = [
    [/^#?\/?$/, viewHome],
    [/^#\/m\/(\d+)$/, (n) => viewModule(modByN(n))],
    [/^#\/u\/(.+)$/, (id) => viewUnit(C.units[decodeURIComponent(id)])],
    [/^#\/cp\/(\d+)$/, (n) => viewCheckpoint(modByN(n))],
    [/^#\/diag$/, viewDiag],
    [/^#\/exam$/, viewExam],
    [/^#\/ref(?:\?q=(.*))?$/, (q) => viewRef(q ? decodeURIComponent(q) : '')],
    [/^#\/map$/, viewMap],
    [/^#\/review$/, viewReview],
  ];
  let cleanup = null;
  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    const h = location.hash || '#/';
    main.innerHTML = '';
    document.body.classList.remove('nav-open');
    let found = false;
    for (const [re, fn] of routes) {
      const m = re.exec(h);
      if (m) { found = true; fn(...m.slice(1)); break; }
    }
    if (!found || !main.firstChild) viewNotFound();
    if (/^#\/(u|cp|m)\//.test(h)) { S.last = h; save(); }
    buildNav();
    requestAnimationFrame(markOverflow);
    setTimeout(markOverflow, 400);
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', route);

  function setTitle(t) { document.title = (t ? t + ' · ' : '') + 'AI 论文数学'; }
  function viewNotFound() { setTitle('404'); main.append(el('div', { class: 'page' }, el('p', { text: '没有这个页面。' }), el('a', { href: '#/', text: '回到目录' }))); }

  /* ---------------- views ---------------- */
  function viewHome() {
    setTitle('');
    const p = el('div', { class: 'page home' });
    const totalU = allUnits().length, doneU = allUnits().filter((u) => S.done[u.id]).length;
    const top = el('div', { class: 'home-top' });
    top.append(el('h1', { class: 'home-h' }, 'AI 论文数学', el('span', { class: 'en', text: 'Reading the math of ML papers' })));
    const acts = el('div', { class: 'home-act' });
    if (S.last && S.last !== '#/') {
      const lu = /^#\/u\/(.+)$/.exec(S.last);
      const label = lu && C.units[decodeURIComponent(lu[1])] ? lu[1] + ' ' + C.units[decodeURIComponent(lu[1])].title : '上次位置';
      acts.append(el('a', { class: 'btn', href: S.last, text: '继续：' + label + ' →' }));
    } else if (!S.diag) acts.append(el('a', { class: 'btn', href: '#/diag', text: '先做入门诊断（约 15 分钟）→' }));
    else acts.append(el('a', { class: 'btn', href: '#/u/' + (allUnits()[0] || {}).id, text: '开始第 0 章 →' }));
    acts.append(el('span', { class: 'home-prog' }, bar(totalU ? doneU / totalU : 0), el('span', { text: doneU + '/' + totalU + ' 节' })));
    top.append(acts);
    p.append(top);

    const rec = S.diag && S.diag.rec;
    const tbl = el('ol', { class: 'mods' });
    C.modules.forEach((m) => {
      const st = moduleStats(m);
      const r = rec && rec[m.id];
      tbl.append(el('li', null, el('a', { href: '#/m/' + m.n, class: 'mod-row' },
        el('span', { class: 'mod-n', text: m.n }),
        el('span', { class: 'mod-t' }, el('span', { text: m.title }), el('span', { class: 'en', text: m.en })),
        r ? el('span', { class: 'tag tag-' + r.level, text: r.label }) : el('span'),
        el('span', { class: 'mod-h', text: m.hours }),
        el('span', { class: 'mod-p' }, bar(st.total ? st.done / st.total : 0), el('span', { class: 'mod-c' + (st.cp && st.cp.pass ? ' pass' : ''), text: st.cp ? '检查点 ' + pct(st.cp.score) : st.done + '/' + st.total })))));
    });
    p.append(tbl);
    if (C.plan) p.append(el('details', { class: 'plan' }, el('summary', { text: '建议计划与学习方法' }), el('div', { class: 'tx', html: md(C.plan) })));
    p.append(el('div', { class: 'home-links' },
      el('a', { href: '#/diag', text: S.diag ? '诊断结果' : '入门诊断' }), el('a', { href: '#/ref', text: '符号速查' }),
      el('a', { href: '#/map', text: '掌握度' }), el('a', { href: '#/review', text: '错题复习 (' + wrongIds().length + ')' }),
      el('a', { href: '#/exam', text: '毕业考试' })));
    main.append(p);
  }

  function targetList(m, withBars) {
    const ul = el('ul', { class: 'targets' });
    (m.targets || []).forEach((t) => {
      const ms = targetMastery(t.id);
      ul.append(el('li', null, el('span', { class: 'tg-id', text: t.id }), el('span', { class: 'tg-t', html: inline(t.text) }),
        withBars ? el('span', { class: 'tg-m', title: ms.ok + '/' + ms.total + ' 题答对' }, bar(ms.frac, ms.frac >= PASS ? 'good' : ''), el('span', { text: ms.ok + '/' + ms.total })) : null));
    });
    return ul;
  }

  function viewModule(m) {
    if (!m) return;
    setTitle(m.title);
    const p = el('div', { class: 'page' });
    p.append(el('div', { class: 'crumb' }, el('a', { href: '#/', text: '目录' }), ' / 第 ' + m.n + ' 章'));
    p.append(el('h1', null, m.title, el('span', { class: 'en', text: m.en })));
    p.append(el('div', { class: 'meta', text: '约 ' + m.hours + ' · ' + m.units.length + ' 节 · ' + m.checkpoint.length + ' 道检查点题' }));
    if (m.intro) p.append(el('div', { class: 'tx', html: md(m.intro) }));
    p.append(el('h2', { class: 'sh', text: '掌握目标' }), targetList(m, true));
    const ol = el('ol', { class: 'units' });
    m.units.forEach((u) => ol.append(el('li', null, el('a', { href: '#/u/' + u.id, class: S.done[u.id] ? 'done' : '' },
      el('span', { class: 'u-id', text: u.id }), el('span', { class: 'u-t', text: u.title }), el('span', { class: 'u-min', text: (u.min || '') + (u.min ? ' min' : '') })))));
    p.append(el('h2', { class: 'sh', text: '小节' }), ol);
    const cp = S.cp[m.id];
    p.append(el('a', { class: 'btn', href: '#/cp/' + m.n, text: cp ? '检查点：上次 ' + pct(cp.score) + (cp.pass ? '（通过）' : '') + ' · 再测 →' : '检查点 →' }));
    main.append(p);
  }

  function viewUnit(u) {
    if (!u) return;
    const m = modById(u.module);
    setTitle(u.id + ' ' + u.title);
    const p = el('article', { class: 'page unit' });
    p.append(el('div', { class: 'crumb' }, el('a', { href: '#/m/' + m.n, text: m.n + ' ' + (m.short || m.title) }), ' / ' + u.id));
    p.append(el('h1', null, u.title, u.en ? el('span', { class: 'en', text: u.en }) : null));
    const tids = u.t || [];
    const tmap = C.targets();
    if (tids.length || u.min) p.append(el('div', { class: 'meta' }, u.min ? u.min + ' min' : '', tids.length ? el('span', { class: 'meta-t' }, ...tids.map((t) => el('span', { class: 'chip', title: tmap[t] ? tmap[t].text.replace(/\$/g, '') : '', text: t }))) : null));
    p.append(renderBlocks(u.blocks, { unit: u }));
    const all = allUnits();
    const i = all.indexOf(u);
    const next = all[i + 1], prev = all[i - 1];
    const nextHref = next && next.module === u.module ? '#/u/' + next.id : '#/cp/' + m.n;
    const nextText = next && next.module === u.module ? next.id + ' ' + next.title : '第 ' + m.n + ' 章检查点';
    const doneBtn = el('button', { class: 'btn', type: 'button', text: '完成，下一节：' + nextText + ' →', onclick: () => { store.setDone(u.id, true); location.hash = nextHref; } });
    p.append(el('div', { class: 'unit-end' },
      prev ? el('a', { class: 'btn ghost', href: '#/u/' + prev.id, text: '← ' + prev.id }) : el('span'),
      doneBtn));
    main.append(p);
  }

  /* deferred quiz page (checkpoint / diagnostic / review-as-test) */
  function quizSet(items, opts) {
    const wrap = el('div', { class: 'qset' });
    const comps = items.map((it, i) => {
      const c = renderQuestion(it, { mode: 'deferred', label: String(i + 1), onChange: () => { upd(); opts.onChange && opts.onChange(comps); } });
      wrap.append(c.node);
      return c;
    });
    const status = el('span', { class: 'qset-st' });
    const submit = el('button', { class: 'btn', type: 'button', text: opts.submitText || '提交' });
    const bar_ = el('div', { class: 'qset-bar' }, status, submit);
    wrap.append(bar_);
    function upd() { status.textContent = '已答 ' + comps.filter((c) => c.isAnswered()).length + '/' + comps.length; }
    upd();
    let graded = false;
    function doGrade() {
      if (graded) return;
      graded = true;
      const res = comps.map((c) => { const ok = c.grade(); c.reveal(!!ok); return { item: c.item, ok: !!ok }; });
      submit.disabled = true;
      opts.onSubmit(res);
    }
    submit.onclick = () => {
      const missing = comps.filter((c) => !c.isAnswered()).length;
      if (missing && !opts.force && !confirm('还有 ' + missing + ' 题未答，未答按错计。确定提交？')) return;
      doGrade();
    };
    return { node: wrap, comps, grade: doGrade, upd };
  }

  function byTarget(res) {
    const out = {};
    res.forEach(({ item, ok }) => (item.t || ['—']).forEach((t) => { out[t] = out[t] || { ok: 0, n: 0 }; out[t].n++; if (ok) out[t].ok++; }));
    return out;
  }
  function targetReport(bt) {
    const tm = C.targets();
    const ul = el('ul', { class: 'targets rep' });
    Object.keys(bt).sort().forEach((t) => {
      const r = bt[t];
      ul.append(el('li', null, el('span', { class: 'tg-id', text: t }), el('span', { class: 'tg-t', html: tm[t] ? inline(tm[t].text) : '' }),
        el('span', { class: 'tg-m' }, bar(r.ok / r.n, r.ok / r.n >= PASS ? 'good' : 'weak'), el('span', { text: r.ok + '/' + r.n }))));
    });
    return ul;
  }

  function viewCheckpoint(m) {
    if (!m) return;
    setTitle(m.title + ' 检查点');
    const p = el('div', { class: 'page' });
    p.append(el('div', { class: 'crumb' }, el('a', { href: '#/m/' + m.n, text: m.n + ' ' + (m.short || m.title) }), ' / 检查点'));
    p.append(el('h1', null, '检查点', el('span', { class: 'en', text: m.title })));
    const prev = S.cp[m.id];
    p.append(el('div', { class: 'meta', text: m.checkpoint.length + ' 题 · 通过线 ' + pct(PASS) + (prev ? ' · 上次 ' + pct(prev.score) : '') }));
    p.append(targetList(m, false));
    const result = el('div', { class: 'result', hidden: true });
    const qs = quizSet(m.checkpoint, {
      submitText: '提交检查点',
      onSubmit(res) {
        const score = res.filter((r) => r.ok).length / res.length;
        const pass = score >= PASS;
        S.cp[m.id] = { score, pass: pass || !!(prev && prev.pass), last: score, ts: Date.now() };
        save(); refreshNav();
        result.hidden = false;
        result.append(el('div', { class: 'score ' + (pass ? 'pass' : 'fail') }, el('b', { text: pct(score) }), el('span', { text: pass ? '通过。' : '未达 ' + pct(PASS) + '。看下面每题解析，回到薄弱目标对应的小节，再测一次。' })));
        result.append(targetReport(byTarget(res)));
        const next = modByN(m.n + 1);
        if (pass && next) result.append(el('a', { class: 'btn', href: '#/m/' + next.n, text: '下一章：' + next.title + ' →' }));
        result.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    });
    p.append(result, qs.node);
    main.append(p);
  }

  function viewDiag() {
    setTitle('入门诊断');
    const p = el('div', { class: 'page' });
    p.append(el('h1', null, '入门诊断', el('span', { class: 'en', text: 'Entry diagnostic' })));
    p.append(el('div', { class: 'tx', html: md('约 15 分钟，' + C.diagItems.length + ' 题，覆盖各章最核心的读式能力。凭第一反应作答，不会就跳过——目的是找出生锈的地方，不是打分。提交后按章给出建议路径。') }));
    const result = el('div', { class: 'result' });
    if (S.diag) result.append(diagReport(S.diag));
    const qs = quizSet(C.diagItems, {
      force: true,
      submitText: '提交诊断',
      onSubmit(res) {
        const per = {};
        res.forEach(({ item, ok }) => { const m = item.m; per[m] = per[m] || { ok: 0, n: 0 }; per[m].n++; if (ok) per[m].ok++; });
        const rec = {};
        C.modules.forEach((m) => {
          const r = per[m.id];
          if (!r) { rec[m.id] = { level: 'full', label: '精学' }; return; }
          const f = r.ok / r.n;
          rec[m.id] = f >= 0.8 ? { level: 'skim', label: '速读+检查点', f } : f >= 0.5 ? { level: 'mid', label: '快速过', f } : { level: 'full', label: '精学', f };
        });
        S.diag = { ts: Date.now(), per, rec };
        save();
        result.innerHTML = '';
        result.append(diagReport(S.diag));
        result.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
    });
    p.append(result, el('h2', { class: 'sh', text: S.diag ? '重新诊断' : '题目' }), qs.node);
    main.append(p);
  }
  function diagReport(d) {
    const box = el('div', { class: 'diag-rep' });
    const ul = el('ul', { class: 'targets rep' });
    C.modules.forEach((m) => {
      const r = d.per[m.id], rc = d.rec[m.id];
      ul.append(el('li', null, el('span', { class: 'tg-id', text: m.n }), el('span', { class: 'tg-t' }, el('a', { href: '#/m/' + m.n, text: m.title }), ' ', rc ? el('span', { class: 'tag tag-' + rc.level, text: rc.label }) : null),
        el('span', { class: 'tg-m' }, r ? bar(r.ok / r.n, r.ok / r.n >= PASS ? 'good' : r.ok / r.n < 0.5 ? 'weak' : '') : null, el('span', { text: r ? r.ok + '/' + r.n : '—' }))));
    });
    box.append(el('h2', { class: 'sh', text: '诊断结果' }), ul,
      el('div', { class: 'tx', html: md('**精学**：逐节读、做全部练习。**快速过**：读每节的拆解公式与要点，只做练习。**速读+检查点**：直接做该章检查点，错的再回对应小节。第 0 章的读式方法建议所有人都过一遍（10 分钟）。') }));
    return box;
  }

  /* ---------------- exam ---------------- */
  function viewExam() {
    const E = C.examDef;
    setTitle('毕业考试');
    const p = el('div', { class: 'page' });
    p.append(el('h1', null, '毕业考试', el('span', { class: 'en', text: 'Final exam' })));
    if (!E) { p.append(el('p', { text: '考试未加载。' })); main.append(p); return; }
    const hist = S.exam.history || [];
    p.append(el('div', { class: 'meta', text: E.items.length + ' 题 · 限时 ' + E.minutes + ' 分钟 · 通过线 ' + pct(E.pass) + ' · 全部为课程中未出现过的公式' }));
    if (E.intro) p.append(el('div', { class: 'tx', html: md(E.intro) }));
    if (hist.length) {
      const best = hist.reduce((a, b) => (b.score > a.score ? b : a));
      p.append(el('div', { class: 'meta', text: '已考 ' + hist.length + ' 次 · 最好 ' + pct(best.score) + (best.score >= E.pass ? '（通过）' : '') }));
    }
    const area = el('div');
    const startBtn = el('button', { class: 'btn', type: 'button', text: S.exam.draft ? '继续进行中的考试 →' : '开始考试（计时开始）→' });
    startBtn.onclick = () => { if (!S.exam.draft) { S.exam.draft = { start: Date.now(), resp: {} }; flush(); } startBtn.remove(); runExam(area); };
    p.append(startBtn, area);
    if (hist.length) {
      const last = hist[hist.length - 1];
      p.append(el('h2', { class: 'sh', text: '上次成绩 · ' + pct(last.score) }), targetReport(last.bt));
    }
    main.append(p);
    if (S.exam.draft) { startBtn.remove(); runExam(area); }
  }
  function runExam(area) {
    const E = C.examDef;
    const d = S.exam.draft;
    const timer = el('div', { class: 'timer' });
    area.append(timer);
    let qs;
    qs = quizSet(E.items, {
      submitText: '交卷',
      onChange(comps) { d.resp = {}; comps.forEach((c) => { if (c.isAnswered()) d.resp[c.item.id] = c.response(); }); save(); },
      onSubmit(res) {
        clearInterval(iv);
        const score = res.filter((r) => r.ok).length / res.length;
        const bt = byTarget(res);
        const used = Math.round((Date.now() - d.start) / 1000);
        S.exam.history.push({ ts: Date.now(), score, bt, used });
        S.exam.draft = null;
        flush();
        timer.className = 'score ' + (score >= E.pass ? 'pass' : 'fail');
        timer.innerHTML = '';
        timer.append(el('b', { text: pct(score) }), el('span', { text: (score >= E.pass ? '通过。' : '未通过（需 ' + pct(E.pass) + '）。') + ' 用时 ' + Math.floor(used / 60) + ' 分 ' + (used % 60) + ' 秒。下方为各目标得分与逐题解析。' }));
        timer.after(targetReport(bt));
        timer.scrollIntoView({ behavior: 'smooth' });
      },
    });
    qs.comps.forEach((c) => c.setResponse(d.resp[c.item.id]));
    qs.upd();
    area.append(qs.node);
    const tick = () => {
      const left = E.minutes * 60 - Math.floor((Date.now() - d.start) / 1000);
      if (left <= 0) { clearInterval(iv); timer.textContent = '时间到，自动交卷'; qs.grade(); return; }
      timer.textContent = '剩余 ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    };
    const iv = setInterval(tick, 1000);
    tick();
    cleanup = () => clearInterval(iv);
  }

  /* ---------------- notation reference ---------------- */
  function viewRef(q0) {
    setTitle('符号速查');
    const p = el('div', { class: 'page wide' });
    p.append(el('h1', null, '符号速查', el('span', { class: 'en', text: 'Notation reference' })));
    const cats = [...new Set(C.notationList.map((n) => n.cat))];
    let cat = null;
    const input = el('input', { class: 'search', type: 'search', placeholder: '搜索：符号名、读法、LaTeX、含义（如 expectation、\\mathbb、期望、argmax）', value: q0 || '', 'aria-label': '搜索符号' });
    const chips = el('div', { class: 'chips' });
    const list = el('div', { class: 'ref' });
    const count = el('div', { class: 'meta' });
    const chipBtn = (c, label) => el('button', { type: 'button', class: 'chip-b' + (cat === c ? ' on' : ''), text: label, onclick: () => { cat = c; drawChips(); draw(); } });
    function drawChips() { chips.innerHTML = ''; chips.append(chipBtn(null, '全部')); cats.forEach((c) => chips.append(chipBtn(c, c))); }
    const norm = (s) => String(s || '').toLowerCase();
    // pre-render rows lazily
    const rows = C.notationList.map((n) => ({ n, hay: norm([n.sym, n.src, n.name, n.en, n.say, n.mean, n.use, n.warn, n.cat, (n.alias || []).join(' ')].join(' ')), node: null }));
    function rowNode(r) {
      if (r.node) return r.node;
      const n = r.n;
      const src = n.src || n.sym;
      r.node = el('div', { class: 'ref-r' },
        el('div', { class: 'ref-s', html: tex(n.sym, false) }),
        el('div', { class: 'ref-b' },
          el('div', { class: 'ref-name' }, el('span', { html: inline(n.name) }), n.en ? el('span', { class: 'en', text: n.en }) : null),
          el('div', { class: 'ref-src' }, el('code', { text: src, title: '点击复制 LaTeX', onclick: (e) => { navigator.clipboard && navigator.clipboard.writeText(src); e.target.classList.add('copied'); setTimeout(() => e.target.classList.remove('copied'), 800); } })),
          n.say ? el('div', { class: 'say' }, el('span', { class: 'say-k', text: 'say' }), el('span', { text: n.say })) : null,
          n.mean ? el('div', { class: 'ref-m', html: inline(n.mean) }) : null,
          n.use ? el('div', { class: 'ref-u' }, el('span', { class: 'ref-k', text: '论文中' }), el('span', { html: inline(n.use) })) : null,
          n.warn ? el('div', { class: 'ref-w' }, el('span', { class: 'ref-k', text: '注意' }), el('span', { html: inline(n.warn) })) : null));
      return r.node;
    }
    function draw() {
      const q = norm(input.value).trim();
      const terms = q.split(/\s+/).filter(Boolean);
      list.innerHTML = '';
      let shown = 0;
      let lastCat = null;
      rows.forEach((r) => {
        if (cat && r.n.cat !== cat) return;
        if (terms.length && !terms.every((t) => r.hay.includes(t))) return;
        if (r.n.cat !== lastCat && !terms.length) { list.append(el('h2', { class: 'ref-cat', text: r.n.cat })); lastCat = r.n.cat; }
        list.append(rowNode(r));
        shown++;
      });
      count.textContent = shown + ' / ' + rows.length + ' 条';
      if (!shown) list.append(el('p', { class: 'meta', text: '无匹配。试试英文名或 LaTeX 命令。' }));
    }
    input.addEventListener('input', () => { draw(); history.replaceState(null, '', '#/ref' + (input.value ? '?q=' + encodeURIComponent(input.value) : '')); });
    drawChips(); draw();
    p.append(input, chips, count, list);
    main.append(p);
    setTimeout(() => input.focus(), 0);
  }

  /* ---------------- mastery map ---------------- */
  function viewMap() {
    setTitle('掌握度');
    const p = el('div', { class: 'page' });
    p.append(el('h1', null, '掌握度', el('span', { class: 'en', text: 'Mastery map' })));
    p.append(el('div', { class: 'tx', html: md('每个目标的掌握度 = 该目标下所有小节练习与检查点题中**最近一次答对**的比例（≥ 80% 记为掌握）。重做错题会更新它。') }));
    const all = Object.keys(C.targets());
    const mastered = all.filter((t) => targetMastery(t).frac >= PASS).length;
    p.append(el('div', { class: 'map-sum' }, bar(all.length ? mastered / all.length : 0, 'good'), el('span', { text: mastered + '/' + all.length + ' 个目标已掌握' })));
    const grid = el('div', { class: 'map-grid' });
    C.modules.forEach((m) => {
      const cp = S.cp[m.id];
      const card = el('div', { class: 'map-m' });
      card.append(el('div', { class: 'map-h' }, el('a', { href: '#/m/' + m.n, text: m.n + ' ' + m.title }),
        el('a', { href: '#/cp/' + m.n, class: 'map-cp' + (cp && cp.pass ? ' pass' : ''), text: cp ? '检查点 ' + pct(cp.score) : '检查点未做' })));
      const cells = el('div', { class: 'map-cells' });
      (m.targets || []).forEach((t) => {
        const ms = targetMastery(t.id);
        const lvl = ms.answered === 0 ? 0 : ms.frac >= PASS ? 3 : ms.frac >= 0.5 ? 2 : 1;
        cells.append(el('div', { class: 'map-c l' + lvl, title: ms.ok + '/' + ms.total },
          el('span', { class: 'tg-id', text: t.id }), el('span', { class: 'map-t', html: inline(t.text) }), el('span', { class: 'map-f', text: ms.answered ? pct(ms.frac) : '—' })));
      });
      card.append(cells);
      grid.append(card);
    });
    p.append(grid);
    p.append(el('div', { class: 'legend' }, el('span', { class: 'map-c l0' }, '未开始'), el('span', { class: 'map-c l1' }, '< 50%'), el('span', { class: 'map-c l2' }, '50–79%'), el('span', { class: 'map-c l3' }, '≥ 80% 掌握')));
    p.append(progressTools());
    main.append(p);
  }
  function progressTools() {
    const box = el('details', { class: 'tools' }, el('summary', { text: '进度数据' }));
    const exp = el('button', { class: 'btn ghost', type: 'button', text: '导出 JSON', onclick: () => {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = el('a', { href: URL.createObjectURL(blob), download: 'ai-math-progress.json' });
      document.body.append(a); a.click(); a.remove();
    } });
    const file = el('input', { type: 'file', accept: 'application/json', hidden: true, onchange: (e) => {
      const f = e.target.files[0]; if (!f) return;
      f.text().then((t) => { try { S = Object.assign(blank(), JSON.parse(t)); flush(); route(); } catch (err) { alert('文件无法解析'); } });
    } });
    const imp = el('button', { class: 'btn ghost', type: 'button', text: '导入 JSON', onclick: () => file.click() });
    const rst = el('button', { class: 'btn ghost danger', type: 'button', text: '清空进度', onclick: () => { if (confirm('清空全部进度？不可撤销。')) { store.reset(); route(); } } });
    box.append(el('div', { class: 'tools-b' }, exp, imp, rst, file), el('p', { class: 'meta', text: '进度只保存在本浏览器的 localStorage 中。' }));
    return box;
  }

  /* ---------------- review ---------------- */
  function viewReview() {
    setTitle('错题复习');
    const p = el('div', { class: 'page' });
    p.append(el('h1', null, '错题复习', el('span', { class: 'en', text: 'Review' })));
    const ids = wrongIds();
    if (!ids.length) {
      p.append(el('p', { class: 'meta', text: Object.keys(S.ans).length ? '没有待复习的题。最近一次都答对了。' : '还没有答题记录。' }));
      main.append(p); return;
    }
    p.append(el('div', { class: 'meta', text: ids.length + ' 题最近一次答错。答对后下次进入本页即移出。' }));
    const groups = {};
    ids.forEach((id) => { const it = C.items[id]; const k = it.ctx.module || (it.m) || 'diag'; (groups[k] = groups[k] || []).push(it); });
    Object.keys(groups).sort((a, b) => { const ma = modById(a), mb = modById(b); return (ma ? ma.n : 99) - (mb ? mb.n : 99); }).forEach((k) => {
      const m = modById(k);
      p.append(el('h2', { class: 'sh', text: m ? m.n + ' ' + m.title : '诊断' }));
      groups[k].forEach((it) => {
        const where = it.ctx.unit ? el('a', { href: '#/u/' + it.ctx.unit, class: 'q-src', text: '来自 ' + it.ctx.unit }) : el('span', { class: 'q-src', text: it.ctx.kind === 'cp' ? '来自检查点' : '来自诊断' });
        const c = renderQuestion(it, { mode: 'instant' });
        c.node.querySelector('.q-h').append(where);
        p.append(c.node);
      });
    });
    main.append(p);
  }

  /* ---------------- horizontal-scroll hint for wide formulas ---------------- */
  const SCROLLERS = '.eq, .dx-f, .dmath, .opt-t, .tblw, .wg-out, .dx-snip, .ref-s';
  function updOverflow(e) {
    const more = e.scrollWidth - e.clientWidth > 2;
    e.classList.toggle('xs', more && e.scrollLeft + e.clientWidth < e.scrollWidth - 2);
    e.classList.toggle('xs-l', more && e.scrollLeft > 2);
  }
  function markOverflow() { main.querySelectorAll(SCROLLERS).forEach(updOverflow); }
  document.addEventListener('scroll', (e) => { const t = e.target; if (t && t.matches && t.matches(SCROLLERS)) updOverflow(t); }, true);
  window.addEventListener('resize', () => { clearTimeout(markOverflow.t); markOverflow.t = setTimeout(markOverflow, 150); });
  document.addEventListener('click', () => setTimeout(markOverflow, 50));

  /* ---------------- keyboard & mobile nav ---------------- */
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) { if (e.key === 'Escape') t.blur(); return; }
    const h = location.hash;
    if (e.key === 't') toggleTheme();
    else if (e.key === '/') { e.preventDefault(); if (h.startsWith('#/ref')) { const s = $('.search'); s && s.focus(); } else location.hash = '#/ref'; }
    else if (e.key === 'n' || e.key === 'p') {
      const mu = /^#\/u\/(.+)$/.exec(h);
      if (!mu) return;
      const all = allUnits(), i = all.indexOf(C.units[decodeURIComponent(mu[1])]);
      const tgt = all[i + (e.key === 'n' ? 1 : -1)];
      if (tgt) location.hash = '#/u/' + tgt.id;
    }
  });
  $('#menu').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
  $('#theme').addEventListener('click', toggleTheme);

  route();
})();
