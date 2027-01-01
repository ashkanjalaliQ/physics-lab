/* آزمایش اصل ارشمیدس: حجم و وزن ظاهری وزنه‌ها، چگالی و محاسبه‌ی g */
(function () {
  const { el, fmt, mean, origin } = L;
  const fa = L.toFa;
  const V0 = 100; // حجم اولیه‌ی آب (cm³)

  const sim = ({ state: s, rows, changed, found }) => {
    let i = 0, depth = 0, busy = false;
    const run = K.runner();
    const svg = K.svg(520, 390, 'نیروسنج، وزنه و استوانه‌ی مدرج'), g = K.s('g'); svg.append(g);
    const vol = (k) => Math.round(rows[k].m / s.rho);
    const app = (k) => Math.round(rows[k].m - rows[k].m / s.rho);
    const SURF = 300, PX = 0.5; // سطح اولیه‌ی آب و جابه‌جایی آن به ازای هر mL
    /* depth: ۰ = بیرون از آب، ۱ = نزدیک کف ظرف */
    const draw = () => {
      const m = rows[i].m, V = vol(i), hb = 30 + V * 0.6, w = 26 + V * 0.4, rise = V * PX;
      const top = 70 + depth * (348 - hb - 70);
      const sub = Math.min(1, Math.max(0, (top + hb - SURF) / (hb - rise))); // کسر فرورفته‌ی وزنه
      const surf = SURF - rise * sub, R = m - (m - app(i)) * sub, lvNow = V0 + V * sub;
      g.replaceChildren(
        K.line(135, 40, 135, top, 'stroke-ink', 1.2), K.rect(135 - w / 2, top, w, hb, 'fill-mute stroke-ink', { rx: 3 }), K.t(135, top + hb / 2 + 4, fa(m), { class: 'fill-surface', 'font-size': 12 }),
        K.rect(80, surf, 110, 354 - surf, 'fill-brand/30'), K.line(80, surf, 190, surf, 'stroke-brand', 2),
        K.s('path', { d: 'M80 80 V354 H190 V80', fill: 'none', class: 'stroke-mute', 'stroke-width': 2.5 }),
        K.line(190, SURF, 204, SURF, 'stroke-mute', 1.2), K.t(230, SURF + 4, `${fa(V0)} mL`, { 'font-size': 11 }),
        K.rect(95, 4, 80, 38, 'fill-slate-900', { rx: 6 }), K.t(135, 30, `${fa(Math.round(R))} gf`, { class: 'fill-emerald-300', 'font-size': 18 }),
        K.t(135, 378, 'نیروسنج و استوانه‌ی مدرج', { 'font-size': 12 }));
      // ذره‌بین روی سطح آب
      const mid = Math.round(lvNow), Y = (v) => 190 - (v - lvNow) * 9;
      g.append(K.rect(320, 40, 130, 300, 'fill-surface stroke-mute', { rx: 8 }), K.rect(322, 190, 126, 148, 'fill-brand/30'), K.line(322, 190, 448, 190, 'stroke-brand', 2),
        K.t(385, 30, 'ذره‌بین روی سطح آب (mL)', { 'font-size': 12 }));
      for (let v = mid - 16; v <= mid + 16; v++) {
        const y = Y(v); if (y < 46 || y > 334) continue;
        const big = v % 10 === 0, half = v % 5 === 0;
        g.append(K.line(322, y, big ? 362 : half ? 350 : 338, y, 'stroke-ink', big ? 1.4 : 0.7));
        if (half) g.append(K.t(378, y + 4, fa(v), { 'font-size': 12, class: 'fill-ink' }));
      }
    };
    const move = (to, done) => {
      if (busy) return; busy = true;
      const from = depth;
      run.anim(1600, svg, (f) => { depth = from + (to - from) * f; draw(); }, () => { busy = false; if (done) done(); });
    };
    return {
      el: el('div', {}, svg, el('div', { class: 'flex justify-center gap-2' },
        K.btn('وزنه را کامل در آب فرو ببر', () => move(1, () => { found[i] = true; changed(); }), 'primary'), K.btn('بیرون بیاور', () => move(0), 'ghost')),
        UI.Hint(`سطح آب پیش از ورود وزنه ${fa(V0)} mL است. حجم وزنه = سطح جدید − ${fa(V0)}. عدد نیروسنجِ وزنه‌ی غوطه‌ور، جرم ظاهری m′ است.`)),
      show(k) { run.cancel(); i = k; busy = false; depth = found[k] ? 1 : 0; draw(); },
      expected: (k) => ({ V: found[k] ? vol(k) : null, mp: found[k] ? app(k) : null }),
      hint: (k) => `وزنه‌ی ${fa(rows[k].m)} گرمی را کامل در آب فرو ببر؛ مراقب باش به بدنه‌ی ظرف نخورد.`,
    };
  };

  K.define({
    id: 'archimedes', title: 'اصل ارشمیدس', minutes: 25,
    goal: 'اندازه‌گیری نیروی شناوری روی اجسام، چگالی وزنه‌ها و شتاب گرانش.',
    tools: ['وزنه‌های فلزی', 'نیروسنج', 'بشر / استوانه‌ی مدرج', 'متر', 'جک آزمایشگاهی', 'گیره و پایه'],
    theory: [
      { t: 'نیروی شناوری', h: 'به جسم غوطه‌ور یا شناور، از طرف شاره نیرویی رو به بالا وارد می‌شود که برابر وزن شاره‌ی جابه‌جاشده است: $$F_B=\\rho Vg$$ $V$ حجم قسمت فرورفته است. شکل و جنس جسم اهمیتی ندارد.' },
      { t: 'وزن ظاهری', h: '$$W\'=W-\\rho Vg=(\\rho\'-\\rho)gV$$ $\\rho\'$ چگالی جسم و $\\rho$ چگالی شاره است.' },
    ],
    setup(s, r) { s.rho = 7.7 + r() * 0.2; },
    parts: [{
      id: 'a', title: 'اندازه‌گیری', rowLabel: 'وزنه:', pill: (r) => fa(r.m), min: 3,
      blurb: 'ده وزنه را یکی‌یکی در آب فرو می‌بری و حجم و وزن ظاهری هرکدام را ثبت می‌کنی.',
      rows: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000].map((m) => ({ m })), sim,
      cols: [
        { h: '$m\\,(\\text{g})$', key: 'm', kind: 'fixed' },
        { h: '$V\\,(\\text{cm}^3)$', key: 'V', kind: 'input', tol: 1 },
        { h: '$m\'\\,(\\text{g})$', key: 'mp', kind: 'input', tol: 0.5 },
        { h: '$W\'=m\'\\times981\\,(\\text{dyn})$', key: 'W', kind: 'calc', d: 0, calc: ({ row }) => row.mp * 981 },
        { h: '$\\rho\'=m/V$', key: 'r', kind: 'calc', d: 2, calc: ({ row }) => row.m / row.V },
      ],
      formula: '$W\'=(\\rho\'-\\rho)\\,g\\,V$ ؛ چگالی آب $\\rho=1\\,\\text{g/cm}^3$',
      anaTitle: 'تحلیل: نمودار $W\'$ بر حسب $V$', anaCaption: 'شیب خط برابر $(\\rho\'-\\rho)g$ است.',
      analyze({ api, complete }) {
        const V = api.values('V'), W = api.values('W'), fit = origin(V, W), rho = mean(api.values('r')), g = fit.a / (rho - 1), pct = K.errPct(g, 978);
        return {
          res: { rho, g, pct, slope: fit.a },
          chart: { xs: V, ys: W, xl: 'V (cm³)', yl: "W' (dyn)", fit },
          stats: [K.stat('چگالی وزنه $\\bar\\rho\'\\;(\\text{g/cm}^3)$', fmt(rho, 2)), K.stat('شیب $(\\rho\'-\\rho)g$', fmt(fit.a, 0)), K.stat('$g\\;(\\text{dyn/g})$', fmt(g, 0), true), K.stat('$\\Delta g=|g-978|$', fmt(Math.abs(g - 978), 0)), K.stat('درصد خطای نسبی', K.pct(pct)), K.verdict(pct, complete)],
        };
      },
    }],
    questions: [
      'الف) کدام سنگین‌تر است: تشتی لبریز از آب، یا همان تشت لبریز که یک قطعه چوب در آن شناور است؟ ب) بالون هوای داغ چطور بالا می‌رود؟',
      'الف) نیروی شناوری بر یک گرم طلا بیشتر است یا یک گرم آلومینیوم؟ ب) نیروی شناوری وزنه در هوا را با آب مقایسه کنید.',
      'چند درصد از یک کوه یخ روی آب اقیانوس دیده می‌شود؟ $(\\rho_{ice}=0.9)$',
    ],
  });
})();
