/* آزمایش قانون بویل - ماریوت: مانومتر جیوه‌ای، فشار جو، تعداد مول و جرم هوای محبوس */
(function () {
  const { el, fmt, linreg } = L;
  const fa = L.toFa;
  const RHO = 13600, G = 9.78, RAD = 0.007, R = 8.31, NA = 6.02e23, MOL = 27.97;
  const HS = [0, 4, 8, 12, 16, 20, -4, -8, -12, -16, -20];
  const HCOEF = RHO * G * Math.PI * RAD * RAD; // ضریب تبدیل شیب (m²) به K (J)
  const lenOf = (s, h) => (30 * s.h0) / (h + s.h0); // cm
  const mm = (v) => Math.round(v * 10) / 10;

  const manoSim = ({ state: s, rows, changed, found }) => {
    let i = 0, h = 0;
    const svg = K.svg(420, 520, 'مانومتر جیوه‌ای با لوله‌ی هوای محبوس'), g = K.s('g'); svg.append(g);
    const SC = 6, TOP = 40; // پیکسل بر سانتی‌متر
    const draw = () => {
      const L1 = lenOf(s, h), left = TOP + L1 * SC, right = left - h * SC, bottom = 456;
      g.replaceChildren(
        K.rect(128, TOP, 24, bottom - TOP, 'fill-surface stroke-mute'), K.rect(268, TOP - 20, 24, bottom - TOP + 20, 'fill-surface stroke-mute'),
        K.rect(128, left, 24, bottom - left, 'fill-mute/60'), K.rect(268, right, 24, bottom - right, 'fill-mute/60'),
        K.s('path', { d: `M140 ${bottom} a70 40 0 0 0 140 0`, fill: 'none', class: 'stroke-mute/60', 'stroke-width': 24 }),
        K.rect(128, TOP - 6, 24, 6, 'fill-mute'), K.t(140, TOP - 14, 'هوای محبوس', { 'font-size': 12 }), K.t(280, TOP - 26, 'باز', { 'font-size': 12 }),
        K.line(152, left, 268, left, 'stroke-bad', 1, { 'stroke-dasharray': '4 3' }), K.line(152, right, 268, right, 'stroke-brand', 1, { 'stroke-dasharray': '4 3' }),
        K.rect(296, right - 4, 22, 8, 'fill-brand'));
      // خط‌کش سمت چپ: طول L از سرِ بسته
      for (let c = 0; c <= 46; c++) {
        const y = TOP + c * SC, big = c % 5 === 0;
        g.append(K.line(big ? 100 : 108, y, 118, y, 'stroke-ink', big ? 1.2 : 0.5));
        if (big) g.append(K.t(88, y + 4, fa(c), { 'font-size': 11 }));
      }
      // خط‌کش وسط: h نسبت به سطح چپ
      for (let c = -22; c <= 22; c++) {
        const y = left - c * SC;
        if (y < TOP - 16 || y > bottom) continue;
        g.append(K.line(205, y, c % 4 === 0 ? 220 : 214, y, 'stroke-ink', c % 4 === 0 ? 1.2 : 0.5));
        if (c % 4 === 0) g.append(K.t(236, y + 4, fa(c), { 'font-size': 11 }));
      }
      g.append(K.t(212, 512, `L = ${fmt(mm(L1), 1)} cm        h = ${fmt(h, 0)} cm`, { 'font-size': 16, class: 'fill-ink' }));
    };
    const target = () => rows[i].target;
    const move = (d) => {
      h = Math.max(-22, Math.min(22, h + d)); draw();
      if (h === target() && found[i] == null) { found[i] = true; changed(); } else changed();
    };
    return {
      el: el('div', {}, el('div', { class: 'mx-auto max-w-sm' }, svg),
        el('div', { class: 'flex flex-wrap justify-center gap-2' }, K.btn('دستگیره ↑ ۴', () => move(4)), K.btn('↑ ۱', () => move(1)), K.btn('↓ ۱', () => move(-1), 'ghost'), K.btn('دستگیره ↓ ۴', () => move(-4), 'ghost')),
        UI.Hint('h = سطح جیوه‌ی باز منهای سطح جیوه‌ی سمت هوای محبوس (منفی هم می‌شود). L طول ستون هوا از سر بسته است.')),
      // دستگیره جای قبلی‌اش می‌ماند؛ فقط ردیف‌های خوانده‌شده وضعیت خودشان را نشان می‌دهند
      show(k) { i = k; if (found[k]) h = rows[k].target; else if (h === rows[k].target) found[k] = true; draw(); },
      expected: (k) => ({ h: found[k] ? rows[k].target : null, L: found[k] ? mm(lenOf(s, rows[k].target)) : null }),
      hint: (k) => `دستگیره را بالا یا پایین ببر تا اختلاف سطح جیوه <b>h = ${fa(rows[k].target)} cm</b> شود.`,
    };
  };

  /* جوسنج و دماسنج */
  const baroSim = ({ state: s, changed, found }) => {
    const svg = K.svg(420, 340, 'جوسنج جیوه‌ای و دماسنج دیجیتال');
    const y = (cm) => 300 - (cm - 55) * 16, top = y(s.h0);
    svg.append(K.rect(90, 20, 90, 300, 'fill-sunk stroke-mute', { rx: 6 }), K.rect(122, 30, 14, 280, 'fill-surface stroke-mute'), K.rect(122, top, 14, 310 - top, 'fill-mute'), K.t(135, 336, 'جوسنج (cm-Hg)', { 'font-size': 12 }));
    for (let v = 550; v <= 720; v += 2) {
      const yy = y(v / 10), big = v % 10 === 0;
      svg.append(K.line(138, yy, big ? 154 : 146, yy, 'stroke-ink', big ? 1.2 : 0.6));
      if (v % 20 === 0) svg.append(K.t(168, yy + 4, fa(v / 10), { 'font-size': 11 }));
    }
    svg.append(K.rect(240, 130, 150, 70, 'fill-slate-900', { rx: 8 }), K.t(315, 175, `${s.temp} °C`, { 'font-size': 28, class: 'fill-emerald-300' }), K.t(315, 220, 'دمای محیط', { 'font-size': 13 }));
    return {
      el: el('div', {}, el('div', { class: 'mx-auto max-w-sm' }, svg), el('div', { class: 'flex justify-center' }, K.btn('قرائت جوسنج و دماسنج', () => { found[0] = true; changed(); }, 'primary'))),
      show() {},
      expected: () => ({ h0: found[0] ? s.h0 : null, temp: found[0] ? s.temp : null }),
      hint: () => 'ارتفاع ستون جیوه‌ی جوسنج و دمای محیط را با دقت ببین، سپس دکمه‌ی قرائت را بزن.',
    };
  };

  K.define({
    id: 'boyle', title: 'قانون بویل - ماریوت', minutes: 35,
    goal: 'تحقیق تجربی قانون بویل - ماریوت، تعیین فشار جو، تعداد مول و مولکول و جرم هوای محبوس.',
    tools: ['مانومتر محتوی جیوه', 'متر', 'دماسنج', 'بارومتر (جوسنج)'],
    theory: [
      { t: 'گاز کامل و حقیقی', h: 'برای گازهای حقیقی معادله‌ی واندروالس برقرار است: $$\\left(P+\\frac{n^2a}{V^2}\\right)(V-nb)=nRT$$ در گاز کامل $a=b=0$ و $PV=nRT$.' },
      { t: 'قانون بویل - ماریوت', h: 'در دمای ثابت، فشار مقدار معینی گاز با حجمش نسبت عکس دارد: $$P=\\frac{K}{V},\\qquad K=nRT$$' },
      { t: 'رابطه‌ی h و L', h: 'با $P=\\rho g(h+h_0)$ و $V=\\pi r^2L$: $$h=\\left(\\frac{K}{\\rho g\\pi r^2}\\right)\\frac1L-h_0$$ $h_0$ فشار جو (بر حسب ارتفاع جیوه) است.' },
      { t: 'چرا جیوه؟', h: 'چگالی بالا ($13.6\\,\\text{g/cm}^3$)، انجماد $-39^\\circ C$ و جوش $357^\\circ C$.' },
    ],
    setup(s, r) { s.h0 = mm(65.5 + r() * 2); s.temp = 20 + Math.round(r() * 12) / 2; },
    parts: [
      {
        id: 'a', title: 'h و طول هوا', rowLabel: 'h:', pill: (r) => fa(r.target), min: 3,
        blurb: 'دو سطح جیوه را جابه‌جا می‌کنی و برای hهای مثبت و منفی، طول ستون هوا را می‌خوانی.',
        rows: HS.map((target) => ({ target })), sim: manoSim,
        cols: [
          { h: '$h\\,(\\text{cm})$', key: 'h', kind: 'input', tol: 0.05 },
          { h: '$L\\,(\\text{cm})$', key: 'L', kind: 'input', tol: 0.15 },
          { h: '$\\frac1L\\,(\\text{cm}^{-1})$', key: 'iL', kind: 'calc', d: 4, calc: ({ row }) => 1 / row.L },
        ],
        formula: '$h=\\left(\\dfrac{K}{\\rho g\\pi r^2}\\right)\\dfrac1L-h_0$ ؛ $r=0.7\\,\\text{cm}$',
        anaTitle: 'تحلیل: نمودار $h$ بر حسب $\\frac1L$', anaCaption: 'خطی بودن نمودار قانون بویل را تأیید می‌کند. شیب $K/\\rho g\\pi r^2$ و قدرمطلق عرض از مبدأ $h_0$ است.',
        analyze({ api, state: s, rows, complete }) {
          const x = api.values('iL'), h = api.values('h'), fit = linreg(x, h);
          if (!fit) return null;
          const Kj = fit.a * 1e-4 * HCOEF, h0 = -fit.b;
          const each = h.map((v, k) => ((v + s.h0) / 100) * HCOEF * (api.values('L')[k] / 100)).filter(Number.isFinite);
          const bar = L.mean(each), dK = L.mad(each), pct = (dK / bar) * 100;
          return {
            res: { K: Kj, h0, dK, pct, h0pct: K.errPct(h0, s.h0) },
            chart: { xs: x, ys: h, xl: '1/L (cm⁻¹)', yl: 'h (cm)', fit, include: [fit.b] },
            stats: [K.stat('$K\\;(\\text{J})$ از شیب', fmt(Kj, 3), true), K.stat('فشار جو $h_0$ (عرض از مبدأ) $(\\text{cm-Hg})$', fmt(h0, 1)), K.stat('$\\Delta K=\\overline{|K-\\bar K|}$', fmt(dK, 3)), K.stat('درصد خطای $K$', K.pct(pct)), K.verdict(pct, complete)],
          };
        },
      },
      {
        id: 'b', title: 'مول و جرم هوا', min: 1, rowLabel: 'قرائت:',
        blurb: 'فشار جو و دمای محیط را می‌خوانی و تعداد مول، مولکول و جرم هوای محبوس را حساب می‌کنی.',
        rows: [{}], sim: baroSim,
        cols: [
          { h: '$h_0\\,(\\text{cm})$', key: 'h0', kind: 'input', tol: 0.21 },
          { h: '$\\theta\\,(^\\circ C)$', key: 'temp', kind: 'input', tol: 0.05 },
          { h: '$T\\,(\\text{K})$', key: 'T', kind: 'calc', d: 2, calc: ({ row }) => row.temp + 273.15 },
        ],
        formula: '$n=\\dfrac{K}{RT}$ ، $N=nN_A$ ، $m=n\\times 27.97\\,\\text{g/mol}$',
        anaTitle: 'هوای محبوس',
        analyze({ api, state: s }) {
          const [h0] = api.values('h0'), [T] = api.values('T'), a = s.res.a;
          if (!a) return { res: {}, stats: [el('div', {}, UI.Badge({ ok: false, text: 'اول بخش h و طول هوا را کامل کن تا K معلوم شود' }))] };
          const n = a.K / (R * T), N = n * NA, m = n * MOL, d = Math.abs(a.h0 - h0);
          const sci = (v) => { const e = Math.floor(Math.log10(v)); return `${fmt(v / 10 ** e, 2)} × ۱۰^${fa(e)}`; };
          return {
            res: { n, N: sci(N), m, dh: d, h0pct: (d / h0) * 100 },
            stats: [K.stat('تعداد مول $n$', sci(n), true), K.stat('تعداد مولکول $N$', sci(N)), K.stat('جرم هوا $m\\;(\\text{g})$', fmt(m, 4)), K.stat('خطای مطلق $\\Delta h_0$', fmt(d, 1) + ' cm'), K.stat('درصد خطای فشار جو', K.pct((d / h0) * 100)), K.verdict((d / h0) * 100, true)],
          };
        },
      },
    ],
    questions: [
      'علت انتخاب جیوه در این آزمایش و آزمایش‌های مشابه چیست؟',
      'مقدار $K$ به چه عواملی بستگی دارد؟',
      'الف) با بالا بردن دستگیره‌ی سمت راست، سطح جیوه‌ی چپ بالا می‌رود یا پایین؟ با پایین آوردن چطور؟ ب) توجیه مثبت یا منفی شدن h چیست؟',
    ],
  });
})();
