/* آزمایش انبساط طولی جامدات با ساعت اندیکاتور */
(function () {
  const { el, fmt, mean, origin } = L;
  const fa = L.toFa;
  const L0 = 600; // mm
  const RODS = [['آهن', 11.76e-6], ['مس', 16.6e-6], ['برنج', 19e-6]];
  const ALL = [['تیتانیوم', 8.6], ['آهن', 11.76], ['طلا', 14.2], ['مس', 16.6], ['نقره', 18.62], ['برنج', 19], ['سرب', 28.3]];
  const dL = (s, th) => Math.round(L0 * RODS[s.rod][1] * (th - s.th0) * 100) / 100;

  const sim = ({ state: s, rows, changed, found }) => {
    rows.forEach((r) => { r.th0 = s.th0; });
    let i = 0, temp = s.th0, busy = false, zeroed = !!found.zero;
    const run = K.runner();
    const svg = K.svg(520, 340, 'میله‌ی فلزی در پوشش بخار و ساعت اندیکاتور'), g = K.s('g'); svg.append(g);
    const note = K.note();
    let offset = 37; // عقربه پیش از صفر کردن
    const draw = () => {
      const x = L0 * RODS[s.rod][1] * (temp - s.th0); // mm
      const div = (zeroed ? x * 100 : offset + x * 100) % 100, turns = (zeroed ? x : x + offset / 100);
      const cx = 390, cy = 170, R = 110;
      const hand = (a, len, w, cls) => K.line(cx, cy, cx + len * Math.sin(a), cy - len * Math.cos(a), cls, w, { 'stroke-linecap': 'round' });
      g.replaceChildren(
        K.rect(20, 155, 250, 30, 'fill-sunk stroke-mute', { rx: 8 }), K.rect(8, 164, 272, 12, 'fill-mute'), K.line(280, 170, 282, 170, 'stroke-ink', 3),
        K.t(145, 210, 'میله‌ی فلزی، L₀ = ۶۰۰ mm', { 'font-size': 12 }),
        K.rect(70, 40, 150, 56, 'fill-slate-900', { rx: 8 }), K.t(145, 77, `${temp.toFixed(1)} °C`, { 'font-size': 24, class: 'fill-emerald-300' }), K.line(145, 96, 145, 164, 'stroke-ink', 2),
        K.s('circle', { cx, cy, r: R, class: 'fill-surface stroke-ink', 'stroke-width': 3 }));
      for (let n = 0; n < 100; n++) {
        const a = (n / 100) * 2 * Math.PI, big = n % 10 === 0, mid = n % 5 === 0, r1 = R - (big ? 16 : mid ? 12 : 8);
        g.append(K.line(cx + r1 * Math.sin(a), cy - r1 * Math.cos(a), cx + (R - 3) * Math.sin(a), cy - (R - 3) * Math.cos(a), 'stroke-ink', big ? 1.6 : 0.7));
        if (big) g.append(K.t(cx + (R - 28) * Math.sin(a), cy - (R - 28) * Math.cos(a) + 4, fa(n), { 'font-size': 12, class: 'fill-ink' }));
      }
      g.append(K.s('circle', { cx, cy: cy + 42, r: 22, class: 'fill-sunk stroke-mute' }), K.t(cx, cy + 46, `${fa(Math.floor(turns + 0.001))} دور`, { 'font-size': 11, class: 'fill-ink' }),
        hand((div / 100) * 2 * Math.PI, R - 14, 2, 'stroke-bad'), K.s('circle', { cx, cy, r: 5, class: 'fill-ink' }), K.t(cx, 300, 'هر خانه = ۰٫۰۱ mm ، هر دور = ۱ mm', { 'font-size': 12 }));
    };
    const zero = () => {
      if (busy) return;
      if (temp !== s.th0) { note.textContent = 'صفر کردن فقط پیش از گرم کردن (دمای محیط) درست است.'; return; }
      zeroed = found.zero = true; note.textContent = 'ساعت روی صفر تنظیم شد.'; draw(); changed();
    };
    const go = () => {
      if (busy) return;
      if (!zeroed) { note.textContent = 'اول صفحه‌ی ساعت اندیکاتور را روی صفر بچرخان.'; return; }
      busy = true;
      const from = temp, to = rows[i].th;
      note.textContent = from < to ? 'بخار در پوشش جریان دارد…' : 'مولد خاموش است؛ میله سرد می‌شود…';
      run.anim(1600, svg, (f) => { temp = from + (to - from) * f; draw(); }, () => { busy = false; found[i] = true; note.textContent = 'دما ثابت شد؛ ΔL را از ساعت بخوان.'; changed(); });
    };
    return {
      el: el('div', {}, svg, el('div', { class: 'flex flex-wrap justify-center gap-2' }, K.btn('صفر کردن ساعت', zero, 'ghost'), K.btn('رساندن به دمای این ردیف', go, 'primary')), note),
      show(k) { run.cancel(); i = k; busy = false; if (found[k]) temp = rows[k].th; note.textContent = found[k] ? 'این دما را قبلاً خوانده‌ای.' : `دمای هدف: ${fa(rows[k].th)} °C`; draw(); },
      expected: (k) => ({ dl: found[k] ? dL(s, rows[k].th) : null }),
      hint: (k) => (zeroed ? `میله را به دمای <b>${fa(rows[k].th)} °C</b> برسان.` : 'پیش از جوش آمدن آب، در دمای محیط <b>ساعت اندیکاتور را صفر کن</b>.'),
    };
  };

  const near = (alpha) => ALL.reduce((b, c) => (Math.abs(c[1] * 1e-6 - alpha) < Math.abs(b[1] * 1e-6 - alpha) ? c : b));

  K.define({
    id: 'thermal', title: 'انبساط طولی جامدات', minutes: 30,
    goal: 'محاسبه‌ی ضریب انبساط طولی α و تشخیص جنس میله.',
    tools: ['مولد بخار', 'دماسنج', 'میله‌ی فلزی', 'ساعت اندیکاتور'],
    theory: [
      { t: 'ضریب انبساط طولی', h: '$$\\Delta L=L_0\\alpha\\Delta\\theta\\;\\Rightarrow\\;\\alpha=\\frac1{L_0}\\frac{\\Delta L}{\\Delta\\theta}$$ یکای آن $1/^\\circ C$ است.' },
      { t: 'جدول ضریب انبساط (×۱۰⁻⁶)', h: ALL.map(([n, a]) => `${n}: ${fa(a).replace('.', '٫')}`).join(' ، ') },
      { t: 'ساعت اندیکاتور', h: 'صفحه‌ی آن به ۱۰۰ قسمت تقسیم شده و هر خانه $0{,}01\\,\\text{mm}$ است. عقربه‌ی کوچک تعداد دور کامل را نشان می‌دهد.' },
      { t: 'کاربرد: ترموستات', h: 'دو تیغه‌ی برنج و آهن به هم جوش داده می‌شوند؛ برنج بیشتر منبسط می‌شود و تیغه به طرف آهن خم شده و مدار را قطع می‌کند.' },
    ],
    setup(s, r) { s.rod = Math.floor(r() * 3); s.th0 = 21 + Math.round(r() * 8) / 2; },
    parts: [{
      id: 'a', title: 'اندازه‌گیری ΔL', rowLabel: 'دما:', pill: (r) => fa(r.th), min: 3,
      blurb: 'ساعت را صفر می‌کنی و در دماهای ۹۰ تا ۴۰ درجه افزایش طول میله را می‌خوانی.',
      rows: [90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40].map((th) => ({ th })), sim,
      top: (s) => el('p', { class: 'mb-4 rounded-xl bg-sunk px-4 py-2 text-sm' }, `دمای اولیه θ₀ = ${fmt(s.th0, 1)} °C ، طول اولیه‌ی میله L₀ = ۶۰۰ mm`),
      cols: [
        { h: '$\\theta\\,(^\\circ C)$', key: 'th', kind: 'fixed' },
        { h: '$\\Delta L\\,(\\text{mm})$', key: 'dl', kind: 'input', tol: 0.011 },
        { h: '$\\Delta\\theta=\\theta-\\theta_0$', key: 'dt', kind: 'calc', d: 1, calc: ({ row }) => row.th - row.th0 },
        { h: '$\\alpha\\times10^{6}$', key: 'al', kind: 'calc', d: 2, calc: ({ row }) => (row.dl / (L0 * row.dt)) * 1e6 },
      ],
      formula: '$\\alpha=\\dfrac1{L_0}\\dfrac{\\Delta L}{\\Delta\\theta}$',
      anaTitle: 'تحلیل: نمودار $\\Delta L$ بر حسب $\\Delta\\theta$', anaCaption: 'شیب خط $\\Delta L/\\Delta\\theta$ است.',
      analyze({ api, complete }) {
        const dt = api.values('dt').map((v, k) => (Number.isFinite(api.values('al')[k]) ? v : NaN)), y = api.values('dl'), fit = origin(dt, y);
        if (!fit) return null;
        const alpha = fit.a / L0, [name, ref] = near(alpha), d = Math.abs(alpha - ref * 1e-6), pct = (d / (ref * 1e-6)) * 100;
        const spread = mean(api.values('al').filter(Number.isFinite).map((v) => Math.abs(v - alpha * 1e6)));
        return {
          res: { alpha: alpha * 1e6, name, ref, d: d * 1e6, pct },
          chart: { xs: dt, ys: y, xl: 'Δθ (°C)', yl: 'ΔL (mm)', fit },
          stats: [K.stat('$\\alpha\\;(\\times10^{-6}/^\\circ C)$', fmt(alpha * 1e6, 2), true), K.stat('نزدیک‌ترین فلز جدول', `${name} (${fa(ref).replace('.', '٫')})`), K.stat('خطای مطلق $\\Delta\\alpha\\;(\\times10^{-6})$', fmt(d * 1e6, 2)), K.stat('پراکندگی داده‌ها $(\\times10^{-6})$', fmt(spread, 2)), K.stat('درصد خطای نسبی', K.pct(pct)), K.verdict(pct, complete)],
        };
      },
    }],
    questions: [
      'با توجه به تماس ساعت اندیکاتور با میله، α خود ساعت هرچه بیشتر باشد بهتر است یا کمتر؟',
      'در نقاط اتصال و جوش، فلزاتی با α کمتر استحکام بیشتری دارند یا فلزاتی با α بیشتر؟',
      'چند کاربرد مرتبط با ضریب انبساط طولی در صنعت نام ببرید.',
    ],
  });
})();
