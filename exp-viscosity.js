/* آزمایش ویسکوزیته (گرانروی) گلیسرین — قانون استوکس، کولیس ورنیه‌دار و ساچمه‌های فلزی */
(function () {
  const { el, fmt, parse, mean, linreg, origin } = L;
  const fa = L.toFa;
  const G = 978;          // cm/s²، تهران
  const RHO = 7.7;        // چگالی ساچمه‌ی فولادی (g/cm³)
  const RHOP = 1.25;      // چگالی گلیسرین (g/cm³)
  const R_TUBE = 4;       // شعاع لوله (cm)
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); kids.forEach((c) => e.append(c)); return e; };
  const text = (attrs, s) => { const t = svgEl('text', attrs); t.textContent = s; return t; };
  const defs = () => { const g = svgEl('radialGradient', { id: 'ballg', cx: '.35', cy: '.3', r: '.8' }); g.append(svgEl('stop', { offset: 0, 'stop-color': '#f9fafb' }), svgEl('stop', { offset: 1, 'stop-color': '#6b7280' })); return svgEl('defs', {}, g); };
  const rowDone = (r) => Number.isFinite(parse(r.D)) && Number.isFinite(parse(r.t));
  const doneCount = (rows) => rows.filter(rowDone).length;
  const nextRow = (rows) => rows.findIndex((r) => !rowDone(r));

  /* فیزیک: η گلیسرین با دما کم می‌شود؛ سرعت حد طبق استوکس (با اصلاح اثر دیواره) */
  const etaOf = (T) => 14.9 * Math.exp(-0.09 * (T - 20));
  const vLimit = (Dmm, T) => { const D = Dmm / 10; return (D * D * (RHO - RHOP) * G) / (18 * etaOf(T)) / (1 + 2.4 * (D / 2) / R_TUBE); };
  const readMm = (Dmm) => Math.round(Dmm / 0.05) * 0.05; // دقت کولیس: ۰٫۰۵ mm

  /* ---------- شبیه‌ساز: کولیس + لوله‌ی گلیسرین ---------- */
  function viscSim({ state: s, mode, rows, save, onChange, onReading }) {
    const balls = s[mode].balls;
    let sel = 0, busy = false, last = null, hint = false;

    /* کولیس */
    const S = 34, x0 = 34;
    const cal = svgEl('svg', { viewBox: '0 0 820 214', class: 'block h-auto w-full [direction:ltr]', role: 'img', 'aria-label': 'کولیس ورنیه‌دار که ساچمه را گرفته است' });
    function drawCal() {
      const D = balls[sel].Dmm, xj = x0 + D * S, K = readMm(D) % 1, kj = Math.round((K / 0.05) + 1e-9) % 20;
      cal.replaceChildren(defs(),
        svgEl('rect', { x: x0 - 18, y: 6, width: 18, height: 104, rx: 3, class: 'fill-mute/30 stroke-mute' }),
        svgEl('rect', { x: xj, y: 6, width: 18, height: 104, rx: 3, class: 'fill-mute/30 stroke-mute' }),
        svgEl('circle', { cx: (x0 + xj) / 2, cy: 58, r: (D * S) / 2, fill: 'url(#ballg)', class: 'stroke-ink', 'stroke-width': 1 }),
        svgEl('rect', { x: 0, y: 110, width: 800, height: 46, class: 'fill-sunk stroke-mute' }));
      for (let m = 0; m <= 22; m++) {
        const x = x0 + m * S;
        cal.append(svgEl('line', { x1: x, x2: x, y1: 110, y2: 110 + (m % 5 === 0 ? 24 : 16), class: 'stroke-ink' }), text({ x, y: 150, 'text-anchor': 'middle', 'font-size': 11, class: 'fill-mute' }, fa(m)));
      }
      cal.append(text({ x: 790, y: 124, 'text-anchor': 'end', 'font-size': 11, class: 'fill-mute' }, 'mm'),
        svgEl('rect', { x: xj - 14, y: 156, width: 19 * S + 40, height: 48, rx: 4, class: 'fill-brand-soft stroke-brand' }));
      for (let k = 0; k <= 20; k++) {
        const x = xj + k * 0.95 * S;
        cal.append(svgEl('line', { x1: x, x2: x, y1: 156, y2: 156 + (k % 5 === 0 ? 22 : 13), class: 'stroke-ink' }));
        if (k % 5 === 0) cal.append(text({ x, y: 196, 'text-anchor': 'middle', 'font-size': 11, class: 'fill-brand-strong' }, fa(['0', '0.25', '0.5', '0.75', '1'][k / 5]).replace('.', '٫')));
      }
      if (hint) cal.append(svgEl('line', { x1: xj + kj * 0.95 * S, x2: xj + kj * 0.95 * S, y1: 110, y2: 204, class: 'stroke-bad', 'stroke-width': 2, 'stroke-dasharray': '4 3' }));
    }

    /* لوله */
    const SC = 4.2, Y0 = 44, XPOS = 0;
    const tube = svgEl('svg', { viewBox: '0 0 150 520', class: 'mx-auto block h-auto w-36 md:w-full [direction:ltr]', role: 'img', 'aria-label': 'لوله‌ی عمودی پر از گلیسرین' });
    const yOf = (pos) => Y0 + (pos - XPOS) * SC;
    const ball = svgEl('circle', { fill: 'url(#ballg)', class: 'stroke-ink', 'stroke-width': 1, cx: 80 });
    let startLine;
    function drawTube() {
      const h = balls[sel].h, start = 100 - h;
      tube.replaceChildren(defs(),
        svgEl('rect', { x: 55, y: 10, width: 50, height: yOf(112) - 10, rx: 6, class: 'fill-warn/15 stroke-mute', 'stroke-width': 2 }));
      [['X', 0], ['A', 50], ['Y', 100]].forEach(([n, p]) => {
        const on = (n === 'X' && h === 100) || (n === 'A' && h === 50) || n === 'Y';
        tube.append(svgEl('line', { x1: 40, x2: 120, y1: yOf(p), y2: yOf(p), class: on ? 'stroke-brand' : 'stroke-mute', 'stroke-width': on ? 2.5 : 1.2, 'stroke-dasharray': on ? '' : '4 3' }),
          text({ x: 28, y: yOf(p) + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, class: on ? 'fill-brand-strong' : 'fill-mute' }, n),
          text({ x: 140, y: yOf(p) + 4, 'text-anchor': 'end', 'font-size': 10, class: 'fill-mute' }, p === 0 ? '۱۰۰ cm' : p === 50 ? '۵۰ cm' : '۰'));
      });
      void start;
      tube.append(svgEl('line', { x1: 80, x2: 80, y1: yOf(start) , y2: yOf(100), class: 'stroke-brand/40', 'stroke-width': 1, 'stroke-dasharray': '2 4' }), ball);
      setBall(-8);
    }
    const setBall = (pos) => { ball.setAttribute('cy', yOf(pos)); ball.setAttribute('r', 2.4 + balls[sel].Dmm * 1.3); };

    /* کنترل‌ها: کرونومتر دستی — دانشجو خودش شروع و توقف را می‌زند */
    const lcd = UI.Lcd('کرونومتر (s)');
    const dropBtn = UI.Button({ label: 'رها کردن ساچمه', icon: 'play' });
    const swStart = UI.Button({ label: 'شروع', variant: 'soft', cls: '!px-3 !py-1.5' });
    const swStop = UI.Button({ label: 'توقف', variant: 'ghost', cls: '!px-3 !py-1.5' });
    const swReset = UI.Button({ label: 'صفر', variant: 'link', cls: '!px-2 !py-1' });
    const vAnim = 15; // نمایش تندشده: ۱۵ سانتی‌متر بر ثانیه‌ی واقعی
    let dropped = false, running = false, swT0 = 0, raf = 0;
    const factor = () => vAnim / vLimit(balls[sel].Dmm, s.T); // ثانیه‌ی شبیه‌سازی به ازای هر ثانیه‌ی واقعی
    const elapsed = () => ((performance.now() - swT0) / 1000) * factor();
    const tick = () => { if (!running) return; lcd.set(elapsed().toFixed(2)); raf = requestAnimationFrame(tick); };
    const stopSw = () => { running = false; cancelAnimationFrame(raf); };

    const pills = el('div', { class: 'flex flex-wrap items-center gap-2' });
    const paintPills = () => pills.replaceChildren(el('span', { class: 'text-xs text-mute' }, 'ساچمه:'), ...balls.map((b, i) => el('button', { type: 'button', disabled: busy, onclick: () => api.select(i),
      class: UI.cx('inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition disabled:opacity-50', i === sel ? 'border-brand bg-brand font-semibold text-onbrand' : 'border-line bg-surface text-mute hover:border-brand hover:text-ink') },
    rowDone(rows[i]) ? UI.Icon('check', 'size-3.5') : null, fa(i + 1), mode === 'A' ? ` (${fa(b.h)} cm)` : '')));
    const refresh = () => { stopSw(); dropped = false; drawCal(); drawTube(); paintPills(); lcd.set('0.00'); };

    const api = {
      sel: () => sel,
      last: () => last,
      status: () => ({ dropped, running }),
      reading: (i) => readMm(balls[i].Dmm) / 10,
      select(i, silent) { if (busy || i === sel) return; sel = i; last = null; refresh(); if (!silent) onChange && onChange(); },
    };

    function release() {
      if (busy) return;
      busy = true; dropBtn.disabled = true; last = null; dropped = true; paintPills();
      if (!running) lcd.set('0.00');
      s.n = (s.n || 0) + 1; save();
      const t0 = performance.now();
      onChange && onChange();
      (function frame(now) {
        const pos = -8 + (vAnim * (now - t0)) / 1000;
        if (pos >= 100) { setBall(100); busy = false; dropBtn.disabled = false; paintPills(); onChange && onChange(); return; }
        setBall(pos);
        requestAnimationFrame(frame);
      })(t0);
    }
    dropBtn.addEventListener('click', release);
    swStart.addEventListener('click', () => { if (running) return; last = null; running = true; swT0 = performance.now(); tick(); onChange && onChange(); });
    swStop.addEventListener('click', () => {
      if (!running) return;
      const val = Math.round(elapsed() * 100) / 100; stopSw();
      if (!dropped) { lcd.set('0.00'); onChange && onChange(); return; } // قبل از رها کردن ساچمه، زمان‌گیری معنا ندارد
      lcd.set(val.toFixed(2)); dropped = false; last = { row: sel, value: val }; onReading && onReading(last);
    });
    swReset.addEventListener('click', () => { stopSw(); lcd.set('0.00'); last = null; onChange && onChange(); });

    const hintTog = UI.Toggle({ label: 'کمک: خط منطبق ورنیه را نشان بده', checked: false, onChange: (v) => { hint = v; drawCal(); } });
    refresh();
    const root = UI.Bench({
      controls: [pills, UI.Spacer(), dropBtn, el('div', { class: 'flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-1.5' }, lcd.el, swStart, swStop, swReset)],
      children: el('div', { class: 'grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_9.5rem]' },
        el('div', {}, el('h3', { class: 'mb-1 text-sm font-semibold' }, 'کولیس'),
          UI.Hint('عدد صحیح (mm): آخرین خط اصلی قبل از صفر ورنیه. ارقام بعدی: خطی از ورنیه که دقیقاً روی یک خط اصلی منطبق است، ضربدر ۰٫۰۵ mm. در جدول بر حسب cm بنویس.'),
          cal, el('div', { class: 'mt-3' }, hintTog)),
        el('div', {}, el('h3', { class: 'mb-1 text-center text-sm font-semibold' }, 'لوله‌ی گلیسرین'), tube)),
    });
    return Object.assign(api, { el: root });
  }

  /* ---------- راهنمای مشترک ---------- */
  function controller({ guide, tb, rows, sim, total, doneHint, next }) {
    const upd = () => {
      const done = doneCount(rows), dots = [done, total], last = sim.last();
      if (last) {
        const v = parse(rows[last.row].t);
        if (!Number.isFinite(v)) { tb.mark(last.row); guide.set({ html: `کرونومتر را متوقف کردی. عددی را که نشان می‌دهد در ردیف <b>${fa(last.row + 1)}</b> ستون $t$ بنویس.`, dots, phase: 2 }); return; }
        if (Math.abs(v - last.value) > 0.03) { tb.mark(last.row); guide.set({ kind: 'warn', title: 'یک بار دیگر نگاه کن', html: `کرونومتر <b>${fmt(last.value, 2)}</b> را نشان می‌داد؛ اگر اشتباه تایپ کرده‌ای اصلاحش کن.`, dots, phase: 2 }); return; }
      }
      const ni = nextRow(rows);
      if (ni < 0) { tb.mark(-1); guide.set({ kind: 'ok', title: 'آفرین!', html: doneHint, dots, cta: next }); return; }
      if (sim.sel() !== ni && rowDone(rows[sim.sel()])) sim.select(ni, true);
      tb.mark(ni);
      if (sim.sel() !== ni) { guide.set({ html: `ساچمه‌ی شماره‌ی <b>${fa(ni + 1)}</b> را انتخاب کن (دکمه‌های بالای شبیه‌ساز).`, dots, phase: 0 }); return; }
      const dv = parse(rows[ni].D), rd = sim.reading(ni);
      if (!Number.isFinite(dv)) { guide.set({ html: `قطر ساچمه‌ی ${fa(ni + 1)} را با کولیس بخوان و در ستون $D$ بنویس. دقت کن: جدول <b>سانتی‌متر</b> می‌خواهد (مثلاً ۲٫۴۵ mm یعنی ۰٫۲۴۵ cm).`, dots, phase: 0 }); return; }
      if (Math.abs(dv - rd) > 0.0041) { guide.set({ kind: 'warn', title: 'قطر را دوباره بخوان', html: 'عددی که برای قطر نوشتی با کولیس نمی‌خواند. صفر ورنیه و خط منطبق را دوباره نگاه کن و یادت باشد واحد جدول cm است.', dots, phase: 0 }); return; }
      const st = sim.status(), mark = rows[ni].h === 100 ? 'X' : 'A';
      const html = !st.dropped ? `قطر ثبت شد. ساچمه‌ی ${fa(ni + 1)} را رها کن؛ همین‌که از خط <b>${mark}</b> گذشت، کرونومتر را «شروع» و وقتی به $Y$ رسید «توقف» را بزن.`
        : st.running ? 'کرونومتر کار می‌کند. همین‌که ساچمه به $Y$ رسید «توقف» را بزن.' : `ساچمه در حال سقوط است؛ همین‌که از خط <b>${mark}</b> رد شد «شروع» را بزن.`;
      guide.set({ html, dots, phase: 1 });
    };
    return { upd };
  }

  const stat = (k, v, main) => UI.Stat({ label: k, value: v, main });
  const pctTxt = (p) => fmt(p, 1) + '٪';
  const temp = () => UI.Badge({ ok: false, text: 'نتیجه‌ی موقت؛ ردیف‌های بعدی را هم پر کن' });
  const caption = 'نقطه‌های قرمز داده‌های تو هستند و خط بهترین برازش است. شیب خط برابر $D^2t$ است که در فرمول $\\eta$ می‌نشیند.';

  const exp = {
    id: 'viscosity',
    title: 'ویسکوزیته (گرانروی) سیالات',
    minutes: 35,
    goal: 'محاسبه‌ی ضریب ویسکوزیته (گرانروی یا لزجت) گلیسرین.',
    tools: ['استوانه شیشه‌ای', 'گلیسرین', 'کرونومتر', 'ساچمه‌های فلزی با قطرهای مختلف', 'کولیس', 'متر', 'دماسنج'],
    theory: [
      { t: 'ویسکوزیته چیست؟', h: 'مقاومت سیالات در برابر جاری شدن را ویسکوزیته (گرانروی) گویند؛ به ساختار مولکولی و دمای سیال بستگی دارد. در سیالات غلیظ مثل عسل $\\eta$ بزرگ و در سیالات روان مثل آب $\\eta$ کوچک است.' },
      { t: 'یکای ویسکوزیته', h: 'در $\\text{M.K.S.}$ یکای $\\eta$ برابر $\\dfrac{N\\cdot s}{m^{2}}$ و در $\\text{C.G.S.}$ برابر $\\text{Poise}$ است: $$1\\;\\text{Poise}=1\\;\\frac{dyn\\cdot s}{cm^{2}}$$ دیمانسیون آن $ML^{-1}T^{-1}$ است.' },
      { t: 'قانون استوکس (تحلیل ابعادی)', h: 'نیروی مقاومت سیال را به‌صورت ${F_{fr}=k\\,\\eta^{x}r^{y}v^{z}}$ می‌گیریم: $$\\begin{gathered}MLT^{-2}=M^{x}L^{-x}T^{-x}\\,L^{y}\\,L^{z}T^{-z}\\\\[4pt] \\Rightarrow\\;x=y=z=1\\end{gathered}$$ استوکس در سال ۱۸۵۰ ثابت $k=6\\pi$ را یافت: $$F_{fr}=6\\pi\\eta r v$$' },
      { t: 'سرعت حد و رابطه‌ی $\\eta$', h: 'ساچمه‌ی کروی با چگالی $\\rho$ در سیالی با چگالی $\\rho\'$ تا جایی شتاب می‌گیرد که برآیند نیروها صفر شود و با سرعت ثابت (سرعت حد) $v=\\dfrac{h}{t}$ بیفتد: $$\\begin{gathered}6\\pi\\eta r v=(\\rho-\\rho\')\\tfrac43\\pi r^{3}g\\\\[6pt] \\Rightarrow\\;\\eta=\\frac{D^{2}\\,t\\,(\\rho-\\rho\')\\,g}{18\\,h}\\end{gathered}$$ که $D=2r$ قطر ساچمه است.' },
      { t: 'خواندن کولیس', h: 'قسمت ثابت، عدد اصلی (mm) و قسمت متحرک (ورنیه) رقم‌های بعدی را می‌دهد. اگر صفر ورنیه دقیقاً روی یک خط اصلی بود، همان عدد است؛ وگرنه از صفر ورنیه شروع کن و اولین خطی از ورنیه که روی یک خط اصلی منطبق شد، ارقام بعدی را نشان می‌دهد. دقت این کولیس ${0{,}05\\ \\text{mm}=0{,}005\\ \\text{cm}}$ است.' },
    ],

    progress: (s) => ({ a: [doneCount(s.A.rows), 2], b: [doneCount(s.B.rows), 6]}),

    init(s) {
      if (s.seed && s.A) {
        // داده‌های ذخیره‌شده‌ی قبلی پنج ردیف داشتند؛ ساچمه‌ی ششم اضافه می‌شود
        if (s.B.rows.length < 6) { s.B.rows.push({ D: '', h: 100, t: '' }); s.B.balls.push({ Dmm: 2.8 + (L.rng(s.seed + 6)() - 0.5) * 0.08, h: 100 }); }
        return;
      }
      s.seed = Math.floor(Math.random() * 1e9);
      const r = L.rng(s.seed);
      s.T = 22 + Math.round(r() * 10) / 2; // دمای محیط (°C)، با دقت ۰٫۵
      const big = 3 + (r() - 0.5) * 0.2;
      s.A = { rows: [100, 50].map((h) => ({ D: '', h, t: '' })), balls: [100, 50].map((h) => ({ Dmm: big, h })) };
      s.B = { rows: [1, 2, 3, 4, 5, 6].map(() => ({ D: '', h: 100, t: '' })), balls: [1.6, 1.85, 2.1, 2.35, 2.6, 2.8].map((d) => ({ Dmm: d + (r() - 0.5) * 0.12, h: 100 })), through0: true };
      s.res = {};
    },

    steps: [
      {
        id: 'a', title: 'سرعت حد', blurb: 'با دو ساچمه‌ی هم‌اندازه از دو فاصله‌ی مختلف بررسی می‌کنی که ساچمه به سرعت حد رسیده است یا نه.',
        render(host, { state: s, save }) {
          const guide = UI.Guide(), stats = UI.StatList(), ana = el('div');
          let sim, c;
          const tb = L.table({
            rows: s.A.rows,
            cols: [
              { h: '$D\\,(\\text{cm})$', key: 'D', kind: 'input', ph: '۰٫۳۰۰' },
              { h: '$h\\,(\\text{cm})$', key: 'h', kind: 'fixed' },
              { h: '$t\\,(\\text{s})$', key: 't', kind: 'input' },
              { h: '$v=\\frac{h}{t}$', key: 'v', kind: 'calc', d: 2, calc: ({ row }) => row.h / row.t },
            ],
            onChange(api, user) {
              if (user) save();
              c && c.upd();
              if (doneCount(s.A.rows) < 2) { ana.replaceChildren(); return; }
              const [v1, v2] = api.values('v'), diff = (Math.abs(v1 - v2) / Math.max(v1, v2)) * 100;
              s.res.A = { v1, v2, diff };
              stats.replaceChildren(
                stat('سرعت ساچمه‌ی اول $(h=100\\,\\text{cm})$', fmt(v1, 2) + ' cm/s'), stat('سرعت ساچمه‌ی دوم $(h=50\\,\\text{cm})$', fmt(v2, 2) + ' cm/s'),
                stat('اختلاف دو سرعت', pctTxt(diff), true),
                el('div', {}, UI.Badge({ ok: diff <= 5, text: diff <= 5 ? 'سرعت‌ها تقریباً یکسان‌اند؛ پس ساچمه در $X$ به سرعت حد رسیده است' : 'سرعت‌ها فرق دارند؛ اندازه‌گیری را تکرار کن' })));
              if (!ana.firstChild) ana.append(UI.Panel({ title: 'نتیجه', icon: 'chart', cls: 'mt-5 animate-reveal', children: stats }));
            },
          });
          sim = viscSim({ state: s, mode: 'A', rows: s.A.rows, save, onChange: () => c.upd(), onReading: (l) => { c.upd(); tb.focus(l.row, 't'); } });
          c = controller({ guide, tb, rows: s.A.rows, sim, total: 2, doneHint: 'سرعت دو ساچمه را مقایسه کن (پایین صفحه). اگر یکسان بودند، در قسمت بعد با ساچمه‌های کوچک‌تر $\\eta$ را حساب می‌کنیم.', next: { label: 'قسمت ب ←', href: '#/viscosity/b' } });
          c.upd();
          host.append(guide.el, UI.Workspace(sim.el, UI.Notebook(tb, '$v=\\dfrac{h}{t}$ ؛ ساچمه‌ی دوم هم‌اندازه‌ی اولی است، پس همان قطر را بنویس.')), ana);
        },
      },
      {
        id: 'b', title: 'محاسبه‌ی η', blurb: 'قطر و زمان سقوط شش ساچمه‌ی کوچک‌تر را اندازه می‌گیری و از شیب نمودار ضریب ویسکوزیته را می‌یابی.',
        render(host, { state: s, save }) {
          const guide = UI.Guide(), chart = el('div'), stats = UI.StatList(), ana = el('div');
          let sim, c, opt;
          const tb = L.table({
            rows: s.B.rows,
            cols: [
              { h: '$D\\,(\\text{cm})$', key: 'D', kind: 'input', ph: '۰٫۲۰۰' },
              { h: '$t\\,(\\text{s})$', key: 't', kind: 'input' },
              { h: '$D^{2}\\,(\\text{cm}^{2})$', key: 'D2', kind: 'calc', d: 4, calc: ({ row }) => row.D * row.D },
              { h: '$\\frac1t$', key: 'it', kind: 'calc', d: 4, calc: ({ row }) => 1 / row.t },
              { h: '$\\eta\\,(\\text{Poise})$', key: 'eta', kind: 'calc', d: 2, calc: ({ row }) => (row.D * row.D * row.t * (RHO - RHOP) * G) / (18 * 100) },
              { h: '$|\\eta-\\bar\\eta|$', key: 'de', kind: 'calc', d: 2, calc: ({ row, col }) => Math.abs(row.eta - mean(col('eta'))) },
            ],
            onChange(api, user) {
              if (user) save();
              c && c.upd();
              const n = doneCount(s.B.rows);
              if (n < 2) { ana.replaceChildren(); return; }
              const it = api.values('it'), D2 = api.values('D2');
              const fit = s.B.through0 ? origin(it, D2) : linreg(it, D2);
              L.chart(chart, { xs: it, ys: D2, xl: '1/t (s⁻¹)', yl: 'D² (cm²)', fit });
              const eta = fit ? (fit.a * (RHO - RHOP) * G) / (18 * 100) : NaN, de = mean(api.values('de')), pct = (de / eta) * 100;
              s.res.B = { S: fit ? fit.a : NaN, eta, etaBar: mean(api.values('eta')), de, pct };
              stats.replaceChildren(
                stat('شیب خط $D^{2}t$', fit ? fmt(fit.a, 3) : '—'),
                stat('ویسکوزیته $\\eta\\;(\\text{Poise})$', fmt(eta, 2), true),
                stat('$\\bar\\eta$', fmt(s.res.B.etaBar, 2)),
                stat('$\\Delta\\eta=\\overline{|\\eta-\\bar\\eta|}$', fmt(de, 2)),
                stat('خطای نسبی $\\tfrac{\\Delta\\eta}{\\eta}\\times100$', pctTxt(pct)),
                el('div', {}, n >= 6 ? UI.Badge({ ok: pct <= 10, text: pct <= 10 ? 'خطا در محدوده‌ی قابل قبول (کمتر از ۱۰٪)' : 'خطا بیش از ۱۰٪ است؛ بهتر است تکرار کنی' }) : temp()));
              if (!ana.firstChild) ana.append(UI.AnalysisCard({ title: 'تحلیل: نمودار $D^{2}$ بر حسب $\\frac1t$', caption, option: opt, chart, stats }));
            },
          });
          opt = UI.Toggle({ label: 'خط برازش از مبدأ بگذرد (اگر $\\tfrac1t=0$ باشد، $D^{2}$ هم صفر است)', checked: s.B.through0, onChange: (v) => { s.B.through0 = v; save(); tb.refresh(true); } });
          sim = viscSim({ state: s, mode: 'B', rows: s.B.rows, save, onChange: () => c.upd(), onReading: (l) => { c.upd(); tb.focus(l.row, 't'); } });
          c = controller({ guide, tb, rows: s.B.rows, sim, total: 6, doneHint: 'هر شش ساچمه اندازه‌گیری شد. نمودار و $\\eta$ را پایین ببین، بعد از صفحه‌ی خروجی، داده‌ها را ذخیره کن.', next: { label: 'خروجی داده‌ها ←', href: '#/viscosity/report' } });
          c.upd();
          const spec = (k, v) => el('div', { class: 'rounded-xl bg-sunk px-3 py-2' }, el('div', { class: 'text-xs text-mute', html: k }), el('b', { class: 'tabular-nums' }, v));
          const specs = UI.Panel({ title: 'مشخصات', icon: 'flask', cls: 'mb-5', children: el('div', { class: 'grid grid-cols-2 gap-2 sm:grid-cols-5' },
            spec('چگالی ساچمه $\\rho$', fa(RHO) .replace('.', '٫') + ' g/cm³'), spec('چگالی گلیسرین $\\rho\'$', fa(RHOP).replace('.', '٫') + ' g/cm³'),
            spec('فاصله‌ی $XY=h$', '۱۰۰ cm'), spec('دمای محیط (دماسنج)', fa(s.T).replace('.', '٫') + ' °C'), spec('$g$ تهران', fa(G) + ' cm/s²')) });
          specs.dataset.info = '';
          host.append(specs, guide.el, UI.Workspace(sim.el, UI.Notebook(tb, '$\\eta=\\dfrac{D^{2}t\\,(\\rho-\\rho\')\\,g}{18h}$')), ana);
        },
      },
      K.exportStep('viscosity', [
        'رابطه‌ی قطر ساچمه‌ها و زمان سقوط آن‌ها چگونه است؟',
        'نیروی مقاومت هوا موقع بارش باران، چه تأثیری بر قطرات باران دارد؟',
        'رابطه‌ی دما و ضریب ویسکوزیته‌ی گلیسرین چگونه است؟',
      ]),
    ],
  };

  (window.EXPERIMENTS = window.EXPERIMENTS || {}).viscosity = exp;
})();
