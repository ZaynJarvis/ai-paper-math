# AI 论文数学 — interactive course for reading the math in ML / LLM papers

A fully static site: HTML + CSS + vanilla JS. KaTeX 0.19.1 and its fonts are stored locally. There is no build step, no backend and no runtime network calls, and all paths are relative.

## Open / serve

- **Zero setup:** double-click `index.html`. It works from `file://` in Chrome, including saving progress.
- **Local server:** run `python3 -m http.server 8000` in this folder, then open <http://localhost:8000/>.
- **Any static host, at any subpath:** upload the folder as is. Routing uses the URL hash (`#/u/7.4`), so no server rewrites are needed. The test suite serves the site from `/some/sub/path/` to check this.
- To deploy only the site, you need `index.html`, `assets/` and `content/`. `tools/` and `screenshots/` are for development.

## Structure

```
index.html              shell; loads KaTeX, content files, engine, widgets (in this order)
assets/css/app.css      all styling (light/dark tokens, responsive)
assets/js/def.js        content API + registry (pure JS, also loaded by Node for validation)
assets/js/ui.js         renderers: text markup, equations, formula dissection, quizzes, derivations
assets/js/app.js        router, progress store (localStorage), views, nav, theme, keyboard
assets/js/widgets/      base.js = widget toolkit (controls, HiDPI canvas, axes, RNG, SVD…)
                        w-m2.js … w-m8.js = the 36 interactive widgets, grouped by module
assets/vendor/katex/    KaTeX JS/CSS/fonts (MIT licence)
content/course.js       suggested study plan (home page)
content/m0.js … m9.js   modules: targets, units, checkpoint
content/notation.js     notation reference (175 entries)
content/diagnostic.js   entry diagnostic (32 items)
content/exam.js         timed final exam (40 items, 45 min, pass 80%)
tools/                  validate.js, browser-test.js, shoot.js (dev only; `npm install` first)
screenshots/            review screenshots (desktop/mobile × light/dark)
```

Routes: `#/` home · `#/m/N` module · `#/u/N.k` unit · `#/cp/N` checkpoint · `#/diag` · `#/exam` · `#/ref` (`#/ref?q=…`) · `#/map` · `#/review`.

Keyboard: `n` / `p` go to the next / previous unit, `/` opens the notation search, and `t` switches the theme. On a dissection, focus the formula and use `←` / `→` to step through its parts.

Progress is stored in `localStorage` under the key `aimc:v1`. The mastery-map page has buttons to export, import or reset it.

## Contents

| # | Module | Time | Units | Unit quiz | Checkpoint | Dissections | Derivations | Widgets |
|---|---|---|---|---|---|---|---|---|
| 0 | 读式方法 How to read a formula | 1 h | 6 | 16 | 10 | 5 | 0 | 0 |
| 1 | 论文的记号与语言 Notation & language of papers | 2.5 h | 7 | 31 | 16 | 6 | 2 | 0 |
| 2 | 线性代数 Linear algebra | 5.5 h | 8 | 32 | 16 | 8 | 3 | 4 |
| 3 | 微积分与矩阵微积分 Calculus & matrix calculus | 4 h | 7 | 28 | 16 | 7 | 5 | 3 |
| 4 | 概率与统计 Probability & statistics | 5 h | 9 | 36 | 15 | 11 | 4 | 5 |
| 5 | 信息论 Information theory | 2.5 h | 6 | 24 | 14 | 5 | 3 | 3 |
| 6 | 优化 Optimization | 3 h | 8 | 33 | 15 | 10 | 5 | 6 |
| 7 | LLM 中的数学 Math of LLMs | 7 h | 11 | 46 | 16 | 17 | 4 | 10 |
| 8 | 超越下一个 token VAE · diffusion · RL · alignment | 5 h | 9 | 36 | 16 | 12 | 9 | 5 |
| 9 | 论文阅读室 Paper reading room (10 papers) | 4 h | 10 | 42 | 15 | 29 | 3 | 0 |
| | **Total** | **≈ 40 h** | **81** | **324** | **149** | **110** | **38** | **36** |

There are also 61 mastery targets, 175 notation entries, 32 diagnostic items and 40 exam items.

The paper reading room covers these papers:
- Transformer
- Adam and AdamW
- LoRA
- RoFormer (RoPE)
- VAE
- DDPM
- PPO
- InstructGPT and DPO
- CPC (InfoNCE) and CLIP
- DPR and RAG

Each paper's unit cites the title, authors, year, venue, and equation, section or algorithm numbers.

## Editing content

Each module is one file, `content/mN.js`, which calls `Course.module({...})`. Its building blocks are the helpers in `Course.h`, and `assets/js/def.js` documents them in its header. `content/m0.js` is the shortest complete example.

```js
const { R, T, H, EQ, D, W, NOTE, TABLE, MC, MS, NUM, DER, CITE } = Course.h;
Course.module({ id: 'm2', n: 2, title: '线性代数', short: '线性代数', en: 'Linear algebra', hours: '5.5 h',
  targets: [{ id: '2a', text: '…' }],
  units: [{ id: '2.1', title: '…', min: 20, t: ['2a'], blocks: [
    T`text with $inline$ math, **bold**, [[中文|English]] terms, {{code}}, - bullets`,
    EQ(R`\|x\|_2`, 'the two-norm of x'),
    D(R`⟦a:QK^\top⟧ / ⟦b:\sqrt{d_k}⟧`, { a: [what, typeOrShape, sayAloud, whatItDoes], b: [...] }, { say, gist, cite }),
    MC({ q: R`…`, o: [R`…`, R`…`], a: 0, e: R`explanation`, k: '形状' }),
    NUM({ q: R`…`, a: 0.25, tol: 0.01, e: R`…` }),
    DER({ title: R`…`, steps: [[R`tex`, R`why`], ...] }),
    W('linmap', { a: 1, b: 0.5, c: 0, d: 1 }),
  ] }],
  checkpoint: [ MC({ t: ['2a'], ... }), ... ],
});
```

Rules:
- Any string containing a backslash must use `R\`…\`` (String.raw). Never write `${` inside a template.
- Options are shuffled, so explanations must not refer to option letters.
- Every target needs at least one checkpoint item.

Question IDs come from their position, so moving questions resets their saved progress.

To add a widget, register it with `Course.widget('name', (root, opts, W) => …)` in a widget file. `base.js` documents the toolkit. A new content or widget file also needs a `<script defer>` line in `index.html`.

After editing, run `cd tools && npm install && node validate.js && node browser-test.js`.

## What was verified, and how

1. **Static validation** (`node tools/validate.js`) loads every content file in Node and renders all 8,696 TeX fragments with KaTeX in throw-on-error mode. It also checks:
   - question structure and answer indices
   - that dissection markers match their part lists
   - that target references exist and every target is covered by its module's checkpoint
   - that every widget name is defined
   - balanced text markup
   - plain string literals that would silently drop a TeX backslash (`'\ell'` becomes `ell`)

   Final result: **0 errors, 0 warnings**.

2. **Headless browser** (`node tools/browser-test.js`, using the installed Google Chrome through playwright-core). The site is served from a subpath, and all 107 routes are visited at 1280 px (light) and 390 px (dark). It asserts no console errors, page errors, failed or external requests, KaTeX error nodes or `.err` nodes, and no horizontal page overflow on mobile. Wide formulas scroll inside their own box, with a fade on the edge.
   - Every one of the 36 widgets is mounted and checked to change visibly when its first control moves.
   - The interaction tests cover:
     - grading right and wrong answers, then retry
     - dissection hover and keyboard navigation
     - progress persisting across a reload
     - "mark done", which goes to the next unit
     - the `n` / `p` / `t` keys
     - step-by-step derivation reveal
     - numeric answers and the expression parser
     - scoring and saving a checkpoint at 100%
     - the review list adding and removing a question
     - the mastery map
     - notation search
     - diagnostic recommendations appearing on the home page
     - the exam: start, saving a draft across a reload, the timer, submitting and saving the result
     - the mobile navigation drawer

   Final result: **1,074 checks passed, 0 problems**. Opening `index.html` directly over `file://` was checked separately: content, widgets, KaTeX fonts and saved progress all work.

3. **Math correctness** had two passes.
   - **Authoring pass.** Each module's author recomputed every numeric answer in Node or Python and checked widget computations against independent references (scipy, numerical integration, Monte Carlo). They checked formulas attributed to papers against the arXiv PDFs (downloaded, then converted with `pdftotext`) or the ar5iv LaTeX. That covers all 14 papers in module 9, the Adam and AdamW algorithms, the VAE, DDPM, PPO, InstructGPT and DPO equations used in module 8, the papers cited in module 7, and 16 papers behind exam questions.
   - **Independent review.** Five separate reviewers, who had not written the content, re-checked every formula, every answer key and distractor, and every widget calculation, again against the arXiv sources for modules 7–9 and the exam. They fixed the definite errors they found:
     - discounting in the policy-gradient derivation for γ < 1
     - the sign of PPO's L^PG
     - a complexity question that had two correct options
     - a "w.h.p." example
     - several imprecise wordings

     Of the open doubts they reported, the clear-cut ones were then fixed (for example the log-det domain, FlashAttention FLOPs, and the RAG dimension note); the rest are minor wording points.

4. **Visual review.** Screenshots of every widget and of representative pages, at desktop and mobile widths in both themes, were inspected, and layout problems were fixed. Representative images are in `screenshots/`.

## Not verified / known limitations

- **Devices.** Only tested in Chrome (desktop and mobile emulation). Safari and Firefox were not run, though nothing used is Chrome-specific apart from `color-mix()` in CSS (supported in current Safari and Firefox).
- **Accessibility.** No screen-reader pass. KaTeX outputs MathML alongside the visual formulas, and controls are real buttons and inputs.
- **Equations from memory.** A few attributions are from memory rather than the source PDF: RMSProp (Tieleman & Hinton lecture), Dauphin et al. 2014, Pascanu et al. 2013, and the GPT-3 schedule detail. Two exam items (Nesterov in Sutskever 2013, β-VAE) were checked by derivation only.
- **Paper typos.** Some papers contain misprints: RoFormer Eq. (16), and RAG Appendix G's "728-dimensional". The course points these out and teaches the corrected reading. If you compare against a different arXiv version, the equation numbers may differ.
- **"Unseen" exam formulas.** The final exam is built from formulas the course does not teach. Some topics (Gaussian KL, the PPO clip, Bradley–Terry) appear in both the course and the exam, but with different formulas and numbers.
- **Question IDs.** Question IDs depend on position, so reordering questions changes which saved answer belongs to which question.
