/* Rendering of content blocks: text markup, equations, dissection, quizzes, derivations. */
(function () {
  'use strict';
  const C = window.Course;
  const UI = (C.ui = {});

  /* ---------- small DOM helper ---------- */
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((k) => k != null && e.append(k.nodeType ? k : document.createTextNode(k)));
    return e;
  }
  UI.el = el;

  /* ---------- math ---------- */
  const cache = new Map();
  function tex(t, display) {
    const key = (display ? 'D' : 'I') + t;
    let h = cache.get(key);
    if (h === undefined) {
      h = katex.renderToString(t, C.katexOpts(display));
      if (cache.size > 4000) cache.clear();
      cache.set(key, h);
    }
    return h;
  }
  UI.tex = tex;

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  UI.esc = esc;

  /* inline markup (no paragraphs) */
  function inline(src) {
    const math = [];
    let s = String(src).replace(/\\\$/g, '\u0001');
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => (math.push([t, true]), '\u0002' + (math.length - 1) + '\u0003'));
    s = s.replace(/\$([^$]+?)\$/g, (_, t) => (math.push([t, false]), '\u0002' + (math.length - 1) + '\u0003'));
    s = esc(s)
      .replace(/\{\{([\s\S]+?)\}\}/g, '<code>$1</code>')
      .replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)\*(?![*\w])/g, '$1<em>$2</em>')
      .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '<span class="term">$1<span class="en">$2</span></span>');
    s = s.replace(/\u0002(\d+)\u0003/g, (_, i) => {
      const [t, d] = math[+i];
      return d ? '<span class="dmath">' + tex(t.replace(/\u0001/g, '\\$'), true) + '</span>' : tex(t.replace(/\u0001/g, '\\$'), false);
    });
    return s.replace(/\u0001/g, '$');
  }
  UI.inline = inline;

  const cjk = /[\u3000-\u9fff\uff00-\uffef]/;
  function joinLines(lines) {
    let out = '';
    lines.forEach((l, i) => {
      l = l.trim();
      if (i && out && !(cjk.test(out[out.length - 1]) || cjk.test(l[0]))) out += ' ';
      out += l;
    });
    return out;
  }
  /* block markup: paragraphs, "- " bullets, "1. " numbered */
  function md(src) {
    const paras = String(src).replace(/^\n+|\s+$/g, '').split(/\n\s*\n/);
    let html = '';
    paras.forEach((p) => {
      const lines = p.split('\n');
      let buf = [], list = null, ltype = null;
      const flushP = () => { if (buf.length) html += '<p>' + inline(joinLines(buf)) + '</p>'; buf = []; };
      const flushL = () => { if (list) html += '<' + ltype + '>' + list.map((x) => '<li>' + inline(joinLines(x)) + '</li>').join('') + '</' + ltype + '>'; list = null; };
      lines.forEach((l) => {
        const b = /^\s*-\s+(.*)$/.exec(l), n = /^\s*\d+\.\s+(.*)$/.exec(l);
        if (b || n) {
          flushP();
          const t = b ? 'ul' : 'ol';
          if (list && ltype !== t) flushL();
          if (!list) { list = []; ltype = t; }
          list.push([(b || n)[1]]);
        } else if (list && /^\s{2,}\S/.test(l)) list[list.length - 1].push(l);
        else { flushL(); buf.push(l); }
      });
      flushP(); flushL();
    });
    return html;
  }
  UI.md = md;

  /* ---------- block renderers ---------- */
  const NOTE_LABEL = { key: '要点', say: '读法', trap: '陷阱', paper: '论文中', eng: '工程视角' };

  function renderBlocks(blocks, ctx) {
    const frag = document.createDocumentFragment();
    (blocks || []).forEach((b) => frag.append(renderBlock(b, ctx)));
    return frag;
  }
  UI.renderBlocks = renderBlocks;

  function renderBlock(b, ctx) {
    switch (b.type) {
      case 'text': return el('div', { class: 'tx', html: md(b.src) });
      case 'h': return el('h2', { class: 'sh', html: inline(b.src) });
      case 'eq': return renderEq(b);
      case 'dissect': return renderDissect(b);
      case 'note': return el('aside', { class: 'note note-' + b.kind },
        el('span', { class: 'note-k', text: NOTE_LABEL[b.kind] || b.kind }), el('div', { class: 'note-b', html: md(b.src) }));
      case 'table': return renderTable(b);
      case 'q': return renderQuestion(b, { mode: 'instant' }).node;
      case 'derive': return renderDerive(b);
      case 'widget': return renderWidget(b);
      case 'cite': return renderCite(b);
      default: return el('div', { class: 'err', text: 'Unknown block ' + b.type });
    }
  }

  function renderEq(b) {
    const box = el('div', { class: 'eqb' }, el('div', { class: 'eq', html: tex(b.tex, true) }));
    if (b.say) box.append(el('div', { class: 'say' }, el('span', { class: 'say-k', text: 'say' }), el('span', { text: b.say })));
    if (b.note) box.append(el('div', { class: 'eq-note', html: inline(b.note) }));
    return box;
  }

  function renderTable(b) {
    const t = el('table', { class: 'tbl' + (b.compact ? ' tbl-c' : '') });
    if (b.head) t.append(el('thead', null, el('tr', null, b.head.map((h) => el('th', { html: inline(h) })))));
    t.append(el('tbody', null, b.rows.map((r) => el('tr', null, r.map((c) => el('td', { html: inline(c) }))))));
    return el('div', { class: 'tblw' }, t);
  }

  function renderCite(b) {
    const parts = [b.authors, b.year].filter(Boolean).join(', ');
    const n = el('div', { class: 'cite' },
      el('span', { class: 'cite-t', text: b.title }),
      el('span', { class: 'cite-a', text: ' — ' + parts + (b.venue ? ' · ' + b.venue : '') }),
      b.where ? el('span', { class: 'cite-w', html: ' · ' + inline(b.where) }) : null);
    if (b.url) n.append(' · ', el('a', { href: b.url, target: '_blank', rel: 'noopener', text: b.url.replace(/^https?:\/\//, '') }));
    return n;
  }

  /* ---------- formula dissection ---------- */
  function renderDissect(b) {
    let prep;
    try { prep = C.prepDissect(b.tex); } catch (e) { return el('div', { class: 'err', text: e.message }); }
    const keys = Object.keys(b.parts);
    const fig = el('figure', { class: 'dx' });
    const f = el('div', { class: 'dx-f', tabindex: '0', role: 'group', 'aria-label': '可拆解公式：悬停或用方向键查看各部分', html: tex(prep.tex, true) });
    const card = el('div', { class: 'dx-card', 'aria-live': 'polite' });
    fig.append(f, card);
    let cur = null;

    const def = () => {
      card.innerHTML = '';
      card.classList.remove('on');
      if (b.gist) card.append(el('div', { class: 'dx-gist', html: inline(b.gist) }));
      if (b.say) card.append(el('div', { class: 'say' }, el('span', { class: 'say-k', text: 'say' }), el('span', { text: b.say })));
      card.append(el('div', { class: 'dx-hint', text: keys.length + ' 个部分 · 悬停 / 点按公式各部分，或聚焦后用 ← → 浏览' }));
    };
    const partRow = (k) => {
      const p = b.parts[k] || [];
      return [
        el('div', { class: 'dx-snip', html: tex(prep.snippets[k] || '?', false) }),
        el('div', { class: 'dx-what', html: inline(p[0] || '') }),
        el('dl', { class: 'dx-dl' },
          el('dt', { text: '类型' }), el('dd', { html: inline(p[1] || '—') }),
          el('dt', { text: '读作' }), el('dd', { class: 'dx-say', text: p[2] || '—' }),
          el('dt', { text: '作用' }), el('dd', { html: inline(p[3] || '—') })),
      ];
    };
    const select = (k) => {
      f.querySelectorAll('.dx-on').forEach((x) => x.classList.remove('dx-on'));
      cur = k;
      if (k == null) return def();
      f.querySelectorAll('[data-k="' + k + '"]').forEach((x) => x.classList.add('dx-on'));
      card.innerHTML = '';
      card.classList.add('on');
      card.append(...partRow(k));
    };
    f.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-k]');
      if (t && f.contains(t) && t.dataset.k !== cur) select(t.dataset.k);
    });
    f.addEventListener('click', (e) => {
      const t = e.target.closest('[data-k]');
      select(t && f.contains(t) ? t.dataset.k : null);
    });
    f.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        let i = keys.indexOf(cur);
        i = e.key === 'ArrowRight' ? (i + 1) % keys.length : (i <= 0 ? keys.length - 1 : i - 1);
        select(keys[i]);
      } else if (e.key === 'Escape') select(null);
    });
    def();

    const all = el('details', { class: 'dx-all' }, el('summary', { text: '逐项拆解' }));
    const tbl = el('div', { class: 'dx-list' });
    keys.forEach((k) => {
      const row = el('div', { class: 'dx-item', onmouseenter: () => select(k), onclick: () => select(k) }, ...partRow(k));
      tbl.append(row);
    });
    all.append(tbl);
    fig.append(all);
    if (b.cite) fig.append(el('figcaption', { class: 'dx-cite', html: inline(b.cite) }));
    return fig;
  }
  UI.renderDissect = renderDissect;

  /* ---------- derivation ---------- */
  function renderDerive(b) {
    const box = el('div', { class: 'der' });
    box.append(el('div', { class: 'der-h' }, el('span', { class: 'der-k', text: '推导' }), el('span', { html: inline(b.title || '') })));
    if (b.goal) box.append(el('div', { class: 'der-goal', html: md(b.goal) }));
    const ol = el('ol', { class: 'der-steps' });
    const steps = b.steps.map(([t, why]) => {
      const li = el('li', { class: 'der-s', hidden: true });
      if (t) li.append(el('div', { class: 'eq', html: tex(t, true) }));
      if (why) li.append(el('div', { class: 'der-why', html: md(why) }));
      ol.append(li);
      return li;
    });
    box.append(ol);
    let shown = 0;
    const endNode = b.end ? el('div', { class: 'der-end', hidden: true, html: md(b.end) }) : null;
    if (endNode) box.append(endNode);
    const next = el('button', { class: 'btn', type: 'button' });
    const allB = el('button', { class: 'btn ghost', type: 'button', text: '全部展开' });
    const upd = () => {
      next.textContent = shown < steps.length ? '下一步 ' + (shown + 1) + '/' + steps.length : '重新开始';
      allB.hidden = shown >= steps.length;
      if (endNode) endNode.hidden = shown < steps.length;
    };
    next.onclick = () => {
      if (shown >= steps.length) { steps.forEach((s) => (s.hidden = true)); shown = 0; }
      else { steps[shown].hidden = false; shown++; }
      upd();
    };
    allB.onclick = () => { steps.forEach((s) => (s.hidden = false)); shown = steps.length; upd(); };
    box.append(el('div', { class: 'der-ctl' }, el('span', { class: 'der-tip', text: '先自己推一步，再展开核对。' }), next, allB));
    upd();
    return box;
  }

  /* ---------- widgets ---------- */
  function renderWidget(b) {
    const box = el('div', { class: 'wg', 'data-w': b.name });
    const fn = C.widgetDefs[b.name];
    if (!fn) { box.append(el('div', { class: 'err', text: 'Missing widget: ' + b.name })); return box; }
    // mount after insertion so sizes are known
    requestAnimationFrame(() => {
      try { fn(box, b.opts || {}, C.W); }
      catch (e) { console.error('widget ' + b.name, e); box.append(el('div', { class: 'err', text: 'Widget error: ' + e.message })); }
    });
    return box;
  }

  /* ---------- numeric expression parser ---------- */
  function evalNum(str) {
    const s = String(str).trim().toLowerCase().replace(/×/g, '*').replace(/−/g, '-').replace(/，/g, ',').replace(/\s+/g, '');
    if (!s) return NaN;
    let i = 0;
    const peek = () => s[i];
    function num() {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/.exec(s.slice(i));
      if (m) { i += m[0].length; return parseFloat(m[0]); }
      const id = /^[a-z]+/.exec(s.slice(i));
      if (id) {
        i += id[0].length;
        const n = id[0];
        if (n === 'pi') return Math.PI;
        if (n === 'e') return Math.E;
        const fns = { ln: Math.log, log: Math.log, log2: Math.log2, sqrt: Math.sqrt, exp: Math.exp };
        if (n === 'log' && s.slice(i, i + 1) === '2') { i++; return Math.log2(atom()); }
        if (fns[n]) return fns[n](atom());
        throw 0;
      }
      throw 0;
    }
    function atom() {
      if (peek() === '(') { i++; const v = add(); if (peek() !== ')') throw 0; i++; return v; }
      if (peek() === '-') { i++; return -atom(); }
      if (peek() === '+') { i++; return atom(); }
      return num();
    }
    function pow() { const b = atom(); if (peek() === '^') { i++; return Math.pow(b, powR()); } return b; }
    function powR() { if (peek() === '-') { i++; return -pow(); } return pow(); }
    function mul() {
      let v = pow();
      for (;;) {
        if (peek() === '*') { i++; v *= pow(); }
        else if (peek() === '/') { i++; v /= pow(); }
        else if (peek() === '(' || /[a-z]/.test(peek() || '')) v *= pow(); // implicit multiplication
        else return v;
      }
    }
    function add() {
      let v = mul();
      for (;;) {
        if (peek() === '+') { i++; v += mul(); }
        else if (peek() === '-') { i++; v -= mul(); }
        else return v;
      }
    }
    try { const v = add(); return i === s.length ? v : NaN; } catch (e) { return NaN; }
  }
  UI.evalNum = evalNum;

  /* ---------- questions ---------- */
  const KIND = { mc: '选择', ms: '多选', num: '计算' };
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function order(item) {
    const n = item.o.length, idx = [...Array(n).keys()];
    if (item.fixed) return idx;
    let h = hash(item.id || item.q);
    for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  }

  /* opts.mode: 'instant' (grade on answer, record) | 'deferred' (container calls grade())
     returns {node, response(), setResponse(r), grade() -> bool|null, reveal(ok)} */
  function renderQuestion(item, opts) {
    opts = opts || {};
    const mode = opts.mode || 'instant';
    const S = C.store;
    const node = el('div', { class: 'q', 'data-id': item.id });
    const prev = S && S.ans(item.id);
    const head = el('div', { class: 'q-h' }, el('span', { class: 'q-k', text: item.k || KIND[item.qt] }));
    if (opts.label) head.prepend(el('span', { class: 'q-n', text: opts.label }));
    if (mode === 'instant' && prev) head.append(el('span', { class: 'q-prev ' + (prev.ok ? 'ok' : 'no'), text: prev.ok ? '已掌握' : '上次答错' }));
    node.append(head, el('div', { class: 'q-q', html: md(item.q) }));
    const fb = el('div', { class: 'q-fb', hidden: true });
    let locked = false, sel = null, multi = new Set(), input = null;
    let optBtns = [];
    const ctl = el('div', { class: 'q-ctl' });

    const correctOf = () => (item.qt === 'ms' ? new Set(item.a) : item.a);

    function response() {
      if (item.qt === 'mc') return sel;
      if (item.qt === 'ms') return [...multi].sort();
      return input.value;
    }
    function isAnswered() {
      const r = response();
      return item.qt === 'mc' ? r != null : item.qt === 'ms' ? r.length > 0 : String(r).trim() !== '';
    }
    function check() {
      const r = response();
      if (item.qt === 'mc') return r === item.a;
      if (item.qt === 'ms') { const c = correctOf(); return r.length === c.size && r.every((x) => c.has(x)); }
      const v = evalNum(r);
      if (!isFinite(v)) return false;
      const tol = item.tol != null ? item.tol : 0.01 * Math.max(1, Math.abs(item.a));
      return Math.abs(v - item.a) <= tol + 1e-12;
    }
    function reveal(ok) {
      locked = true;
      node.classList.remove('ok', 'no');
      node.classList.add(ok ? 'ok' : 'no');
      if (item.qt === 'mc' || item.qt === 'ms') {
        const c = correctOf();
        optBtns.forEach((bt) => {
          const i = +bt.dataset.i;
          const isC = item.qt === 'ms' ? c.has(i) : c === i;
          const picked = item.qt === 'ms' ? multi.has(i) : sel === i;
          bt.classList.toggle('c', isC);
          bt.classList.toggle('x', picked && !isC);
          bt.disabled = true;
        });
      } else input.disabled = true;
      fb.hidden = false;
      fb.innerHTML = '';
      let lead = ok ? '正确。' : '不对。';
      if (item.qt === 'num' && !ok) lead += ' 答案 ≈ ' + fmtNum(item.a) + '。';
      fb.append(el('div', { class: 'q-v', text: lead }));
      if (item.e) fb.append(el('div', { class: 'q-e', html: md(item.e) }));
    }
    function grade() {
      if (!isAnswered()) return null;
      const ok = check();
      if (S) S.record(item.id, ok);
      return ok;
    }
    function reset() {
      locked = false; sel = null; multi.clear();
      node.classList.remove('ok', 'no');
      optBtns.forEach((bt) => { bt.disabled = false; bt.classList.remove('c', 'x', 'sel'); bt.setAttribute('aria-pressed', 'false'); });
      if (input) { input.disabled = false; input.value = ''; }
      fb.hidden = true;
      retry.hidden = true;
      if (submit) submit.hidden = false;
    }
    const retry = el('button', { class: 'btn ghost', type: 'button', text: '重做', hidden: true, onclick: reset });
    let submit = null;
    function finishInstant() {
      const ok = grade();
      if (ok == null) return;
      reveal(ok);
      retry.hidden = false;
      if (submit) submit.hidden = true;
      if (opts.onAnswer) opts.onAnswer(ok);
    }

    if (item.qt === 'mc' || item.qt === 'ms') {
      const ol = el('div', { class: 'q-o' + (item.qt === 'ms' ? ' ms' : ''), role: item.qt === 'mc' ? 'radiogroup' : 'group' });
      order(item).forEach((i, pos) => {
        const bt = el('button', { class: 'opt', type: 'button', 'data-i': i, 'aria-pressed': 'false' },
          el('span', { class: 'opt-l', text: String.fromCharCode(65 + pos) }), el('span', { class: 'opt-t', html: inline(item.o[i]) }));
        bt.onclick = () => {
          if (locked) return;
          if (item.qt === 'mc') {
            sel = i;
            optBtns.forEach((b) => { b.classList.toggle('sel', b === bt); b.setAttribute('aria-pressed', b === bt); });
            if (mode === 'instant') finishInstant();
            else if (opts.onChange) opts.onChange();
          } else {
            multi.has(i) ? multi.delete(i) : multi.add(i);
            bt.classList.toggle('sel', multi.has(i));
            bt.setAttribute('aria-pressed', multi.has(i));
            if (opts.onChange) opts.onChange();
          }
        };
        optBtns.push(bt);
        ol.append(bt);
      });
      node.append(ol);
      if (item.qt === 'ms') {
        node.append(el('div', { class: 'q-tip', text: '可多选' }));
        if (mode === 'instant') { submit = el('button', { class: 'btn', type: 'button', text: '检查', onclick: finishInstant }); ctl.append(submit); }
      }
    } else {
      input = el('input', { class: 'q-in', type: 'text', inputmode: 'decimal', autocomplete: 'off', spellcheck: 'false', placeholder: item.ph || '如 0.25、1/4、ln(2)', 'aria-label': '答案' });
      input.addEventListener('input', () => opts.onChange && opts.onChange());
      if (mode === 'instant') {
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') finishInstant(); });
        submit = el('button', { class: 'btn', type: 'button', text: '检查', onclick: finishInstant });
      }
      node.append(el('div', { class: 'q-num' }, input, item.unit ? el('span', { class: 'q-unit', html: inline(item.unit) }) : null, submit));
    }
    ctl.append(retry);
    node.append(ctl, fb);

    function setResponse(r) {
      if (r == null) return;
      if (item.qt === 'mc') { sel = r; optBtns.forEach((b) => b.classList.toggle('sel', +b.dataset.i === r)); }
      else if (item.qt === 'ms') { multi = new Set(r); optBtns.forEach((b) => b.classList.toggle('sel', multi.has(+b.dataset.i))); }
      else input.value = r;
    }
    return { node, item, response, setResponse, grade, reveal, isAnswered };
  }
  UI.renderQuestion = renderQuestion;

  function fmtNum(x) {
    if (Number.isInteger(x)) return String(x);
    const a = Math.abs(x);
    return a !== 0 && (a < 1e-3 || a >= 1e6) ? x.toExponential(3) : String(+x.toPrecision(4));
  }
  UI.fmtNum = fmtNum;
})();
