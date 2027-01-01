/* آزمایش اصطکاک: ضریب جنبشی (سطح افقی و شیبدار) و ضریب ایستایی */
(function () {
  const { el, fmt, mean, origin } = L;
  const fa = L.toFa;
  const rad = (a) => (a * Math.PI) / 180;
  const LOADS = [0, 50, 100, 150];
  const PLATE = ['صفحه‌ی اول (چوبی)', 'صفحه‌ی دوم (نمدی)'];
  const need = (s, plate, load, angle) => (s.plates[plate].mass + load) * (Math.sin(rad(angle)) + s.plates[plate].mk * Math.cos(rad(angle)));

  /* سطح + صفحه + قرقره + کفه */
  function scene(angle, base = angle ? 270 : 150) {
    const svg = K.svg(640, 340, 'سطح، صفحه، قرقره و کفه');
    const P = { x: 60, y: base }, len = 440, c = Math.cos(rad(angle)), sn = Math.sin(rad(angle));
    const E = { x: P.x + len * c, y: P.y - len * sn };
    const block = K.s('g'), pan = K.s('g'), rope = K.s('g'), loadT = K.t(0, 0, '', { 'font-size': 12, class: 'fill-ink' });
    svg.append(
      K.line(20, 320, 620, 320, 'stroke-line', 2), K.line(P.x, P.y, E.x, E.y, 'stroke-mute', 8),
      K.line(P.x + 10, P.y, P.x + 10, 320), K.line(E.x - 14, E.y + 4, E.x - 14, 320), K.s('circle', { cx: E.x + 8, cy: E.y - 12, r: 14, class: 'fill-sunk stroke-mute', 'stroke-width': 2 }),
      rope, block, pan);
    if (angle) svg.append(K.t(P.x + 70, P.y - 6, `α = ${fa(angle)}°`, { class: 'fill-brand-strong' }));
    return {
      svg,
      draw({ pos = 0, drop = 0, load = 0, m = null, plate = 0 }) {
        const d = 110 + pos;
        block.setAttribute('transform', `translate(${P.x + d * c},${P.y - d * sn}) rotate(${-angle})`);
        loadT.textContent = load ? `${fa(load)} g` : '';
        loadT.setAttribute('y', -46);
        block.replaceChildren(K.rect(-42, -26, 84, 22, plate ? 'fill-brand-soft stroke-brand' : 'fill-warn/30 stroke-warn'));
        if (load) block.append(K.rect(-22, -42, 44, 16, 'fill-mute/40 stroke-mute'), loadT);
        rope.replaceChildren();
        pan.replaceChildren();
        if (m == null) return;
        const bx = P.x + (d + 42) * c - 15 * sn, by = P.y - (d + 42) * sn - 15 * c;
        const px = E.x + 22, py = E.y + 50 + drop;
        rope.append(K.line(bx, by, E.x + 2, E.y - 26, 'stroke-ink', 1.2), K.line(px, E.y - 12, px, py, 'stroke-ink', 1.2));
        pan.append(K.line(px, py, px - 24, py + 20, 'stroke-ink', 1), K.line(px, py, px + 24, py + 20, 'stroke-ink', 1),
          K.rect(px - 28, py + 20, 56, 7, 'fill-mute'), K.rect(px - 16, py + 20 - Math.min(18, m / 14), 32, Math.min(18, m / 14), 'fill-mute/50'),
          K.t(px, py + 44, `${fa(m)} g`, { class: 'fill-ink', 'font-size': 14 }));
      },
    };
  }

  /* کشیدن با کفه: وزنه اضافه کن و ضربه بزن تا صفحه آرام و یکنواخت حرکت کند */
  const pullSim = (plateOf, angle) => ({ state: s, rows, changed, found }) => {
    let i = 0, m = 0, busy = false;
    const run = K.runner();
    const sc = scene(angle);
    const note = K.note(), head = el('p', { class: 'mb-2 text-sm font-semibold' });
    const draw = (extra) => sc.draw(Object.assign({ load: rows[i].load, m, plate: plateOf }, extra));
    const add = (d) => { if (busy) return; m = Math.max(10, m + d); draw(); note.textContent = 'حالا ضربه‌ی ملایم بزن.'; };
    const tap = () => {
      if (busy) return;
      const thr = need(s, plateOf, rows[i].load, angle), ex = m - thr;
      // روی شیب، اگر کفه خیلی سبک باشد صفحه به پایین می‌لغزد
      const M = s.plates[plateOf].mass + rows[i].load;
      if (m < M * (Math.sin(rad(angle)) - s.plates[plateOf].mk * Math.cos(rad(angle)))) {
        busy = true;
        run.anim(900, sc.svg, (f) => draw({ pos: -40 * f * f, drop: -40 * f * f }), () => { busy = false; note.textContent = 'صفحه به پایینِ سطح لغزید! کفه خیلی سبک است؛ وزنه اضافه کن.'; draw(); });
        return;
      }
      if (ex < 0) { note.textContent = 'صفحه حرکت نکرد؛ کمی وزنه اضافه کن.'; return; }
      busy = true;
      const fast = ex > 3;
      run.anim(fast ? 500 : 1800, sc.svg, (f) => draw({ pos: 70 * (fast ? f * f : f), drop: 70 * (fast ? f * f : f) }), () => {
        busy = false;
        if (fast) note.textContent = 'صفحه شتاب گرفت! وزنه زیاد است؛ کمی کم کن.';
        else { found[i] = m; note.textContent = 'صفحه با سرعت کم و تقریباً ثابت حرکت کرد. همین وزنه درست است.'; changed(); }
        draw();
      });
    };
    return {
      el: el('div', {}, head, sc.svg,
        el('div', { class: 'mt-2 flex flex-wrap justify-center gap-2 [direction:ltr]' }, [-50, -10, -1, 1, 10, 50].map((d) => K.btn((d > 0 ? '+' : '−') + fa(Math.abs(d)) + ' g', () => add(d), d > 0 ? 'soft' : 'ghost'))),
        el('div', { class: 'mt-2 flex justify-center' }, K.btn('ضربه‌ی ملایم به سطح', tap, 'primary')), note),
      show(k) {
        run.cancel(); i = k; m = 10; busy = false;
        head.textContent = `${PLATE[plateOf]} — جرم صفحه ${fa(s.plates[plateOf].mass)} g ، بار ${fa(rows[i].load)} g ، کفه‌ی خالی ۱۰ g`;
        note.textContent = found[i] ? `این ردیف را با m = ${fa(found[i])} g اندازه گرفته‌ای.` : 'وزنه اضافه کن و ضربه بزن تا صفحه آرام حرکت کند.';
        if (found[i]) m = found[i];
        draw();
      },
      expected: (k) => ({ M: s.plates[plateOf].mass + rows[k].load, m: found[k] ?? null }),
      hint: (k) => `$M$ = جرم صفحه + بار (${fa(rows[k].load)} g). سپس وزنه‌های کفه را کم‌کم زیاد کن و ضربه بزن تا صفحه <b>با سرعت کم و ثابت</b> حرکت کند.`,
    };
  };

  /* زاویه‌ی حد سکون */
  const tiltSim = ({ state: s, changed, found }) => {
    let i = 0, a = 0, busy = false;
    const run = K.runner();
    const host = el('div'), note = K.note(), head = el('p', { class: 'mb-2 text-sm font-semibold' });
    const limit = (k) => Math.round((Math.atan(s.plates[k].ms) * 180) / Math.PI * 2) / 2;
    const draw = (pos = 0) => { const sc = scene(a, 270); sc.draw({ plate: i, pos }); host.replaceChildren(sc.svg); };
    const tilt = (d) => {
      if (busy) return;
      a = Math.min(45, Math.max(0, a + d));
      draw();
      if (a < limit(i)) { note.textContent = `زاویه ${fa(a)}° — صفحه هنوز ساکن است.`; return; }
      busy = true; a = limit(i); found[i] = a;
      run.anim(700, host, (f) => draw(-60 * f * f), () => { busy = false; note.textContent = `صفحه در زاویه‌ی ${fa(a).replace('.', '٫')}° شروع به حرکت کرد (زاویه‌ی حد سکون).`; changed(); });
    };
    return {
      el: el('div', {}, head, host,
        el('div', { class: 'mt-2 flex flex-wrap justify-center gap-2' }, K.btn('شیب +۵°', () => tilt(5)), K.btn('شیب +۱°', () => tilt(1)), K.btn('شیب +۰٫۵°', () => tilt(0.5)), K.btn('افقی کردن سطح', () => { if (busy) return; a = 0; draw(); note.textContent = ''; }, 'ghost')), note),
      show(k) { run.cancel(); i = k; a = found[k] ?? 0; busy = false; head.textContent = `${PLATE[k]} — بدون کفه`; note.textContent = found[k] ? 'زاویه‌ی حد سکون این صفحه را قبلاً پیدا کرده‌ای.' : 'سطح را کم‌کم شیب بده.'; draw(); },
      expected: (k) => ({ alpha: found[k] ?? null }),
      hint: () => 'سطح را <b>به‌تدریج</b> شیب بده تا صفحه خودبه‌خود شروع به حرکت کند. نزدیک لحظه‌ی حرکت قدم‌های کوچک‌تر بردار.',
    };
  };

  const mCols = [
    { h: 'بار $(\\text{g})$', key: 'load', kind: 'fixed' },
    { h: '$M\\,(\\text{g})$', key: 'M', kind: 'input', tol: 0.5 },
    { h: '$m\\,(\\text{g})$', key: 'm', kind: 'input', tol: 0.5 },
  ];
  const flat = (id, plate) => ({
    id, title: `سطح افقی، ${PLATE[plate].split(' (')[0]}`, rowLabel: 'بار:', pill: (r) => fa(r.load),
    blurb: 'با چهار بار مختلف، وزنه‌ی لازم برای حرکت یکنواخت را پیدا می‌کنی و از شیب نمودار، ضریب جنبشی را می‌یابی.',
    rows: LOADS.map((load) => ({ load })), sim: pullSim(plate, 0),
    cols: [...mCols, { h: '$\\mu_k=\\frac{m}{M}$', key: 'mu', kind: 'calc', calc: ({ row }) => row.m / row.M }, K.devCol('mu', '$|\\mu_k-\\bar\\mu_k|$')],
    formula: '$\\mu_k=\\dfrac{m}{M}$ ؛ $m$ جرم کفه و وزنه‌ها و $M$ جرم صفحه و بار است.',
    anaTitle: 'تحلیل: نمودار $m$ بر حسب $M$', anaCaption: 'شیب خط برازش همان ضریب اصطکاک جنبشی $\\mu_k$ است.',
    analyze({ api, complete }) {
      const M = api.values('M'), m = api.values('m'), fit = origin(M, m), mu = fit.a, dm = mean(api.values('dev_mu')), pct = (dm / mean(api.values('mu'))) * 100;
      return {
        res: { mu, pct },
        chart: { xs: M, ys: m, xl: 'M (g)', yl: 'm (g)', fit },
        stats: [K.stat('ضریب اصطکاک جنبشی $\\mu_k$ (شیب)', fmt(mu, 3), true), K.stat('$\\Delta\\mu_k=\\overline{|\\mu_k-\\bar\\mu_k|}$', fmt(dm, 3)), K.stat('درصد خطای نسبی', K.pct(pct)), K.verdict(pct, complete)],
      };
    },
  });

  K.define({
    id: 'friction', title: 'اصطکاک', minutes: 40,
    goal: 'محاسبه‌ی ضریب اصطکاک بین صفحات و سطح در حالت‌های مختلف.',
    tools: ['سطح شیبدار با شیب قابل تغییر', 'صفحات با جنس مختلف', 'کفه', 'قرقره', 'دستگاه لرزاننده', 'وزنه‌های مختلف'],
    theory: [
      { t: 'اصطکاک ایستایی و جنبشی', h: '$$\\begin{gathered}f_s\\le\\mu_s N,\\qquad f_{s,max}=\\mu_s N\\\\[4pt] f_k=\\mu_k N\\end{gathered}$$ $\\mu_s$ و $\\mu_k$ بدون بعدند و معمولاً $\\mu_s>\\mu_k$. ضریب اصطکاک به جنس سطوح، صیقلی بودن، لایه‌های سطحی، دما و آلودگی بستگی دارد.' },
      { t: 'سطح افقی', h: 'اگر جسم با سرعت ثابت حرکت کند: $mg=f_k=\\mu_kMg$ پس $$\\mu_k=\\frac{m}{M}$$' },
      { t: 'سطح شیبدار', h: 'با سرعت ثابت به طرف قرقره: $mg=\\mu_kMg\\cos\\alpha+Mg\\sin\\alpha$ پس $$\\mu_k=\\frac{m/M-\\sin\\alpha}{\\cos\\alpha}$$' },
      { t: 'زاویه‌ی حد سکون', h: 'زاویه‌ای که جسم در آن خودبه‌خود شروع به حرکت می‌کند: $Mg\\sin\\alpha=\\mu_sMg\\cos\\alpha$ پس $$\\mu_s=\\tan\\alpha$$' },
      { t: 'چرا ضربه می‌زنیم؟', h: 'چون $f_k\\lt f_{s,max}$ است، ضربه‌ی ملایم (یا لرزاننده) کمک می‌کند جسم زودتر بر $f_{s,max}$ غلبه کند و حرکت شروع شود.' },
    ],
    setup(s, r) {
      s.plates = [{ mass: 120, mk: 0.27 + r() * 0.08, ms: 0 }, { mass: 100, mk: 0.42 + r() * 0.08, ms: 0 }];
      s.plates.forEach((p) => { p.ms = p.mk * (1.2 + r() * 0.1); });
    },
    parts: [
      flat('a', 0),
      flat('a2', 1),
      {
        id: 'b', title: 'سطح شیبدار ۳۰°', rowLabel: 'بار:', pill: (r) => fa(r.load),
        blurb: 'زاویه‌ی سطح ۳۰ درجه است؛ همان آزمایش را تکرار می‌کنی و $\\mu_k$ را بدون نمودار از رابطه‌اش می‌یابی.',
        rows: LOADS.map((load) => ({ load })), sim: pullSim(0, 30),
        cols: [...mCols, { h: '$\\mu_k$', key: 'mu', kind: 'calc', calc: ({ row }) => (row.m / row.M - 0.5) / Math.cos(rad(30)) }, K.devCol('mu', '$|\\mu_k-\\bar\\mu_k|$')],
        formula: '$\\mu_k=\\dfrac{m/M-\\sin30^\\circ}{\\cos30^\\circ}$',
        analyze({ api, complete }) {
          const mu = mean(api.values('mu')), dm = mean(api.values('dev_mu')), pct = (dm / mu) * 100;
          return { res: { mu, pct }, stats: [K.stat('میانگین $\\mu_k$ روی سطح شیبدار', fmt(mu, 3), true), K.stat('$\\Delta\\mu_k$', fmt(dm, 3)), K.stat('درصد خطای نسبی', K.pct(pct)), K.verdict(pct, complete)] };
        },
      },
      {
        id: 'c', title: 'اصطکاک ایستایی', rowLabel: 'صفحه:', pill: (r) => fa(r.n), min: 1,
        blurb: 'کفه را جدا می‌کنی، سطح را کم‌کم شیب می‌دهی و زاویه‌ی حد سکون هر صفحه را می‌خوانی.',
        rows: [{ n: 1 }, { n: 2 }], sim: tiltSim,
        cols: [
          { h: 'صفحه', key: 'n', kind: 'fixed' },
          { h: '$\\alpha\\,(^\\circ)$', key: 'alpha', kind: 'input', tol: 0.1 },
          { h: '$\\mu_s=\\tan\\alpha$', key: 'mus', kind: 'calc', calc: ({ row }) => Math.tan(rad(row.alpha)) },
        ],
        formula: '$\\mu_s=\\tan\\alpha$',
        analyze({ api, state: s }) {
          const mus = api.values('mus');
          const cmp = [s.res.a, s.res.a2].map((a, k) => {
            if (!Number.isFinite(mus[k])) return null;
            const stat = K.stat(`${PLATE[k]}: $\\mu_s$ / $\\mu_k$`, `${fmt(mus[k], 3)} / ${fmt(a && a.mu, 3)}`);
            return el('div', {}, stat, a ? UI.Badge({ ok: mus[k] > a.mu, text: mus[k] > a.mu ? 'بله، μs > μk' : 'خیر؛ اندازه‌گیری را تکرار کن' }) : UI.Badge({ ok: false, text: 'برای مقایسه، بخش سطح افقی را کامل کن' }));
          });
          return { res: { mus }, stats: cmp.filter(Boolean) };
        },
        anaTitle: 'آیا $\\mu_s>\\mu_k$ است؟',
      },
    ],
    questions: [
      'با توجه به نتایج قسمت (الف)، آیا ضریب اصطکاک به نیروی عمودی بستگی دارد؟ نیروی اصطکاک چطور؟',
      'در مرحله‌ی (ب) اگر زاویه‌ی دیگری به‌جای ۳۰ درجه بگذاریم، ضریب و نیروی اصطکاک تغییر می‌کنند؟',
      'اگر صفحه را نصف کنیم (جرم و سطح تماس نصف شود)، ضریب و نیروی اصطکاک تغییر می‌کنند؟',
    ],
  });
})();
