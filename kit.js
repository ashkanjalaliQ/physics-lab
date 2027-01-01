/* موتور مشترک آزمایش‌ها: هر آزمایش فقط جدول، شبیه‌ساز و تحلیل خودش را تعریف می‌کند.
   شبیه‌ساز: sim({ state, rows, save, changed }) → { el, show(i), expected(i), hint(i) }
   expected(i) مقدار هر ستون ورودی را برمی‌گرداند؛ null یعنی هنوز اندازه‌گیری نشده. */
(function () {
  const { el, fmt, parse, mean } = L;
  const fa = L.toFa;
  const K = {};
  const NS = 'http://www.w3.org/2000/svg';

  K.s = (tag, attrs, ...kids) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    kids.forEach((c) => e.append(c));
    return e;
  };
  K.t = (x, y, str, attrs) => { const e = K.s('text', Object.assign({ x, y, 'text-anchor': 'middle', 'font-size': 13, class: 'fill-mute' }, attrs)); e.textContent = str; if (/[\u0621-\u064A\u067E-\u06CC]/.test(String(str))) e.setAttribute('direction', 'rtl'); return e; };
  K.line = (x1, y1, x2, y2, cls = 'stroke-mute', w = 1.5, extra) => K.s('line', Object.assign({ x1, y1, x2, y2, class: cls, 'stroke-width': w }, extra));
  K.rect = (x, y, width, height, cls, extra) => K.s('rect', Object.assign({ x, y, width, height, class: cls }, extra));
  K.svg = (w, h, label) => K.s('svg', { viewBox: `0 0 ${w} ${h}`, class: 'mx-auto block h-auto w-full [direction:ltr]', role: 'img', 'aria-label': label });
  K.btn = (label, onClick, variant = 'soft') => UI.Button({ label, onClick, variant, cls: '!px-3 !py-1.5' });
  K.note = (text) => el('p', { class: 'mt-3 rounded-lg bg-sunk px-3 py-2 text-center text-sm' }, text || '');

  /* انیمیشن ساده: f از ۰ تا ۱ */
  K.anim = (ms, step, done) => {
    const t0 = performance.now();
    (function frame(now) {
      const f = Math.min(1, Math.max(0, (now - t0) / ms));
      step(f);
      if (f < 1) requestAnimationFrame(frame); else done && done();
    })(t0);
  };

  /* انیمیشنِ قابل لغو: با عوض شدن ردیف یا صفحه، حرکت قبلی نتیجه‌ای ثبت نمی‌کند */
  K.runner = () => {
    let run = 0;
    return {
      cancel() { run++; },
      anim(ms, node, step, done) {
        const me = ++run, alive = () => me === run && node.isConnected;
        K.anim(ms, (f) => { if (alive()) step(f); }, () => { if (alive() && done) done(); });
      },
    };
  };

  K.stat = (label, value, main) => UI.Stat({ label, value, main });
  K.pct = (p) => fmt(p, 1) + (Number.isFinite(p) ? '٪' : '');
  K.errPct = (value, real) => (Math.abs(value - real) / Math.abs(real)) * 100;
  /* برچسب قبولی خطا طبق جزوه: تا ۱۰٪ */
  K.verdict = (pct, complete) => el('div', {}, !complete
    ? UI.Badge({ ok: false, text: 'نتیجه‌ی موقت؛ ردیف‌های بعدی را هم پر کن' })
    : UI.Badge({ ok: pct <= 10, text: pct <= 10 ? 'خطا در محدوده‌ی قابل قبول (تا ۱۰٪)' : 'خطا بیش از ۱۰٪ است؛ بهتر است تکرار کنی' }));
  /* ستون |x − x̄| */
  K.devCol = (of, h, d = 3) => ({ h, key: 'dev_' + of, kind: 'calc', d, calc: ({ row, col }) => Math.abs(row[of] - mean(col(of))) });

  const inputs = (p) => p.cols.filter((c) => c.kind === 'input');
  const rowDone = (p, r) => inputs(p).every((c) => Number.isFinite(parse(r[c.key])));
  const doneCount = (p, rows) => rows.filter((r) => rowDone(p, r)).length;

  /* یک بخش از آزمایش */
  function part(exp, p, nextStep) {
    return {
      id: p.id, title: p.title, blurb: p.blurb,
      render(host, { state: s, save }) {
        const rows = s[p.id].rows;
        const guide = UI.Guide(), ana = el('div'), chart = el('div'), stats = UI.StatList();
        const pills = el('div', { class: 'flex flex-wrap items-center gap-1.5' });
        const next = () => rows.findIndex((r) => !rowDone(p, r));
        let sel = Math.max(0, next()), sim = null, tb = null, shownExpected = false;

        const paint = () => pills.replaceChildren(el('span', { class: 'text-xs text-mute' }, p.rowLabel || 'ردیف:'), ...rows.map((r, i) => el('button', {
          type: 'button', onclick: () => select(i),
          class: UI.cx('rounded-full border px-3 py-0.5 text-sm transition', i === sel ? 'border-brand bg-brand font-semibold text-onbrand' : rowDone(p, r) ? 'border-brand text-brand-strong' : 'border-line bg-surface text-mute hover:border-brand'),
        }, el('bdi', { dir: 'ltr' }, p.pill ? p.pill(r, i) : fa(i + 1)))));

        function update() {
          if (!sim || !tb) return;
          paint();
          const done = doneCount(p, rows), dots = [done, rows.length];
          const exp_ = sim.expected(sel), r = rows[sel];
          const cols = inputs(p);
          const ready = cols.filter((c) => exp_[c.key] != null);
          const wrong = ready.find((c) => Number.isFinite(parse(r[c.key])) && Math.abs(parse(r[c.key]) - exp_[c.key]) > (c.tol ?? 0.01) + 1e-9);
          tb.mark(sel);
          const early = cols.find((c) => exp_[c.key] == null && Number.isFinite(parse(r[c.key])));
          if (early) { guide.set({ kind: 'warn', title: 'اول اندازه‌گیری کن', html: `برای ${early.h} در ردیف <b>${fa(sel + 1)}</b> هنوز اندازه‌گیری نکرده‌ای. ${sim.hint(sel)}`, dots, phase: 0 }); return; }
          if (wrong) { guide.set({ kind: 'warn', title: 'یک بار دیگر نگاه کن', html: `عدد ستون ${wrong.h} در ردیف <b>${fa(sel + 1)}</b> با دستگاه نمی‌خواند. قرائت و واحد را دوباره بررسی کن.`, dots, phase: 2 }); return; }
          if (rowDone(p, r)) {
            if (done === rows.length) { tb.mark(-1); guide.set({ kind: 'ok', title: 'آفرین!', html: p.doneHint || 'همه‌ی اندازه‌گیری‌های این بخش تمام شد. تحلیل را پایین صفحه ببین.', dots, cta: nextStep }); return; }
            guide.set({ html: `ردیف ${fa(sel + 1)} کامل شد. با دکمه‌های بالای شبیه‌ساز به ردیف بعدی برو.`, dots, phase: 2 }); return;
          }
          const missing = cols.filter((c) => !Number.isFinite(parse(r[c.key])));
          const writable = missing.filter((c) => exp_[c.key] != null);
          if (writable.length === missing.length) { guide.set({ html: `حالا ${writable.map((c) => c.h).join(' و ')} را بخوان و در ردیف <b>${fa(sel + 1)}</b> بنویس.`, dots, phase: 2 }); return; }
          guide.set({ html: sim.hint(sel), dots, phase: shownExpected ? 1 : 0 });
        }
        const changed = () => { shownExpected = true; save(); update(); };
        function select(i) { sel = i; shownExpected = false; sim.show(i); update(); }

        // found: اندازه‌گیری‌های انجام‌شده؛ ذخیره می‌شود تا با تازه کردن صفحه از بین نرود
        const found = s[p.id].found || (s[p.id].found = {});
        sim = p.sim({ state: s, rows, save, changed, found });
        tb = L.table({
          rows, cols: p.cols,
          onChange(api, user) {
            if (user) save();
            update();
            if (!p.analyze) return;
            const out = doneCount(p, rows) >= (p.min ?? 2) ? p.analyze({ api, state: s, rows, complete: doneCount(p, rows) === rows.length }) : null;
            if (!out) { ana.replaceChildren(); delete s.res[p.id]; return; }
            s.res[p.id] = out.res;
            stats.replaceChildren(...out.stats);
            if (out.chart) L.chart(chart, out.chart);
            if (!ana.firstChild) {
              ana.append(out.chart
                ? UI.AnalysisCard({ title: p.anaTitle, caption: p.anaCaption, chart, stats })
                : UI.Panel({ title: p.anaTitle || 'نتیجه', icon: 'chart', cls: 'mt-5 animate-reveal', children: stats }));
            }
          },
        });
        // کلیک روی ردیف جدول هم همان آزمایش را روی میز می‌گذارد
        tb.el.addEventListener('focusin', (e) => {
          const tr = e.target.closest('tbody tr'); if (!tr) return;
          const i = [...tr.parentNode.children].indexOf(tr); if (i !== sel) select(i);
        });
        const bench = el('div', {}, UI.Bench({ controls: [pills], children: sim.el }));
        sim.show(sel); update();
        if (p.top) { const info = p.top(s); info.dataset.info = ''; host.append(info); }
        host.append(guide.el, UI.Workspace(bench, UI.Notebook(tb, p.formula)), ana);
      },
    };
  }

  K.define = (d) => {
    const parts = d.parts;
    const exp = {
      id: d.id, title: d.title, minutes: d.minutes, goal: d.goal, tools: d.tools, theory: d.theory,
      progress: (s) => {
        const o = {};
        parts.forEach((p) => { o[p.id] = [doneCount(p, s[p.id].rows), p.rows.length]; });
          return o;
      },
      init(s) {
        if (s.seed && parts.every((p) => s[p.id])) return;
        s.seed = Math.floor(Math.random() * 1e9);
        const r = L.rng(s.seed);
        if (d.setup) d.setup(s, r);
        parts.forEach((p) => {
          s[p.id] = { rows: p.rows.map((row) => { const o = Object.assign({}, row); inputs(p).forEach((c) => { o[c.key] = ''; }); return o; }) };
        });
        s.res = {};
      },
      steps: [],
    };
    parts.forEach((p, i) => {
      const n = parts[i + 1];
      exp.steps.push(part(exp, p, { label: n ? n.title : 'خروجی داده‌ها', href: `#/${d.id}/${n ? n.id : 'report'}` }));
    });
    exp.steps.push(K.exportStep(d.id, d.questions || []));
    (window.EXPERIMENTS = window.EXPERIMENTS || {})[d.id] = exp;
  };

  window.K = K;
})();
