/* Content definition layer. Pure JS (no DOM) so it also loads in Node for validation.
 * Content files call Course.module / Course.notation / Course.diagnostic / Course.exam
 * using the block helpers in Course.h. See README.md "Editing content". */
(function (g) {
  'use strict';
  const Course = (g.Course = g.Course || {});
  Course.modules = [];
  Course.units = {};          // unitId -> unit
  Course.items = {};          // questionId -> item (for review page)
  Course.notationList = [];
  Course.diagItems = [];
  Course.examDef = null;
  Course.widgetDefs = Course.widgetDefs || {};

  // Accept both tagged-template and plain-string calls; always keep raw backslashes.
  const raw = (s, v) => (Array.isArray(s) && s.raw ? String.raw(s, ...v) : String(s));
  const R = (s, ...v) => raw(s, v);

  const h = {
    R,
    /* Text block. Markup: $inline$, $$display$$, **bold**, {{code}}, [[中文|English]] term,
       blank line = new paragraph, lines starting with "- " = bullet list. */
    T: (s, ...v) => ({ type: 'text', src: raw(s, v) }),
    /* Sub-heading inside a unit. */
    H: (s, ...v) => ({ type: 'h', src: raw(s, v) }),
    /* Display equation. say = how to read it aloud (English). */
    EQ: (tex, say, note) => ({ type: 'eq', tex, say, note }),
    /* Formula dissection. tex marks parts with ⟦key: ... ⟧ (nestable).
       parts: { key: [what, typeOrShape, sayAloud, whatItDoes] } ; opts: {say, gist, cite} */
    D: (tex, parts, opts) => Object.assign({ type: 'dissect', tex, parts }, opts || {}),
    /* Interactive widget registered via Course.widget(name, fn). */
    W: (name, opts) => ({ type: 'widget', name, opts: opts || {} }),
    /* Callout. kind: 'key' 要点 | 'say' 读法 | 'trap' 陷阱 | 'paper' 论文里 | 'eng' 工程视角 */
    NOTE: (kind, s, ...v) => ({ type: 'note', kind, src: raw(s, v) }),
    /* Table: headers [..], rows [[..],..]; every cell uses text markup. */
    TABLE: (head, rows, opts) => Object.assign({ type: 'table', head, rows }, opts || {}),
    /* Single-choice question. {q, o:[options], a:index, e:explanation, k:kindLabel, t:[targets], fixed} */
    MC: (o) => Object.assign({ type: 'q', qt: 'mc' }, o),
    /* Multi-select. a: [indices] */
    MS: (o) => Object.assign({ type: 'q', qt: 'ms' }, o),
    /* Numeric. a: number; tol: absolute tolerance (default 1% of max(1,|a|)). Input accepts
       expressions such as 1/3, 2^-3, ln(2), sqrt(2), e, pi. */
    NUM: (o) => Object.assign({ type: 'q', qt: 'num' }, o),
    /* Step-by-step derivation: {title, goal, steps:[[tex, why], ...], end} */
    DER: (o) => Object.assign({ type: 'derive' }, o),
    /* Citation line: {title, authors, year, venue, where, url} */
    CITE: (o) => Object.assign({ type: 'cite' }, o),
  };
  Course.h = h;

  function regItem(item, id, ctx) {
    item.id = item.id || id;
    item.ctx = ctx; // {module, unit, kind}
    if (!item.t && ctx.t) item.t = ctx.t.slice();
    if (typeof item.t === 'string') item.t = [item.t];
    if (Course.items[item.id]) throw new Error('Duplicate question id ' + item.id);
    Course.items[item.id] = item;
  }

  Course.module = function (m) {
    m.units = m.units || [];
    m.checkpoint = m.checkpoint || [];
    m.units.forEach((u, ui) => {
      u.module = m.id;
      u.index = ui;
      if (Course.units[u.id]) throw new Error('Duplicate unit id ' + u.id);
      Course.units[u.id] = u;
      let qi = 0;
      (u.blocks || []).forEach((b) => {
        if (b.type === 'q') regItem(b, u.id + '.q' + ++qi, { module: m.id, unit: u.id, kind: 'unit', t: u.t });
      });
    });
    m.checkpoint.forEach((b, i) => regItem(b, 'cp' + m.n + '.q' + (i + 1), { module: m.id, kind: 'cp' }));
    Course.modules.push(m);
    Course.modules.sort((a, b) => a.n - b.n);
    return m;
  };
  Course.notation = (list) => { Course.notationList.push(...list); };
  Course.diagnostic = (items) => {
    items.forEach((b, i) => regItem(b, 'dg.q' + (Course.diagItems.length + i + 1), { kind: 'diag' }));
    Course.diagItems.push(...items);
  };
  Course.exam = (def) => {
    def.items.forEach((b, i) => regItem(b, 'ex.q' + (i + 1), { kind: 'exam' }));
    Course.examDef = def;
  };
  Course.widget = (name, fn) => { Course.widgetDefs[name] = fn; };

  Course.targets = function () {
    const out = {};
    Course.modules.forEach((m) => (m.targets || []).forEach((t) => (out[t.id] = Object.assign({ module: m.id }, t))));
    return out;
  };

  /* Dissection markers -> KaTeX \htmlData. Returns {tex, snippets:{key: innerTex}} */
  Course.prepDissect = function (src) {
    const snippets = {};
    const stack = [];
    let out = '';
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === '⟦') {
        const m = /^⟦([A-Za-z0-9_]+):/.exec(src.slice(i));
        if (!m) throw new Error('Bad dissect marker near: ' + src.slice(i, i + 20));
        stack.push({ key: m[1], start: i + m[0].length });
        out += '\\htmlData{k=' + m[1] + '}{';
        i += m[0].length - 1;
      } else if (ch === '⟧') {
        const top = stack.pop();
        if (!top) throw new Error('Unbalanced ⟧ in: ' + src);
        snippets[top.key] = src.slice(top.start, i).replace(/⟦[A-Za-z0-9_]+:|⟧/g, '');
        out += '}';
      } else out += ch;
    }
    if (stack.length) throw new Error('Unclosed ⟦ in: ' + src);
    return { tex: out, snippets, plain: src.replace(/⟦[A-Za-z0-9_]+:|⟧/g, '') };
  };

  Course.katexOpts = function (display) {
    return {
      displayMode: !!display,
      throwOnError: false,
      strict: 'ignore',
      trust: (c) => c.command === '\\htmlData',
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
