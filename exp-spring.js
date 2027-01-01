/* آزمایش فنر: ثابت فنر از نوسان، محاسبه‌ی g با قانون هوک، فنرهای سری و موازی */
(function () {
  const { el, fmt, mean, origin } = L;
  const fa = L.toFa;
  const G = 9.78;
  const NAME = { long: 'فنر بلند', short: 'فنر کوتاه', series: 'دو فنر سری', parallel: 'دو فنر موازی' };
  const kOf = (s, kind) => (kind === 'series' ? (s.kl * s.ks) / (s.kl + s.ks) : kind === 'parallel' ? s.kl + s.ks : kind === 'long' ? s.kl : s.ks);
  const meOf = (s, kind) => (kind === 'long' ? s.ml / 3 : kind === 'short' ? s.ms / 3 : (s.ml + s.ms) / 3); // گرم
  const period = (s, kind, m) => 2 * Math.PI * Math.sqrt((m + meOf(s, kind)) / 1000 / kOf(s, kind));

  const coil = (x, y1, y2, turns, w) => {
    let d = `M${x} ${y1}`;
    const h = (y2 - y1) / turns;
    for (let n = 0; n < turns; n++) d += ` L${x + w} ${y1 + h * (n + 0.25)} L${x - w} ${y1 + h * (n + 0.75)}`;
    return K.s('path', { d: d + ` L${x} ${y2}`, fill: 'none', class: 'stroke-ink', 'stroke-width': 1.8, 'stroke-linejoin': 'round' });
  };
  function hang(g, kind, m, y) {
    g.replaceChildren(K.rect(70, 8, 200, 10, 'fill-mute'));
    if (kind === 'parallel') g.append(coil(140, 18, y, 16, 14), coil(200, 18, y, 9, 18), K.rect(135, y, 70, 4, 'fill-mute'));
    else if (kind === 'series') g.append(coil(170, 18, 18 + (y - 18) * 0.62, 14, 14), coil(170, 18 + (y - 18) * 0.62, y, 8, 18));
    else g.append(coil(170, 18, y, kind === 'long' ? 18 : 9, kind === 'long' ? 14 : 20));
    if (m == null) { g.append(K.line(170, y, 170, y + 14, 'stroke-ink', 1.5)); return; }
    g.append(K.line(170, y, 170, y + 14, 'stroke-ink', 1.5), K.rect(146, y + 14, 48, 34, 'fill-brand-soft stroke-brand', { rx: 4 }), K.t(170, y + 36, fa(m), { class: 'fill-ink', 'font-size': 13 }));
  }

  /* زمان ۳۰ نوسان */
  const oscSim = ({ state: s, rows, changed, save, found }) => {
    let i = 0, run = 0;
    const svg = K.svg(340, 370, 'فنر و وزنه‌ی آویزان'), g = K.s('g'); svg.append(g);
    const lcd = UI.Lcd('کرونومتر (s)'), count = K.note(), head = el('p', { class: 'mb-2 text-sm font-semibold' });
    // جای تعادل متناسب با کشیدگی واقعی فنر (۴۰۰ پیکسل بر متر)
    const restY = () => {
      const r = rows[i], natural = { long: 80, short: 60, series: 120, parallel: 70 }[r.kind];
      return natural + (r.m / 1000) * G / kOf(s, r.kind) * 400;
    };
    const start = () => {
      const me = ++run, r = rows[i];
      s.n = (s.n || 0) + 1; save();
      const rnd = L.rng(s.seed + s.n * 31);
      const T = period(s, r.kind, r.m), t30 = Math.round((30 * T + L.gauss(rnd) * 0.12) * 100) / 100;
      const speed = 6, dur = (30 * T * 1000) / speed, t0 = performance.now();
      (function frame(now) {
        if (me !== run || !svg.isConnected) return;
        const f = Math.min(1, (now - t0) / dur), cyc = f * 30;
        hang(g, r.kind, r.m, restY() + 18 * Math.sin(2 * Math.PI * cyc));
        lcd.set((f * t30).toFixed(2));
        count.textContent = `نوسان ${fa(Math.floor(cyc))} از ۳۰ (نمایش تندشده)`;
        if (f < 1) { requestAnimationFrame(frame); return; }
        found[i] = t30; changed();
      })(t0);
    };
    return {
      el: el('div', {}, head, svg, el('div', { class: 'flex flex-wrap items-center justify-center gap-3' }, K.btn('به نوسان درآور (۳۰ نوسان)', start, 'primary'), lcd.el), count),
      show(k) {
        i = k; run++;
        const r = rows[k];
        head.textContent = `${NAME[r.kind]} — وزنه ${fa(r.m)} g` + (r.kind === 'long' ? ` ، جرم فنر ${fa(s.ml)} g` : r.kind === 'short' ? ` ، جرم فنر ${fa(s.ms)} g` : ` ، جرم دو فنر ${fa(s.ml + s.ms)} g`);
        hang(g, r.kind, r.m, restY()); lcd.set(found[k] ? found[k].toFixed(2) : '0.00'); count.textContent = 'دامنه‌ی نوسان ۱ تا ۲ سانتی‌متر';
      },
      expected: (k) => ({ t30: found[k] ?? null }),
      hint: (k) => `فنر را با دامنه‌ی کم به نوسان درآور تا کرونومتر زمان <b>۳۰ نوسان کامل</b> را برای وزنه‌ی ${fa(rows[k].m)} g بگیرد.`,
    };
  };

  /* افزایش طول */
  const hookeSim = ({ state: s, rows, changed, found }) => {
    let i = 0, busy = false;
    const run = K.runner();
    const svg = K.svg(420, 530, 'فنر بلند کنار خط‌کش شاخص‌دار'), g = K.s('g'), ruler = K.s('g'), pointer = K.s('g');
    const Y0 = 150, SC = 10; // پیکسل بر سانتی‌متر
    ruler.append(K.rect(270, 130, 56, 390, 'fill-sunk stroke-mute'));
    for (let mm = 0; mm <= 350; mm++) {
      const y = Y0 + (mm / 10) * SC, big = mm % 10 === 0, mid = mm % 5 === 0;
      if (mid || mm % 2 === 0) ruler.append(K.line(270, y, 270 + (big ? 18 : mid ? 12 : 7), y, 'stroke-ink', big ? 1.2 : 0.5));
      if (mm % 50 === 0) ruler.append(K.t(308, y + 4, fa(mm / 10), { 'font-size': 12, class: 'fill-ink' }));
    }
    ruler.append(K.t(345, 154, 'cm', { 'font-size': 12 }));
    svg.append(g, ruler, pointer);
    const ext = (k) => (rows[k].m / 1000) * G / s.kl * 100; // cm
    const read = (k) => Math.round(ext(k) * 5) / 5 / 100;  // متر، دقت ۲ میلی‌متر
    const draw = (cm, m) => {
      hang(g, 'long', m, Y0 + cm * SC - 14); // انتهای قلاب فنر روی شاخص است
      pointer.replaceChildren(K.line(194, Y0 + cm * SC, 270, Y0 + cm * SC, 'stroke-bad', 1.5), K.s('path', { d: `M270 ${Y0 + cm * SC} l-12 -5 v10z`, class: 'fill-bad' }));
    };
    const put = () => {
      if (busy) return; busy = true;
      const x = read(i) * 100;
      run.anim(900, svg, (f) => draw(x * f, rows[i].m), () => { busy = false; found[i] = read(i); changed(); });
    };
    return {
      el: el('div', {}, el('div', { class: 'mx-auto max-w-sm' }, svg), el('div', { class: 'flex justify-center' }, K.btn('وزنه را آویزان کن', put, 'primary')),
        UI.Hint('صفر خط‌کش روی شاخص فنرِ بی‌وزنه تنظیم شده است. خط‌های ریز ۲ میلی‌متر فاصله دارند. x را بر حسب متر بنویس (مثلاً ۲۱٫۴ cm می‌شود ۰٫۲۱۴).')),
      show(k) { run.cancel(); i = k; busy = false; draw(found[k] != null ? found[k] * 100 : 0, found[k] != null ? rows[k].m : null); },
      expected: (k) => ({ x: found[k] ?? null }),
      hint: (k) => `وزنه‌ی ${fa(rows[k].m)} g را به فنر بلند آویزان کن و جای شاخص را روی خط‌کش بخوان.`,
    };
  };

  const oscCols = (s) => [
    { h: '$m\\,(\\text{g})$', key: 'm', kind: 'fixed' },
    { h: '$M=m+m_e\\,(\\text{g})$', key: 'M', kind: 'calc', d: 1, calc: ({ row }) => row.m + row.me },
    { h: '$30T\\,(\\text{s})$', key: 't30', kind: 'input' },
    { h: '$T\\,(\\text{s})$', key: 'T', kind: 'calc', calc: ({ row }) => row.t30 / 30 },
    { h: '$T^2$', key: 'T2', kind: 'calc', calc: ({ row }) => row.T * row.T },
    { h: '$k\\,(\\text{N/m})$', key: 'k', kind: 'calc', d: 2, calc: ({ row }) => (4 * Math.PI ** 2 * (row.M / 1000)) / row.T2 },
  ];
  /* جرم مؤثر به‌صورت ستون ثابت در ردیف‌ها ذخیره می‌شود */
  const oscPart = (id, kind, masses, title) => ({
    id, title, rowLabel: 'وزنه:', pill: (r) => fa(r.m),
    blurb: `زمان ۳۰ نوسان ${NAME[kind]} را برای پنج وزنه می‌گیری و از شیب نمودار $T^2$ بر حسب $M$ ثابت فنر را می‌یابی.`,
    rows: masses.map((m) => ({ m, kind })),
    sim: (ctx) => { ctx.rows.forEach((r) => { r.me = meOf(ctx.state, kind); }); return oscSim(ctx); },
    cols: [...oscCols(), K.devCol('k', '$|k-\\bar k|$', 2)],
    formula: '$M=m+m_e$ ، $m_e=\\tfrac13$ جرم فنر ، $T^2=\\dfrac{4\\pi^2}{k}M$',
    anaTitle: 'تحلیل: نمودار $T^2$ بر حسب $M$', anaCaption: 'شیب خط برابر $4\\pi^2/k$ است ($M$ بر حسب کیلوگرم).',
    analyze({ api, complete }) {
      const M = api.values('M').map((v) => v / 1000), T2 = api.values('T2'), fit = origin(M, T2);
      const k = (4 * Math.PI ** 2) / fit.a, dk = mean(api.values('dev_k')), pct = (dk / mean(api.values('k'))) * 100;
      return {
        res: { k, pct },
        chart: { xs: M, ys: T2, xl: 'M (kg)', yl: 'T² (s²)', fit },
        stats: [K.stat('ثابت فنر $k\\;(\\text{N/m})$', fmt(k, 2), true), K.stat('$\\Delta k=\\overline{|k-\\bar k|}$', fmt(dk, 2)), K.stat('درصد خطای نسبی', K.pct(pct)), K.verdict(pct, complete)],
      };
    },
  });

  K.define({
    id: 'spring', title: 'فنر', minutes: 40,
    goal: 'اندازه‌گیری ثابت فنرها با نوسان، محاسبه‌ی g با قانون هوک و بررسی روابط فنرهای سری و موازی.',
    tools: ['فنر بلند و کوتاه', 'خط‌کش شاخص‌دار', 'کرونومتر', 'میله با پایه', 'وزنه‌های مختلف'],
    theory: [
      { t: 'قانون هوک', h: '$$\\vec F=-k\\vec x$$ نسبت قدرمطلق نیرو به جابه‌جایی، ثابت فنر $k$ است. فنر سخت: $F=-kx-ax^3$ ، فنر نرم: $F=-kx+ax^3$.' },
      { t: 'جرم مؤثر فنر', h: 'در نوسان می‌توان جرم فنر را نادیده گرفت و به‌جایش وزنه‌ای برابر $\\tfrac13$ جرم فنر ($m_e$) به آن متصل فرض کرد.' },
      { t: 'دوره‌ی تناوب', h: '$$T=2\\pi\\sqrt{\\frac{M}{k}}=2\\pi\\sqrt{\\frac{m+m_e}{k}}$$' },
      { t: 'فنرهای سری و موازی', h: 'سری: $$\\frac1k=\\frac1{k_1}+\\frac1{k_2}+\\dots$$ موازی: $$k=k_1+k_2+\\dots$$' },
    ],
    setup(s, r) {
      s.kl = 11.5 + r() * 1.5; s.ks = 27 + r() * 3;
      s.ml = 54 + Math.round(r() * 12); s.ms = 84 + Math.round(r() * 12);
    },
    parts: [
      oscPart('a', 'long', [150, 200, 250, 300, 350], 'نوسان فنر بلند'),
      oscPart('a2', 'short', [300, 350, 400, 450, 500], 'نوسان فنر کوتاه'),
      {
        id: 'b', title: 'محاسبه‌ی g', rowLabel: 'وزنه:', pill: (r) => fa(r.m),
        blurb: 'افزایش طول فنر بلند را برای پنج وزنه می‌خوانی و از قانون هوک $g$ را به دست می‌آوری (ثابت فنر از بخش اول).',
        rows: [150, 200, 250, 300, 350].map((m) => ({ m })), sim: hookeSim,
        cols: [{ h: '$m\\,(\\text{g})$', key: 'm', kind: 'fixed' }, { h: '$x\\,(\\text{m})$', key: 'x', kind: 'input', tol: 0.0021 }],
        formula: '$x=\\left(\\dfrac{g}{k}\\right)m$ ($m$ بر حسب kg)',
        anaTitle: 'تحلیل: نمودار $x$ بر حسب $m$', anaCaption: 'شیب خط برابر $g/k$ است.',
        analyze({ api, state: s, complete }) {
          const m = api.values('m').map((v) => v / 1000), x = api.values('x'), fit = origin(m, x), k = s.res.a && s.res.a.k;
          const g = k ? fit.a * k : NaN, pct = K.errPct(g, G);
          return {
            res: { g, pct, slope: fit.a },
            chart: { xs: m, ys: x, xl: 'm (kg)', yl: 'x (m)', fit },
            stats: [K.stat('شیب خط $g/k\\;(\\text{m/kg})$', fmt(fit.a, 3)), K.stat('$g\\;(\\text{m/s}^2)$', fmt(g, 2), true), K.stat('$\\Delta g=|g-9.78|$', fmt(Math.abs(g - G), 2)), K.stat('درصد خطای نسبی', K.pct(pct)),
              k ? K.verdict(pct, complete) : el('div', {}, UI.Badge({ ok: false, text: 'اول ثابت فنر بلند را در بخش اول به دست بیاور' }))],
          };
        },
      },
      {
        id: 'c', title: 'سری و موازی', rowLabel: 'حالت:', pill: (r) => (r.kind === 'series' ? 'سری' : 'موازی'), min: 1,
        blurb: 'وزنه‌ی ۳۵۰ گرمی را به دو فنرِ سری و سپس موازی می‌بندی و رابطه‌ی ثابت‌ها را بررسی می‌کنی.',
        rows: [{ m: 350, kind: 'series' }, { m: 350, kind: 'parallel' }],
        sim: (ctx) => { ctx.rows.forEach((r) => { r.me = meOf(ctx.state, r.kind); }); return oscSim(ctx); },
        cols: oscCols().filter((c) => c.key !== 'T2').map((c) => (c.key === 'k' ? { ...c, calc: ({ row }) => (4 * Math.PI ** 2 * (row.M / 1000)) / row.T ** 2 } : c)),
        formula: 'ردیف ۱: سری ، ردیف ۲: موازی. $k=\\dfrac{4\\pi^2M}{T^2}$',
        anaTitle: 'تحقیق روابط فنرهای سری و موازی',
        analyze({ api, state: s }) {
          const [ks, kp] = api.values('k'), k1 = s.res.a && s.res.a.k, k2 = s.res.a2 && s.res.a2.k;
          const th = k1 && k2 ? [(k1 * k2) / (k1 + k2), k1 + k2] : [NaN, NaN];
          const line = (label, got, want) => (Number.isFinite(got) ? el('div', {}, K.stat(label, `${fmt(got, 2)} / ${fmt(want, 2)}`), Number.isFinite(want) ? UI.Badge({ ok: K.errPct(got, want) <= 10, text: `اختلاف ${K.pct(K.errPct(got, want))}` }) : UI.Badge({ ok: false, text: 'برای مقایسه، دو بخش اول را کامل کن' })) : null);
          return { res: { ks, kp, ts: th[0], tp: th[1] }, stats: [line('سری: $k$ تجربی / $\\dfrac{k_1k_2}{k_1+k_2}$', ks, th[0]), line('موازی: $k$ تجربی / $k_1+k_2$', kp, th[1])].filter(Boolean) };
        },
      },
    ],
    questions: [
      'ضریب ثابت فنر به چه عواملی بستگی دارد؟',
      'جرم مؤثر فنر برابر با چیست؟',
      'با توجه به $U=\\tfrac12kx^2$، معادل فنر در الکتریسیته و مغناطیس چیست؟',
    ],
  });
})();
