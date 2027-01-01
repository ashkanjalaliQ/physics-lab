/* آزمایش ۱: حرکت پرتابی — نسخه‌ی راهنمادار با دست‌ورزی مستقیم */
(function () {
  const { el, fmt, parse, mean, mad, linreg, origin } = L;
  const G = 978; // cm/s²، تهران
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); kids.forEach((c) => e.append(c)); return e; };
  const text = (attrs, s) => { const t = svgEl('text', attrs); t.textContent = s; return t; };
  const defs = () => { const g = svgEl('radialGradient', { id: 'ballg', cx: '.35', cy: '.3', r: '.8' }); g.append(svgEl('stop', { offset: 0, 'stop-color': '#f9fafb' }), svgEl('stop', { offset: 1, 'stop-color': '#6b7280' })); return svgEl('defs', {}, g); };
  const clientToSvg = (svg, ev) => { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
  const nearest = (v, list) => list.reduce((b, c) => (Math.abs(c - v) < Math.abs(b - v) ? c : b), list[0]);
  const filled = (rows, k) => rows.filter((r) => Number.isFinite(parse(r[k]))).length;
  const nextIdx = (rows, k) => rows.findIndex((r) => !Number.isFinite(parse(r[k])));
  const fa = L.toFa;

  /* کنترل‌کننده‌ی مشترک: تصمیم می‌گیرد راهنما چه بگوید و کدام ردیف دفترچه فعال باشد.
     phase: ۰ تنظیم، ۱ اجرا، ۲ ثبت در جدول */
  function controller({ guide, tb, rows, key, total, ready, moveHint, releaseHint, readingHint, getLast, tol, doneHint, next, tfmt }) {
    const upd = () => {
      const ni = nextIdx(rows, key), done = filled(rows, key), last = getLast(), dots = [done, total];
      if (last) {
        const v = parse(rows[last.row][key]);
        if (!Number.isFinite(v)) { tb.mark(last.row); guide.set({ html: readingHint(last), dots, phase: 2 }); return; }
        if (Math.abs(v - last.value) > tol) {
          tb.mark(last.row);
          guide.set({ kind: 'warn', title: 'یک بار دیگر نگاه کن', html: `عددی که نوشتی با مقدار نمایش‌داده‌شده (<b>${tfmt(last.value)}</b>) فرق دارد. اگر اشتباه تایپ کرده‌ای، اصلاحش کن.`, dots, phase: 2 });
          return;
        }
      }
      if (ni < 0) { tb.mark(-1); guide.set({ kind: 'ok', title: 'آفرین!', html: doneHint, dots, cta: next }); return; }
      tb.mark(ni);
      const rdy = ready(rows[ni]);
      guide.set({ html: rdy ? releaseHint(rows[ni]) : moveHint(rows[ni]), dots, phase: rdy ? 1 : 0 });
    };
    return { upd };
  }

  /* ---------- شبیه‌سازی سطح شیبدار ---------- */
  function inclineSim({ state: s, save, fixedX, onMove, onReading }) {
    const th = (s.theta * Math.PI) / 180, cs = Math.cos(th), sn = Math.sin(th);
    const B = { x: 710, y: 235 }, pxcm = 7.3, R = 9;
    const dir = { x: -cs, y: -sn }, n = { x: sn, y: -cs };
    const surf = (v) => ({ x: B.x + dir.x * v * pxcm, y: B.y + dir.y * v * pxcm });
    const top = surf(82), HOLES = [30, 40, 50, 60, 70];
    let X = fixedX || 30, busy = false, last = null, dragging = false;

    const svg = svgEl('svg', { viewBox: '0 0 800 280', class: 'block h-auto w-full [direction:ltr]', role: 'img', 'aria-label': 'سطح شیبدار با دو حسگر' }, defs());
    svg.append(
      svgEl('polygon', { points: `${top.x},${top.y} ${B.x},${B.y} ${top.x},${B.y}`, class: 'fill-sunk' }),
      svgEl('line', { x1: top.x, y1: top.y, x2: B.x, y2: B.y, class: 'stroke-mute', 'stroke-width': 3, 'stroke-linecap': 'round' }),
      svgEl('line', { x1: top.x - 30, y1: B.y, x2: B.x + 50, y2: B.y, class: 'stroke-mute', 'stroke-width': 2 }));

    const holeEls = {};
    HOLES.forEach((v) => {
      const p = surf(v), g = svgEl('g', { style: fixedX ? '' : 'cursor:pointer' });
      const dot = svgEl('circle', { cx: p.x, cy: p.y, r: 3.5, class: 'fill-mute' });
      g.append(svgEl('circle', { cx: p.x, cy: p.y, r: 16, fill: 'transparent' }), dot,
        text({ x: p.x - n.x * 24, y: p.y - n.y * 24 + 4, 'text-anchor': 'middle', 'font-size': 13, class: 'fill-mute' }, fa(v)));
      if (!fixedX) g.addEventListener('click', () => { if (!busy) moveTo(v); });
      holeEls[v] = dot; svg.append(g);
    });
    svg.append(text({ x: B.x, y: B.y + 24, 'font-size': 12, class: 'fill-mute', 'text-anchor': 'middle' }, 'اعداد: فاصله از B (cm)'));

    const led = (c) => svgEl('circle', { cx: 0, cy: -48, r: 5, class: `fill-line ${c.stroke}`, 'stroke-width': 1.5 });
    const post = (c, label, grab) => {
      const l = led(c);
      const g = svgEl('g', { class: grab ? 'cursor-grab active:cursor-grabbing' : '', tabindex: grab ? 0 : -1, role: grab ? 'slider' : null, 'aria-label': grab ? 'حسگر A' : null },
        svgEl('rect', { x: -18, y: -62, width: 36, height: 70, fill: 'transparent' }), svgEl('rect', { x: -3.5, y: -42, width: 7, height: 42, rx: 2, class: c.fill }), l,
        text({ y: -68, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, class: c.fill }, label));
      g.led = l; return g;
    };
    const sA = post({ fill: 'fill-brand', stroke: 'stroke-brand' }, 'A', !fixedX), sB = post({ fill: 'fill-bad', stroke: 'stroke-bad' }, 'B', false);
    const place = (g, v) => { const p = surf(v); g.setAttribute('transform', `translate(${p.x},${p.y})`); };
    place(sB, 0); svg.append(sA, sB);
    if (!fixedX) svg.append(text({ x: 400, y: 30, 'font-size': 15, class: 'fill-brand-strong', 'text-anchor': 'middle' }, 'حسگر A را بکش یا روی یک سوراخ بزن'));

    const spoke = svgEl('line', { x1: 0, y1: 0, x2: R - 1.5, y2: 0, class: 'stroke-ink', 'stroke-width': 1.6 });
    const ball = svgEl('g', { style: 'cursor:pointer' }, svgEl('circle', { r: R, fill: 'url(#ballg)', class: 'stroke-ink', 'stroke-width': 1.4 }), spoke);
    svg.append(ball);
    const setBall = (v, roll) => { const p = surf(v); ball.setAttribute('transform', `translate(${p.x + n.x * R},${p.y + n.y * R}) rotate(${((roll || 0) / R) * 57.2958})`); };
    const lit = (g, on, c) => { g.led.setAttribute('class', on ? 'fill-bad stroke-bad drop-shadow-[0_0_5px_rgb(var(--bad))]' : `fill-line ${c}`); };
    const paint = () => HOLES.forEach((v) => { holeEls[v].setAttribute('r', v === X ? 6.5 : 3.5); holeEls[v].setAttribute('class', v === X ? 'fill-brand' : 'fill-mute'); });

    const lcd = UI.Lcd();
    const btn = UI.Button({ label: 'رها کردن گلوله', icon: 'play' });
    const sync = () => { place(sA, X); setBall(X); paint(); };
    function moveTo(v) { if (v === X) return; X = v; last = null; lcd.set('0.000'); sync(); onMove && onMove(X); }
    sync();

    if (!fixedX) {
      sA.addEventListener('pointerdown', (e) => { if (busy) return; dragging = true; sA.setPointerCapture(e.pointerId); });
      sA.addEventListener('pointermove', (e) => { if (!dragging) return; const q = clientToSvg(svg, e); moveTo(nearest(((q.x - B.x) * dir.x + (q.y - B.y) * dir.y) / pxcm, HOLES)); });
      sA.addEventListener('pointerup', () => { dragging = false; });
      sA.addEventListener('keydown', (e) => { if (busy) return; const i = HOLES.indexOf(X); if (e.key === 'ArrowUp' || e.key === 'ArrowRight') moveTo(HOLES[Math.min(4, i + 1)]); if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') moveTo(HOLES[Math.max(0, i - 1)]); });
    }

    function release() {
      if (busy) return;
      busy = true; btn.disabled = true; last = null;
      s.n = (s.n || 0) + 1; save();
      const rr = L.rng(s.seed + s.n * 7919);
      const tIdeal = Math.sqrt((2 * X) / s.a), tMeas = Math.max(0.05, tIdeal + L.gauss(rr) * 0.005);
      const x0 = X; setBall(x0); lit(sA, true, 'stroke-brand'); lit(sB, false, 'stroke-bad'); lcd.set('0.000');
      const t0 = performance.now();
      (function frame(now) {
        const tau = (now - t0) / 1000;
        if (tau >= tIdeal) {
          setBall(0, x0 * pxcm); lit(sA, false, 'stroke-brand'); lit(sB, true, 'stroke-bad'); lcd.set(tMeas.toFixed(3));
          busy = false; btn.disabled = false; last = { X: x0, value: Math.round(tMeas * 1000) / 1000 };
          onReading && onReading(last); return;
        }
        const d = 0.5 * s.a * tau * tau;
        setBall(x0 - d, d * pxcm); lcd.set(Math.min(tau, tMeas).toFixed(3));
        if (d > 1.5) lit(sA, false, 'stroke-brand');
        requestAnimationFrame(frame);
      })(t0);
    }
    btn.addEventListener('click', release); ball.addEventListener('click', release);

    const root = UI.Bench({ controls: [btn, UI.Spacer(), lcd.el], children: svg });
    return { el: root, X: () => X, last: () => last };
  }

  /* ---------- شبیه‌سازی پرتاب ---------- */
  function launchSim({ state: s, save, onMove, onReading }) {
    const SC = 8, P = { x: 70, y: 56 }, BR = 6, RS = 18, R0 = 20, YS = [10, 15, 20, 25, 30];
    let Y = 10, busy = false, last = null, dragging = false;
    const ty = () => P.y + Y * SC + BR;
    const TOP = { x: 10, y: P.y - 23 }, FOOT = { x: 31, y: P.y }; // مسیر غلتیدن روی سطح
    const side = svgEl('svg', { viewBox: '0 0 520 320', class: 'block h-auto w-full [direction:ltr]', role: 'img', 'aria-label': 'پرتاب افقی از لبه سطح شیبدار' });
    const ruler = svgEl('svg', { viewBox: '0 0 760 92', class: 'block h-auto w-full cursor-crosshair touch-none [direction:ltr]', role: 'img', 'aria-label': 'خط‌کش و کاغذ کاربنی' });
    const ball = svgEl('circle', { r: BR, fill: 'url(#ballg)', class: 'stroke-ink', 'stroke-width': 1.4, style: 'cursor:pointer' });
    const path = svgEl('path', { fill: 'none', class: 'stroke-brand', 'stroke-dasharray': '4 4', 'stroke-width': 1.8 });
    const tableG = svgEl('g', { class: 'cursor-grab active:cursor-grabbing', tabindex: 0, role: 'slider', 'aria-label': 'ارتفاع میز' });
    const yOf = (xx, V0) => ((G * xx * xx) / (2 * V0 * V0)) * SC;

    function drawSide() {
      const t = ty();
      side.setAttribute('viewBox', `0 0 520 ${P.y + 30 * SC + BR + 34}`);
      side.replaceChildren(defs(),
        svgEl('polygon', { points: `0,${P.y - 28} 30,${P.y + BR} ${P.x},${P.y + BR} ${P.x},${t} 0,${t}`, class: 'fill-sunk' }),
        svgEl('polyline', { points: `0,${P.y - 28} 30,${P.y + BR} ${P.x},${P.y + BR}`, fill: 'none', class: 'stroke-mute', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
      YS.forEach((v) => {
        const yy = P.y + v * SC + BR, on = v === Y;
        const g = svgEl('g', { style: 'cursor:pointer' }, svgEl('rect', { x: P.x - 8, y: yy - 10, width: 64, height: 20, fill: 'transparent' }),
          svgEl('line', { x1: P.x, x2: P.x + (on ? 14 : 8), y1: yy, y2: yy, class: on ? 'stroke-brand' : 'stroke-mute', 'stroke-width': on ? 2.5 : 1.5 }),
          text({ x: P.x + 22, y: yy + 4, 'font-size': 12, class: on ? 'fill-brand-strong' : 'fill-mute', opacity: on ? 0 : 1 }, fa(v))); // عدد ارتفاع فعلی کنار «y =» نوشته می‌شود
        g.addEventListener('click', () => { if (!busy) setY(v); });
        side.append(g);
      });
      side.append(svgEl('line', { x1: P.x + 6, y1: P.y, x2: P.x + 6, y2: P.y + Y * SC, class: 'stroke-brand', 'stroke-dasharray': '3 3' }),
        text({ x: P.x + 84, y: P.y + (Y * SC) / 2 + 5, 'font-size': 15, 'font-style': 'italic', class: 'fill-brand-strong' }, 'y = ' + fa(Y) + ' cm'));
      tableG.replaceChildren(
        svgEl('rect', { x: 0, y: t - 12, width: 520, height: 24, fill: 'transparent' }),
        svgEl('rect', { x: 0, y: t, width: 520, height: 24, class: 'fill-sunk', opacity: .7 }),
        svgEl('line', { x1: 0, y1: t, x2: 520, y2: t, class: 'stroke-mute', 'stroke-width': 2.5 }),
        svgEl('rect', { x: 394, y: t - 10, width: 104, height: 20, rx: 10, class: 'fill-brand' }),
        text({ x: 446, y: t + 4, 'text-anchor': 'middle', 'font-size': 12, class: 'fill-onbrand' }, '↕ میز را بکش'));
      side.append(tableG, path, text({ x: 34, y: P.y - 30, 'font-size': 12, class: 'fill-mute' }, 'A (70 cm)'), ball);
      ball.setAttribute('cx', TOP.x); ball.setAttribute('cy', TOP.y); path.setAttribute('d', ''); // گلوله بالای سطح شیبدار است
    }
    function setY(v) { if (v === Y) return; Y = v; last = null; drawSide(); drawRuler(null); onMove && onMove(Y); }
    tableG.addEventListener('pointerdown', (e) => { if (busy) return; dragging = true; tableG.setPointerCapture(e.pointerId); });
    tableG.addEventListener('pointermove', (e) => { if (!dragging) return; const q = clientToSvg(side, e); setY(nearest((q.y - P.y - BR) / SC, YS)); });
    tableG.addEventListener('pointerup', () => { dragging = false; });
    tableG.addEventListener('keydown', (e) => { if (busy) return; const i = YS.indexOf(Y); if (e.key === 'ArrowDown') setY(YS[Math.min(4, i + 1)]); if (e.key === 'ArrowUp') setY(YS[Math.max(0, i - 1)]); });

    let guide, readout;
    function drawRuler(xcm) {
      ruler.replaceChildren(svgEl('rect', { x: 0, y: 8, width: 760, height: 50, fill: '#efe3b8', rx: 6 }));
      for (let c = 0; c <= 40; c += 0.5) {
        const x = R0 + c * RS, big = c % 5 === 0, mid = Number.isInteger(c);
        ruler.append(svgEl('line', { x1: x, x2: x, y1: 8, y2: 8 + (big ? 22 : mid ? 14 : 8), stroke: '#3a3a3a', 'stroke-width': big ? 1.4 : .8 }));
        if (big) ruler.append(text({ x, y: 46, 'text-anchor': 'middle', 'font-size': 12, fill: '#3a3a3a' }, fa(c)));
      }
      if (xcm != null) ruler.append(svgEl('circle', { cx: R0 + xcm * RS, cy: 33, r: 3.4, fill: '#111' }));
      guide = svgEl('line', { x1: 0, x2: 0, y1: 4, y2: 62, class: 'stroke-bad', 'stroke-width': 1.4, visibility: 'hidden' });
      readout = text({ y: 82, 'font-size': 14, 'text-anchor': 'middle', class: 'fill-ink' }, '');
      ruler.append(guide, readout);
    }
    const move = (ev) => {
      const q = clientToSvg(ruler, ev), cm = Math.max(0, Math.min(40, Math.round(((q.x - R0) / RS) * 10) / 10));
      guide.setAttribute('x1', R0 + cm * RS); guide.setAttribute('x2', R0 + cm * RS); guide.setAttribute('visibility', 'visible');
      readout.setAttribute('x', Math.min(700, Math.max(60, R0 + cm * RS))); readout.textContent = fmt(cm, 1) + ' cm';
    };
    ruler.addEventListener('pointermove', move); ruler.addEventListener('pointerdown', move);
    drawSide(); drawRuler(null);

    const btn = UI.Button({ label: 'رها کردن گلوله', icon: 'play' });
    function release() {
      if (busy) return;
      busy = true; btn.disabled = true; last = null;
      s.n = (s.n || 0) + 1; save();
      const rr = L.rng(s.seed + s.n * 104729), y = Y;
      const V0 = Math.sqrt(2 * s.a * 70) * (1 + L.gauss(rr) * 0.004);
      const x = Math.max(1, V0 * Math.sqrt((2 * y) / G) * (1 + L.gauss(rr) * 0.004)), tf = Math.sqrt((2 * y) / G), slow = 5;
      drawRuler(null); drawSide();
      let d = ''; for (let i = 0; i <= 40; i++) { const xx = (x * i) / 40; d += (i ? 'L' : 'M') + (P.x + xx * SC) + ' ' + (P.y + yOf(xx, V0)) + ' '; }
      const t0 = performance.now(), ROLL = 1100;
      (function frame(now) {
        const ms = now - t0;
        if (ms < ROLL) { // اول روی سطح شیبدار شتاب می‌گیرد، بعد از لبه پرتاب می‌شود
          const d0 = Math.hypot(FOOT.x - TOP.x, FOOT.y - TOP.y), d1 = P.x - FOOT.x, d = (d0 + d1) * Math.max(0, ms / ROLL) ** 2;
          const k = Math.min(1, d / d0);
          ball.setAttribute('cx', d < d0 ? TOP.x + (FOOT.x - TOP.x) * k : FOOT.x + d - d0);
          ball.setAttribute('cy', d < d0 ? TOP.y + (FOOT.y - TOP.y) * k : P.y);
          requestAnimationFrame(frame); return;
        }
        const f = Math.min(1, (ms - ROLL) / 1000 / (tf * slow)), xx = x * f;
        ball.setAttribute('cx', P.x + xx * SC); ball.setAttribute('cy', P.y + yOf(xx, V0)); path.setAttribute('d', d);
        if (f < 1) { requestAnimationFrame(frame); return; }
        const shown = Math.round(x * 20) / 20; drawRuler(shown);
        busy = false; btn.disabled = false; last = { y, value: shown }; onReading && onReading(last);
      })(t0);
    }
    btn.addEventListener('click', release); ball.addEventListener('click', release);

    const root = UI.Bench({ controls: [btn, UI.Spacer(), UI.Muted('حرکت ۵ برابر کندتر نمایش داده می‌شود')], children: [side, UI.Hint('خط‌کش روی میز (بزرگ‌نمایی‌شده؛ صفر زیر نقطه‌ی پرتاب است). ماوس یا انگشت را روی نقطه‌ی سیاه ببر تا خط راهنما عدد را نشان دهد:'), ruler] });
    return { el: root, Y: () => Y, last: () => last };
  }

  /* ---------- اجزای مشترک رابط ---------- */
  const stat = (k, v, main) => UI.Stat({ label: k, value: v, main });
  const badge = (pct) => (!Number.isFinite(pct) ? el('span') : UI.Badge({ ok: pct <= 10, text: pct <= 10 ? 'خطا در محدوده‌ی قابل قبول (کمتر از ۱۰٪)' : 'خطا بیش از ۱۰٪ است؛ بهتر است تکرار کنی' }));
  const temp = () => UI.Badge({ ok: false, text: 'نتیجه‌ی موقت؛ ردیف‌های بعدی را هم پر کن' });
  const pctTxt = (p) => fmt(p, 1) + '٪';
  const analysisBlock = (title, option, chart, stats) => UI.AnalysisCard({ title, option, chart, stats, caption: 'نقطه‌های قرمز داده‌های تو هستند و خط سبز‌آبی بهترین برازش از میان آن‌هاست؛ هر چه نقطه‌ها به خط نزدیک‌تر باشند، اندازه‌گیری دقیق‌تر بوده است.' });
  const fitOption = (obj, label, rerun, save) => UI.Toggle({ label, checked: obj.through0, onChange: (v) => { obj.through0 = v; save(); rerun(); } });
  const notebook = UI.Notebook;

  const exp = {
    id: 'projectile',
    minutes: 30,
    title: 'حرکت پرتابی',
    goal: 'محاسبه‌ی شتاب گلوله‌ی فلزی روی سطح شیبدار، سرعت آن در انتهای مسیر و سرعت آن در لحظه‌ی پرتاب از سطح.',
    tools: ['سطح شیبدار', 'گلوله فلزی', 'کاغذ کاربنی', 'زمان‌سنج دیجیتالی', 'دو حسگر', 'رله و منبع تغذیه'],
    theory: [
      { t: 'حرکت روی سطح شیبدار', h: 'جسمی که از مبدأ بدون سرعت اولیه شروع به حرکت کند:$$X=\\tfrac{1}{2}\\,a\\,t^{2}$$' },
      { t: 'سرعت در نقطه‌ی B', h: 'با فاصله‌ی دو نقطه $X$ و زمان حرکت $t$:$$V=\\frac{2X}{t}$$اثبات:$$\\left.\\begin{aligned}V^{2}-V_0^{2}&=2aX\\\\ V&=at+V_0\\end{aligned}\\right\\}\\;V_0=0\\;\\Rightarrow\\;V=\\frac{2X}{t}$$' },
      { t: 'پرتاب افقی', h: 'پرتاب با $\\theta=0^\\circ$ از ارتفاع $y$ با سرعت $V_0$ و برد افقی $x$:$$y=\\frac{g\\,x^{2}}{2V_0^{2}}$$اثبات:$$\\left.\\begin{aligned}y&=\\tfrac12 g t^{2}\\\\ x&=V_0 t\\end{aligned}\\right\\}\\;\\Rightarrow\\; y=\\frac{g\\,x^{2}}{2V_0^{2}}$$' },
      { t: 'حسگرهای بدون تماس', h: 'خازنی، مافوق صوت و نوری به همه‌ی اشیاء حساس‌اند؛ مغناطیسی فقط به آهنربا و القایی فقط به فلزات.' },
      { t: 'مقاومت هوا', h: 'در سرعت‌های پایین با $v$ و در سرعت‌های بالا با $v^{2}$ متناسب است.' },
    ],

    progress: (s) => ({ a: [filled(s.A.rows, 't'), 5], b: [filled(s.B.rows, 't'), 5], c: [filled(s.C.rows, 'x'), 5]}),

    init(s) {
      if (s.seed && s.theta) return;
      s.seed = Math.floor(Math.random() * 1e9);
      const r = L.rng(s.seed);
      s.theta = 8.5 + r() * 2.5; // زاویه‌ی سطح شیبدار (درجه)
      s.a = (5 / 7) * G * Math.sin((s.theta * Math.PI) / 180) * (0.96 + 0.03 * r()); // گلوله‌ی توپر غلتان
      s.A = { rows: [30, 40, 50, 60, 70].map((X) => ({ X, t: '' })), through0: true };
      s.B = { rows: [1, 2, 3, 4, 5].map(() => ({ X: 70, t: '' })) };
      s.C = { rows: [10, 15, 20, 25, 30].map((y) => ({ y, x: '' })), through0: true };
      s.res = {};
    },

    steps: [
      {
        id: 'a', title: 'شتاب', blurb: 'با ۵ فاصله‌ی مختلف بین دو حسگر، زمان حرکت را اندازه می‌گیری و شتاب را از نمودار به‌دست می‌آوری.',
        render(host, { state: s, save }) {
          const guide = UI.Guide(), chart = el('div'), stats = UI.StatList(), ana = el('div');
          let sim, ctl, opt;
          const tb = L.table({
            rows: s.A.rows,
            cols: [
              { h: '$X\\,(\\text{cm})$', key: 'X', kind: 'fixed' },
              { h: '$t\\,(\\text{s})$', key: 't', kind: 'input' },
              { h: '$t^{2}$', key: 't2', kind: 'calc', d: 4, calc: ({ row }) => row.t * row.t },
              { h: '$a$', key: 'a', kind: 'calc', d: 1, calc: ({ row }) => (2 * row.X) / (row.t * row.t) },
              { h: '$|a-\\bar a|$', key: 'da', kind: 'calc', d: 1, calc: ({ row, col }) => Math.abs(row.a - mean(col('a'))) },
            ],
            onChange(api, user) {
              if (user) save();
              ctl && ctl.upd();
              const t2 = api.values('t2'), X = api.values('X'), n = filled(s.A.rows, 't');
              if (n < 2) { ana.replaceChildren(); return; }
              const fit = s.A.through0 ? origin(t2, X) : linreg(t2, X);
              L.chart(chart, { xs: t2, ys: X, xl: 't² (s²)', yl: 'X (cm)', fit });
              const a = fit ? 2 * fit.a : NaN, da = mean(api.values('da')), pct = (da / a) * 100;
              s.res.A = { a, abar: mean(api.values('a')), da, pct };
              stats.replaceChildren(
                stat('شیب خط $\\tfrac12 a$', fit ? fmt(fit.a, 2) : '—'),
                stat('شتاب $a\\;(\\text{cm/s}^2)$', fmt(a, 1), true),
                stat('$\\bar a$', fmt(s.res.A.abar, 1)),
                stat('$\\Delta a=\\overline{|a-\\bar a|}$', fmt(da, 1)),
                stat('خطای نسبی $\\tfrac{\\Delta a}{a}\\times100$', pctTxt(pct)),
                el('div', {}, n >= 5 ? badge(pct) : temp()));
              if (!ana.firstChild) ana.append(analysisBlock('تحلیل: نمودار $X$ بر حسب $t^{2}$', opt, chart, stats));
            },
          });
          opt = fitOption(s.A, 'خط برازش از مبدأ بگذرد (در $t=0$ مسافت صفر است)', () => tb.refresh(true), save);
          const rowOf = (X) => s.A.rows.findIndex((r) => r.X === X);
          sim = inclineSim({ state: s, save, onMove: () => ctl.upd(), onReading: (l) => { ctl.upd(); tb.focus(rowOf(l.X), 't'); } });
          ctl = controller({
            guide, tb, rows: s.A.rows, key: 't', total: 5, tol: 0.0015, tfmt: (v) => fmt(v, 3),
            ready: (row) => sim.X() === row.X,
            moveHint: (row) => `حسگر $A$ را روی سوراخ <b>${L.toFa(row.X)}</b> سانتی‌متر ببر (حسگر را بکش یا روی سوراخ بزن).`,
            releaseHint: (row) => `فاصله‌ی $A$ تا $B$ حالا $${row.X}\\,\\text{cm}$ است. گلوله را رها کن و حرکتش را ببین.`,
            readingHint: (l) => `گلوله به $B$ رسید. زمان‌سنجی که ثبت کردی چه عددی را نشان داد؟ آن را در ردیف $X=${s.A.rows[l.row].X}$ دفترچه بنویس.`,
            getLast: () => { const l = sim.last(); return l ? { row: rowOf(l.X), value: l.value } : null; },
            doneHint: 'هر پنج اندازه‌گیری ثبت شد. نمودار و شتاب را پایین ببین، بعد برو سراغ قسمت ب.',
            next: { label: 'قسمت ب ←', href: '#/projectile/b' },
          });
          ctl.upd();
          host.append(guide.el, UI.Workspace(sim.el, notebook(tb, '$a=\\dfrac{2X}{t^{2}}$')), ana);
        },
      },
      {
        id: 'b', title: 'سرعت انتها', blurb: 'فاصله‌ی حسگرها ثابت است؛ ۵ بار اندازه می‌گیری تا سرعت میانگین و خطایش را بیابی.',
        render(host, { state: s, save }) {
          const guide = UI.Guide(), stats = UI.StatList(), ana = el('div');
          let sim, ctl, lastObj = null;
          const tb = L.table({
            rows: s.B.rows,
            cols: [
              { h: '$X\\,(\\text{cm})$', key: 'X', kind: 'fixed' },
              { h: '$t\\,(\\text{s})$', key: 't', kind: 'input' },
              { h: '$V=\\frac{2X}{t}$', key: 'V', kind: 'calc', d: 1, calc: ({ row }) => (2 * row.X) / row.t },
              { h: '$|V-\\bar V|$', key: 'dV', kind: 'calc', d: 1, calc: ({ row, col }) => Math.abs(row.V - mean(col('V'))) },
            ],
            onChange(api, user) {
              if (user) save();
              ctl && ctl.upd();
              const n = filled(s.B.rows, 't');
              if (n < 1) { ana.replaceChildren(); return; }
              const V = mean(api.values('V')), dV = mad(api.values('V')), pct = (dV / V) * 100;
              s.res.B = { V, dV, pct };
              stats.replaceChildren(
                stat('سرعت $\\bar V\\;(\\text{cm/s})$', fmt(V, 1), true),
                stat('$\\Delta V=\\overline{|V-\\bar V|}$', fmt(dV, 1)),
                stat('خطای نسبی $\\tfrac{\\Delta V}{V}\\times100$', pctTxt(pct)),
                el('div', {}, n >= 5 ? badge(pct) : temp()));
              if (!ana.firstChild) ana.append(UI.Panel({ title: 'نتیجه', cls: 'mt-5 animate-reveal', children: stats }));
            },
          });
          sim = inclineSim({
            state: s, save, fixedX: 70,
            // بعد از پر شدن هر پنج ردیف، رها کردن دوباره فقط تماشایی است و با دفترچه مقایسه نمی‌شود
            onReading: (l) => { const row = nextIdx(s.B.rows, 't'); lastObj = row < 0 ? null : { row, value: l.value }; ctl.upd(); if (row >= 0) tb.focus(row, 't'); },
          });
          ctl = controller({
            guide, tb, rows: s.B.rows, key: 't', total: 5, tol: 0.0015, tfmt: (v) => fmt(v, 3),
            ready: () => true, moveHint: () => '',
            releaseHint: () => 'فاصله‌ی $A$ و $B$ ثابت و برابر $70\\,\\text{cm}$ است. گلوله را رها کن؛ این اندازه‌گیری را ۵ بار تکرار می‌کنیم.',
            readingHint: (l) => `گلوله به $B$ رسید. زمان‌سنجی که ثبت کردی چه عددی را نشان داد؟ آن را در ردیف ${L.toFa(l.row + 1)} دفترچه بنویس.`,
            getLast: () => lastObj,
            doneHint: 'پنج اندازه‌گیری کامل شد. سرعت میانگین و خطا را پایین ببین، بعد برو سراغ قسمت ج.',
            next: { label: 'قسمت ج ←', href: '#/projectile/c' },
          });
          ctl.upd();
          host.append(guide.el, UI.Workspace(sim.el, notebook(tb, '$V=\\dfrac{2X}{t}$')), ana);
        },
      },
      {
        id: 'c', title: 'سرعت پرتاب', blurb: 'گلوله را از ۵ ارتفاع مختلف پرت می‌کنی و برد افقی را با خط‌کش می‌خوانی تا سرعت پرتاب به‌دست بیاید.',
        render(host, { state: s, save }) {
          const guide = UI.Guide(), chart = el('div'), stats = UI.StatList(), ana = el('div');
          let sim, ctl, opt;
          const tb = L.table({
            rows: s.C.rows,
            cols: [
              { h: '$y\\,(\\text{cm})$', key: 'y', kind: 'fixed' },
              { h: '$x\\,(\\text{cm})$', key: 'x', kind: 'input' },
              { h: '$x^{2}$', key: 'x2', kind: 'calc', d: 1, calc: ({ row }) => row.x * row.x },
              { h: '$V_0$', key: 'V0', kind: 'calc', d: 1, calc: ({ row }) => row.x * Math.sqrt(G / (2 * row.y)) },
              { h: '$|V_0-\\bar V_0|$', key: 'dV', kind: 'calc', d: 1, calc: ({ row, col }) => Math.abs(row.V0 - mean(col('V0'))) },
            ],
            onChange(api, user) {
              if (user) save();
              ctl && ctl.upd();
              const n = filled(s.C.rows, 'x');
              if (n < 2) { ana.replaceChildren(); return; }
              const x2 = api.values('x2'), y = api.values('y');
              const fit = s.C.through0 ? origin(x2, y) : linreg(x2, y);
              L.chart(chart, { xs: x2, ys: y, xl: 'x² (cm²)', yl: 'y (cm)', fit });
              const V0 = fit && fit.a > 0 ? Math.sqrt(G / (2 * fit.a)) : NaN, dV = mean(api.values('dV')), pct = (dV / V0) * 100;
              s.res.C = { V0, dV, pct, slope: fit ? fit.a : NaN };
              stats.replaceChildren(
                stat('شیب $\\dfrac{g}{2V_0^{2}}$', fit ? L.toFa(fit.a.toPrecision(3)).replace('.', '٫') : '—'),
                stat('سرعت پرتاب $V_0\\;(\\text{cm/s})$', fmt(V0, 1), true),
                stat('$\\Delta V_0=\\overline{|V_0-\\bar V_0|}$', fmt(dV, 1)),
                stat('خطای نسبی $\\tfrac{\\Delta V_0}{V_0}\\times100$', pctTxt(pct)),
                el('div', {}, n >= 5 ? badge(pct) : temp()));
              if (!ana.firstChild) ana.append(analysisBlock('تحلیل: نمودار $y$ بر حسب $x^{2}$', opt, chart, stats));
            },
          });
          opt = fitOption(s.C, 'خط برازش از مبدأ بگذرد (در $x=0$ ارتفاع صفر است)', () => tb.refresh(true), save);
          const rowOf = (y) => s.C.rows.findIndex((r) => r.y === y);
          sim = launchSim({ state: s, save, onMove: () => ctl.upd(), onReading: (l) => { ctl.upd(); tb.focus(rowOf(l.y), 'x'); } });
          ctl = controller({
            guide, tb, rows: s.C.rows, key: 'x', total: 5, tol: 0.4, tfmt: (v) => fmt(v, 1),
            ready: (row) => sim.Y() === row.y,
            moveHint: (row) => `میز را روی ارتفاع <b>${L.toFa(row.y)}</b> سانتی‌متر ببر (لبه‌ی میز را بکش یا روی درجه‌ی کنار پایه بزن).`,
            releaseHint: (row) => `ارتفاع $y=${row.y}\\,\\text{cm}$ تنظیم است. گلوله را رها کن.`,
            readingHint: (l) => `گلوله روی کاغذ کاربنی اثر گذاشت. خط راهنمای خط‌کش را روی نقطه‌ی سیاه ببر، $x$ را خودت بخوان و در ردیف $y=${l.y}$ ثبت کن.`,
            getLast: () => { const l = sim.last(); return l ? { row: rowOf(l.y), value: l.value, y: l.y } : null; },
            doneHint: 'هر پنج ارتفاع اندازه‌گیری شد. نمودار و سرعت پرتاب را ببین، بعد از صفحه‌ی خروجی، داده‌ها را ذخیره کن.',
            next: { label: 'خروجی داده‌ها ←', href: '#/projectile/report' },
          });
          ctl.upd();
          host.append(guide.el, UI.Workspace(sim.el, notebook(tb, '$V_0=x\\sqrt{\\dfrac{g}{2y}}$،  $g=978\\ \\text{cm/s}^2$ (تهران)')), ana);
        },
      },
      K.exportStep('projectile', [
        'در رسم نمودار، چرا $X$ را بر حسب $t^{2}$ (به‌جای $t$) و $y$ را بر حسب $x^{2}$ (به‌جای $x$) رسم می‌کنیم؟',
        'آیا سرعت‌های قسمت (ب) و (ج) با هم تفاوت دارند؟ چرا؟',
        'در قسمت (الف)، چه رابطه‌ای بین $a$ و $g$ برقرار است؟',
      ]),
    ],
  };

  (window.EXPERIMENTS = window.EXPERIMENTS || {}).projectile = exp;
})();
