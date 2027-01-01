/* آزمایش انبساط حجمی گازها در فشار ثابت */
(function () {
  const { el, fmt, linreg } = L;
  const fa = L.toFa;
  const RAD = 0.7;
  const BETA = 1 / 273;
  const lenOf = (s, th) => s.L0 * (1 + th / 273.15);
  const mm = (v) => Math.round(v * 10) / 10;

  const sim = ({ state: s, rows, changed, found }) => {
    let i = 0, temp = s.room, screw = 0, busy = false;
    const run = K.runner();
    const svg = K.svg(440, 420, 'لوله‌ی هوای محبوس در محفظه‌ی بخار و مانومتر جیوه'), g = K.s('g'); svg.append(g);
    const note = K.note();
    const atTemp = () => temp === rows[i].th;
    const level = () => atTemp() && screw === 0;
    const draw = () => {
      const L1 = lenOf(s, temp), TOP = 40, SC = 12, B = TOP + L1 * SC, C = B - screw * SC;
      g.replaceChildren(
        K.rect(105, 25, 66, 355, 'fill-warn/10 stroke-mute', { rx: 8 }),
        K.rect(126, TOP, 24, 340, 'fill-surface stroke-mute'), K.rect(126, B, 24, 380 - B, 'fill-mute/60'),
        K.rect(236, 100, 24, 280, 'fill-surface stroke-mute'), K.rect(236, C, 24, 380 - C, 'fill-mute/60'),
        K.s('path', { d: 'M138 380 a55 25 0 0 0 110 0', fill: 'none', class: 'stroke-mute/60', 'stroke-width': 24 }),
        K.rect(126, TOP - 6, 24, 6, 'fill-mute'), K.t(138, 16, 'A', { 'font-size': 14 }), K.t(180, B + 4, 'B', { 'font-size': 14 }), K.t(274, C + 4, 'C', { 'font-size': 14 }),
        K.line(150, B, 236, B, 'stroke-bad', 1, { 'stroke-dasharray': '4 3' }),
        K.rect(300, 40, 120, 56, 'fill-slate-900', { rx: 8 }), K.t(360, 77, `${temp.toFixed(1)} °C`, { 'font-size': 22, class: 'fill-emerald-300' }), K.t(360, 114, 'دماسنج', { 'font-size': 12 }));
      for (let c = 0; c <= 28; c++) {
        const y = TOP + c * SC;
        g.append(K.line(c % 5 === 0 ? 76 : 86, y, 98, y, 'stroke-ink', c % 5 === 0 ? 1.2 : 0.6));
        if (c % 5 === 0) g.append(K.t(64, y + 4, fa(c), { 'font-size': 11 }));
      }
      if (level()) g.append(K.t(350, 250, `L = ${fmt(mm(L1), 1)} cm`, { 'font-size': 18, class: 'fill-ink' }));
    };
    const record = () => { if (level()) { found[i] = true; changed(); } };
    const heat = () => {
      if (busy) return;
      const from = temp, to = rows[i].th;
      if (from === to) { note.textContent = 'دما همین حالا روی مقدار این ردیف است.'; return; }
      busy = true;
      note.textContent = from < to ? 'مولد بخار روشن است؛ هوا منبسط می‌شود و جیوه را از B به طرف C می‌راند…' : 'مولد خاموش است؛ هوا منقبض می‌شود و جیوه در B بالا می‌آید…';
      // با گرم شدن C بالاتر از B می‌رود و با سرد شدن پایین‌تر
      const start = screw, end = from < to ? 1.5 : -1.5;
      run.anim(1600, svg, (f) => { temp = from + (to - from) * f; screw = start + (end - start) * f; draw(); },
        () => { busy = false; temp = to; screw = end; draw(); note.textContent = 'دما تنظیم شد. حالا با پیچ، سطح جیوه در B و C را یکسان کن.'; changed(); });
    };
    const turn = (d) => {
      if (busy) return;
      screw = Math.max(-3, Math.min(3, Math.round((screw + d) * 10) / 10));
      note.textContent = screw === 0 ? (atTemp() ? 'دو سطح یکسان‌اند؛ فشار هوای محبوس برابر فشار جو است. L را بخوان.' : 'دو سطح یکسان‌اند؛ دمای این ردیف را تنظیم کن.') : `C ${fmt(Math.abs(screw), 1)} cm ${screw > 0 ? 'بالاتر' : 'پایین‌تر'} از B است.`;
      draw(); record();
    };
    return {
      el: el('div', {}, el('div', { class: 'mx-auto max-w-md' }, svg),
        el('div', { class: 'flex flex-wrap justify-center gap-2' }, K.btn('تنظیم دمای این ردیف', heat, 'primary'), K.btn('پیچ: C بالا', () => turn(0.5)), K.btn('پیچ: C پایین', () => turn(-0.5), 'ghost')), note),
      show(k) {
        run.cancel(); i = k; busy = false;
        if (found[k]) { temp = rows[k].th; screw = 0; } else { screw = Math.round(screw * 2) / 2; if (level()) found[k] = true; }
        note.textContent = found[k] ? 'این دما را قبلاً خوانده‌ای.' : `دمای هدف: ${fa(rows[k].th)} °C`; draw();
      },
      expected: (k) => ({ L: found[k] ? mm(lenOf(s, rows[k].th)) : null }),
      hint: (k) => (temp === rows[k].th ? 'با پیچ، استوانه‌ی سمت راست را جابه‌جا کن تا سطح جیوه در <b>B</b> و <b>C</b> یکسان شود.' : `دما را به <b>${fa(rows[k].th)} °C</b> برسان، سپس سطح جیوه را هم‌تراز کن.`),
    };
  };

  K.define({
    id: 'gas', title: 'انبساط حجمی گازها', minutes: 30,
    goal: 'محاسبه‌ی ضریب انبساط حجمی β در فشار ثابت از رابطه‌ی حجم و دما، و تعیین حجم اولیه‌ی گاز.',
    tools: ['مولد بخار', 'دماسنج', 'مانومتر ABC', 'جیوه', 'متر', 'پایه و گیره'],
    theory: [
      { t: 'ضریب انبساط حجمی', h: '$$\\Delta V=V_0\\beta\\Delta\\theta\\;\\Rightarrow\\;\\beta=\\frac1{V_0}\\frac{\\Delta V}{\\Delta\\theta}$$' },
      { t: 'قانون شارل - گیلوساک', h: 'در فشار ثابت، حجم گاز با دمای کلوین نسبت مستقیم دارد ($PV=nRT$). برای گاز ایده‌آل $\\beta=1/T_0$ و در $0^\\circ C$: $$\\beta=\\frac1{273}$$' },
      { t: 'نمودار', h: 'در نمودار $V$ بر حسب $\\theta$، شیب $\\Delta V/\\Delta\\theta$ و عرض از مبدأ $V_0$ است.' },
      { t: 'دستگاه', h: 'مانومتر از یک طرف به هوای محبوس و از طرف دیگر به هوای آزاد وصل است. در هر دما با پیچ، دو سطح جیوه را یکسان می‌کنیم تا فشار ثابت بماند.' },
    ],
    setup(s, r) { s.L0 = 17 + r() * 2; s.room = 22 + Math.round(r() * 6); },
    parts: [{
      id: 'a', title: 'اندازه‌گیری حجم', rowLabel: 'دما:', pill: (r) => fa(r.th), min: 3,
      blurb: 'از ۹۰ تا ۳۰ درجه، در هر دما جیوه را هم‌تراز می‌کنی و طول ستون هوا را می‌خوانی.',
      rows: [90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30].map((th) => ({ th })), sim,
      cols: [
        { h: '$\\theta\\,(^\\circ C)$', key: 'th', kind: 'fixed' },
        { h: '$L\\,(\\text{cm})$', key: 'L', kind: 'input', tol: 0.05 },
        { h: '$V=\\pi r^2L\\,(\\text{cm}^3)$', key: 'V', kind: 'calc', calc: ({ row }) => Math.PI * RAD * RAD * row.L },
      ],
      formula: '$V=\\pi r^2 L$ ، $r=0.7\\,\\text{cm}$ ، $\\beta=\\dfrac1{V_0}\\dfrac{\\Delta V}{\\Delta\\theta}$',
      anaTitle: 'تحلیل: نمودار $V$ بر حسب $\\theta$', anaCaption: 'شیب خط $\\Delta V/\\Delta\\theta$ و عرض از مبدأ $V_0$ است.',
      analyze({ api, complete }) {
        const th = api.values('th').map((v, k) => (Number.isFinite(api.values('V')[k]) ? v : NaN)), V = api.values('V'), fit = linreg(th, V);
        if (!fit) return null;
        const beta = fit.a / fit.b, pct = K.errPct(beta, BETA);
        return {
          res: { V0: fit.b, slope: fit.a, beta, pct },
          chart: { xs: th, ys: V, xl: 'θ (°C)', yl: 'V (cm³)', fit },
          stats: [K.stat('شیب $\\Delta V/\\Delta\\theta$', fmt(fit.a, 4)), K.stat('$V_0\\;(\\text{cm}^3)$', fmt(fit.b, 2)), K.stat('$\\beta\\;(1/^\\circ C)$', fmt(beta, 5), true), K.stat('$\\Delta\\beta=|\\beta-\\tfrac1{273}|$', fmt(Math.abs(beta - BETA), 5)), K.stat('درصد خطای نسبی', K.pct(pct)), K.verdict(pct, complete)],
        };
      },
    }],
    questions: [
      'آیا موقع قرائت L می‌توانیم اختلاف دو سطح جیوه را مقداری ثابت مثل ۲ cm قرار دهیم؟',
      'چرا برای خواندن $V_0$ از نمودار استفاده می‌کنیم؟',
      'با توجه به شکل، آیا دمای هوای محبوس را دقیق اندازه گرفته‌ایم؟',
    ],
  });
})();
