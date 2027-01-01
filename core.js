/* هسته مشترک آزمایشگاه: ابزارهای عددی، جدول، نمودار، ذخیره‌سازی */
(function () {
  const FA = '۰۱۲۳۴۵۶۷۸۹';
  const L = {};
  const cx = (...a) => a.filter(Boolean).join(' ');

  L.toFa = (s) => String(s).replace(/\d/g, (d) => FA[d]);
  L.parse = (s) => {
    if (s == null) return NaN;
    s = String(s)
      .replace(/[۰-۹]/g, (d) => FA.indexOf(d))
      .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632)
      .replace(/[٫/,]/g, '.')
      .replace(/−/g, '-')
      .trim();
    return s === '' ? NaN : Number(s);
  };
  L.fmt = (v, d = 3) => (Number.isFinite(v) ? L.toFa(v.toFixed(d)).replace('.', '٫') : '—');

  const ok = (a) => a.filter((v) => Number.isFinite(v));
  L.mean = (a) => { a = ok(a); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN; };
  // میانگین قدر مطلق انحراف از میانگین (روش میانگین برای خطا)
  L.mad = (a) => { const m = L.mean(a); return L.mean(ok(a).map((v) => Math.abs(v - m))); };
  const pairs = (xs, ys) => { const p = []; xs.forEach((x, i) => { if (Number.isFinite(x) && Number.isFinite(ys[i])) p.push([x, ys[i]]); }); return p; };
  // رگرسیون خطی y = a x + b
  L.linreg = (xs, ys) => {
    const p = pairs(xs, ys); if (p.length < 2) return null;
    const mx = L.mean(p.map((q) => q[0])), my = L.mean(p.map((q) => q[1]));
    let n = 0, d = 0; p.forEach(([x, y]) => { n += (x - mx) * (y - my); d += (x - mx) ** 2; });
    if (d === 0) return null;
    const a = n / d; return { a, b: my - a * mx, n: p.length };
  };
  // رگرسیون گذرنده از مبدأ y = a x
  L.origin = (xs, ys) => {
    const p = pairs(xs, ys); if (p.length < 1) return null;
    let n = 0, d = 0; p.forEach(([x, y]) => { n += x * y; d += x * x; });
    return d === 0 ? null : { a: n / d, b: 0, n: p.length };
  };

  // مولد تصادفی با seed
  L.rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  L.gauss = (r) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());

  // ذخیره‌سازی
  L.store = {
    get(k, def) { try { const v = localStorage.getItem('lab:' + k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
    set(k, v) { try { localStorage.setItem('lab:' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    del(k) { try { localStorage.removeItem('lab:' + k); } catch (e) { /* ignore */ } },
  };

  // ساخت المان
  L.el = function (tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    const add = (c) => {
      if (Array.isArray(c)) c.forEach(add);
      else if (c instanceof Node) e.appendChild(c);
      else if (c != null && c !== false) e.appendChild(document.createTextNode(c));
    };
    kids.forEach(add);
    return e;
  };

  /* جدول داده: ستون‌ها از نوع fixed | input | calc
     cols: [{h, key, kind, d, ph, calc({row,i,col})}]   rows: آرایه‌ی اشیاء ذخیره‌شونده
     Enter / ↓ به خانه‌ی بعدی و ↑ به قبلی می‌رود. */
  L.table = function ({ cols, rows, onChange }) {
    const el = L.el;
    const cells = [], trs = [], inps = [];
    const tbody = el('tbody');
    const TD = 'border-b border-line px-2 py-1.5 text-center group-last:border-0';
    rows.forEach((r, i) => {
      const tr = el('tr', { class: 'group transition-colors' });
      tr.appendChild(el('td', { class: cx(TD, 'w-8 text-xs text-mute') }, L.toFa(i + 1)));
      cols.forEach((c) => {
        const td = el('td', { class: TD });
        if (c.kind === 'fixed') { td.className = cx(TD, 'font-medium tabular-nums'); td.textContent = L.toFa(r[c.key]); }
        else if (c.kind === 'input') {
          const inp = el('input', {
            class: 'h-10 w-24 rounded-lg border border-line bg-sunk px-2 text-center text-base tabular-nums outline-none transition placeholder:text-mute/40 hover:border-mute/40 focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/30 group-data-[on=true]:border-brand group-data-[on=true]:bg-surface sm:w-28',
            type: 'text', inputmode: 'decimal', dir: 'ltr', autocomplete: 'off', placeholder: c.ph || '—', value: r[c.key] ?? '', 'aria-label': `${c.h.replace(/<[^>]+>|\$|\\[a-z]+|[{}]/g, '')} — ردیف ${L.toFa(i + 1)}`,
          });
          inp.addEventListener('input', () => { r[c.key] = inp.value; api.refresh(true); });
          inp.addEventListener('keydown', (e) => {
            const d = e.key === 'Enter' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            const t = inps[i + d] && inps[i + d][c.key]; if (t) { t.focus(); t.select(); }
          });
          td.appendChild(inp); (inps[i] = inps[i] || {})[c.key] = inp;
        } else { td.className = cx(TD, 'tabular-nums text-brand-strong'); cells.push({ td, c, i }); }
        tr.appendChild(td);
      });
      tbody.appendChild(tr); trs.push(tr);
    });
    const th = 'whitespace-nowrap border-b border-line px-2 py-2.5 text-xs font-semibold text-mute';
    const thead = el('thead', {}, el('tr', {}, el('th', { class: th }, '#'), cols.map((c) => el('th', { class: th, html: c.h }))));
    // relative: متنِ پنهانِ KaTeX (absolute) داخل همین کادر بماند و صفحه را پهن نکند
    const root = el('div', { class: 'relative overflow-x-auto print:overflow-visible', 'data-table': '' }, el('table', { class: 'w-full border-collapse text-sm' }, thead, tbody));
    let P = [];
    const api = {
      el: root,
      values: (k) => P.map((o) => o[k]),
      mark: (i) => trs.forEach((t, j) => { t.dataset.on = j === i; t.classList.toggle('bg-brand-soft', j === i); }),
      focus: (i, k) => { const t = inps[i] && inps[i][k]; if (t) { t.focus({ preventScroll: false }); t.select(); } },
      refresh(user) {
        P = rows.map((r) => { const o = {}; for (const k in r) if (typeof r[k] === 'number') o[k] = r[k]; cols.forEach((c) => { if (c.kind === 'input') o[c.key] = L.parse(r[c.key]); else if (c.kind === 'fixed') o[c.key] = Number(r[c.key]); }); return o; });
        cols.forEach((c) => {
          if (c.kind !== 'calc') return;
          P.forEach((o, i) => { o[c.key] = c.calc({ row: o, i, col: (k) => P.map((q) => q[k]) }); });
        });
        cells.forEach(({ td, c, i }) => { td.textContent = L.fmt(P[i][c.key], c.d ?? 3); });
        onChange && onChange(api, !!user);
      },
    };
    api.refresh(false);
    return api;
  };

  /* نمودار روی کاغذ میلی‌متری با خط برازش (رنگ‌ها از توکن‌های تم می‌آیند) */
  L.chart = function (host, { xs, ys, xl, yl, fit, include = [] }) {
    host.innerHTML = '';
    const p = pairs(xs, ys);
    if (p.length < 2) { host.appendChild(L.el('p', { class: 'py-8 text-center text-sm text-mute' }, 'پس از ثبت دست‌کم دو نقطه در جدول، نمودار اینجا رسم می‌شود.')); return; }
    const W = 640, H = 380, m = { l: 62, r: 20, t: 24, b: 52 };
    const xmax0 = Math.max(...p.map((q) => q[0])), ymax0 = Math.max(...p.map((q) => q[1]));
    const xmin0 = Math.min(0, ...p.map((q) => q[0])), ymin0 = Math.min(0, ...p.map((q) => q[1]), ...include);
    const nice = (lo, hi) => {
      const raw = (hi - lo) / 7, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
      const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
      return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step };
    };
    const X = nice(xmin0, xmax0 * 1.05), Y = nice(ymin0, ymax0 * 1.05);
    const sx = (v) => m.l + ((v - X.lo) / (X.hi - X.lo)) * (W - m.l - m.r);
    const sy = (v) => H - m.b - ((v - Y.lo) / (Y.hi - Y.lo)) * (H - m.t - m.b);
    const dp = (s) => Math.max(0, -Math.floor(Math.log10(s)));
    let g = '';
    // خطوط ریز (میلی‌متری)
    for (let v = X.lo; v < X.hi - 1e-9; v += X.step / 5) g += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${m.t}" y2="${H - m.b}" class="stroke-line/40" stroke-width=".6"/>`;
    for (let v = Y.lo; v < Y.hi - 1e-9; v += Y.step / 5) g += `<line y1="${sy(v)}" y2="${sy(v)}" x1="${m.l}" x2="${W - m.r}" class="stroke-line/40" stroke-width=".6"/>`;
    for (let v = X.lo; v <= X.hi + 1e-9; v += X.step) g += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${m.t}" y2="${H - m.b}" class="stroke-line" stroke-width="1"/><text x="${sx(v)}" y="${H - m.b + 20}" class="fill-mute text-[13px]" text-anchor="middle">${L.toFa(+v.toFixed(dp(X.step) + 1))}</text>`;
    for (let v = Y.lo; v <= Y.hi + 1e-9; v += Y.step) g += `<line y1="${sy(v)}" y2="${sy(v)}" x1="${m.l}" x2="${W - m.r}" class="stroke-line" stroke-width="1"/><text y="${sy(v) + 5}" x="${m.l - 8}" class="fill-mute text-[13px]" text-anchor="end">${L.toFa(+v.toFixed(dp(Y.step) + 1))}</text>`;
    let line = '', eq = '';
    if (fit) {
      line = `<line x1="${sx(X.lo)}" y1="${sy(fit.a * X.lo + fit.b)}" x2="${sx(X.hi)}" y2="${sy(fit.a * X.hi + fit.b)}" class="stroke-brand" stroke-width="2.4" stroke-linecap="round"/>`;
      eq = `<text x="${m.l + 12}" y="${m.t + 20}" class="fill-brand-strong text-[14px] font-semibold">شیب خط = ${L.toFa(Math.abs(fit.a) >= 1000 ? Math.round(fit.a) : fit.a.toPrecision(3)).replace('.', '٫')}</text>`;
    }
    const dots = p.map(([x, y]) => `<circle cx="${sx(x)}" cy="${sy(y)}" r="5.5" class="fill-bad stroke-surface" stroke-width="2"><title>${xl} = ${L.fmt(x, 3)} ، ${yl} = ${L.fmt(y, 2)}</title></circle>`).join('');
    host.innerHTML = `<svg data-chart viewBox="0 0 ${W} ${H}" class="block h-auto w-full rounded-xl border border-line bg-surface [direction:ltr]" role="img" aria-label="نمودار ${yl} بر حسب ${xl}">
      <rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}" class="fill-none stroke-mute/40"/>${g}
      <line x1="${sx(0)}" x2="${sx(0)}" y1="${m.t}" y2="${H - m.b}" class="stroke-mute" stroke-width="1.4"/><line y1="${sy(0)}" y2="${sy(0)}" x1="${m.l}" x2="${W - m.r}" class="stroke-mute" stroke-width="1.4"/>
      ${line}${dots}${eq}
      <text x="${(m.l + W - m.r) / 2}" y="${H - 10}" class="fill-ink text-[15px] italic" text-anchor="middle">${xl}</text>
      <text transform="translate(16 ${(m.t + H - m.b) / 2}) rotate(-90)" class="fill-ink text-[15px] italic" text-anchor="middle">${yl}</text></svg>`;
  };

  window.L = L;
})();
