/* انیمیشن معرفی بالای صفحه‌ی اصلی: یک منحنیِ بی‌پایان که مثل دستگاه ثبات از زیر نقطه رد می‌شود.
   هر تکه‌ی آن رفتار یکی از پدیده‌های آزمایشگاه است. */
(function () {
  const { el } = L;
  const SPEED = 46;          // واحد نقشه بر ثانیه
  const W = 190;             // پهنای هر تکه
  const BASE = 96, NOW = 184; // خط تعادل و جای نقطه

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const soft = (v) => { const c = clamp(v); return c * c * c * (c * (c * 6 - 15) + 10); };
  const lin = (s, a, b) => clamp((s - a) / (b - a)); // ۰ تا ۱ به‌صورت خطی بین a و b
  const hyper = (r) => (1 / (1 + 5 * r) - 1 / 6) / (1 - 1 / 6); // هذلولیِ واقعی از ۱ تا ۰

  /* g(s): همان رابطه‌ی فیزیکی، ارتفاع نسبت به خط صفر. همه از صفر شروع و به صفر ختم می‌شوند.
     tone: دسته‌ی آزمایش (۰ مکانیک، ۱ سیالات، ۲ گرما و گازها) */
  const PARTS = [
    { tone: 0, tag: 'y = v_0t - \\tfrac12 gt^2', g: (s) => 58 * 4 * s * (1 - s) },
    { tone: 0, tag: 'x = A\\sin\\omega t', g: (s) => 34 * Math.sin(6 * Math.PI * s) },
    { tone: 0, tag: 'f_{s,\\max} > f_k', g: (s) => (s < 0.4 ? 50 * lin(s, 0, 0.4) : s < 0.46 ? 50 - 18 * soft(lin(s, 0.4, 0.46)) : 32 * (1 - soft(lin(s, 0.8, 1)))) },
    { tone: 1, tag: 'v = v_t\\,(1 - e^{-t/\\tau})', g: (s) => 44 * (1 - Math.exp(-s * 9)) * (1 - soft(lin(s, 0.72, 1))) },
    { tone: 1, tag: 'W\' = W - \\rho Vg', g: (s) => 50 * soft(lin(s, 0, 0.14)) - 24 * lin(s, 0.34, 0.62) - 26 * soft(lin(s, 0.82, 1)) },
    { tone: 2, tag: 'PV = \\text{const}', g: (s) => 58 * (s < 0.12 ? soft(s / 0.12) : hyper(lin(s, 0.12, 1))) },
    { tone: 2, tag: '\\Delta L = \\alpha L_0\\,\\Delta T', g: (s) => 46 * (lin(s, 0.08, 0.5) - lin(s, 0.66, 0.96)) },
  ];
  const TONES = { dark: [[45, 212, 191], [125, 211, 252], [252, 211, 77]], light: [[15, 118, 110], [3, 105, 161], [180, 83, 9]] };
  const LOOP = PARTS.length * W;
  const wrap = (v, m) => ((v % m) + m) % m;
  const part = (i) => PARTS[wrap(i, PARTS.length)];
  const height = (X) => { const x = wrap(X, LOOP), i = Math.floor(x / W); return BASE - PARTS[i].g(x / W - i); };
  const n = (v) => Math.round(v * 100) / 100;
  // رنگ هر نقطه از منحنی؛ دور مرز دو تکه آرام در هم حل می‌شود
  const color = (X, pal) => {
    const i = Math.floor(X / W), f = X / W - i, E = 0.18;
    const [a, b, m] = f < E ? [i - 1, i, 0.5 + f / (2 * E)] : f > 1 - E ? [i, i + 1, (f - 1 + E) / (2 * E)] : [i, i, 0];
    return `rgb(${pal[part(a).tone].map((c, k) => Math.round(c + (pal[part(b).tone][k] - c) * m)).join(',')})`;
  };
  // داده‌ی «اندازه‌گیری‌شده»: کمی پراکنده دور منحنی، ولی برای هر نقطه همیشه یکسان
  const STEP = 19;
  const noise = (k) => (wrap(Math.sin(k * 12.9898) * 43758.5453, 1) - 0.5) * 9;

  /* off: جای کاغذ؛ probe: مختصه‌ی افقی ماوس روی نقشه (یا null) */
  function draw(off, probe) {
    const pal = TONES[document.documentElement.classList.contains('dark') ? 'dark' : 'light'];
    const trace = (a, b) => { let d = ''; for (let x = a; x <= b; x += 2) d += `${d ? 'L' : 'M'}${x} ${n(height(off + x - NOW))}`; return d; };
    const y = height(off), now = color(off, pal);
    let out = '';
    for (let x = 20 - wrap(off, 20); x < 260; x += 20) out += `<path d="M${n(x)} 6V166" class="stroke-line/60" stroke-width=".6"/>`; // کاغذ شطرنجی هم جلو می‌رود

    let stops = '';
    for (let k = 0; k <= 10; k++) { const x = 8 + ((NOW - 8) * k) / 10; stops += `<stop offset="${k / 10}" stop-color="${color(off + x - NOW, pal)}" stop-opacity="${n(Math.min(1, k / 7))}"/>`; }
    out += `<defs><linearGradient id="heroFade" gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="${NOW}" y2="0">${stops}</linearGradient></defs>`
      + `<path d="${trace(NOW, 252)}" class="stroke-mute/40" stroke-width="1.2" stroke-dasharray="2 5"/>`
      + `<path d="${trace(8, NOW)}" stroke="url(#heroFade)" stroke-width="2.2"/>`;

    // نقطه‌های داده که نقطه‌ی متحرک پشت سرش جا می‌گذارد
    for (let k = Math.ceil((off - NOW + 14) / STEP); k * STEP <= off; k++) {
      const X = k * STEP, x = NOW + X - off, born = soft((off - X) / 16);
      out += `<circle cx="${n(x)}" cy="${n(height(X) + noise(wrap(k, 9973)))}" r="${n(2.4 + 2.6 * (1 - born))}" fill="${color(X, pal)}" opacity="${n(born * clamp((x - 10) / 60))}"/>`;
    }

    // نشانگر ماوس: خط‌های راهنما و مقدار همان نقطه از منحنی
    if (probe != null) {
      const X = off + probe - NOW, py = height(X), c = color(X, pal), value = Math.round(BASE - py);
      out += `<path d="M${n(probe)} 6V166" class="stroke-mute/70" stroke-width="1" stroke-dasharray="3 3"/><path d="M8 ${n(py)}H252" class="stroke-mute/40" stroke-width="1" stroke-dasharray="3 3"/>`
        + `<circle cx="${n(probe)}" cy="${n(py)}" r="4.5" class="fill-surface" stroke="${c}" stroke-width="2"/>`
        + `<text x="${n(probe + (probe > 200 ? -8 : 8))}" y="${n(Math.max(16, py - 9))}" text-anchor="${probe > 200 ? 'end' : 'start'}" font-size="10" font-style="italic" fill="${c}">y = ${value}</text>`;
    }

    return out
      + `<path d="M${NOW} ${n(y)}V${BASE}" stroke="${now}" stroke-opacity=".5" stroke-width="1" stroke-dasharray="3 3"/>`
      + `<circle cx="${NOW}" cy="${n(y)}" r="13" fill="${now}" opacity=".16"/><circle cx="${NOW}" cy="${n(y)}" r="6" fill="${now}"/>`;
  }

  window.Hero = () => {
    const root = el('div', { class: 'relative mx-auto w-full max-w-sm cursor-crosshair select-none [direction:ltr] [touch-action:pan-y]', 'aria-hidden': 'true' });
    const rows = Array.from({ length: 9 }, (_, i) => `<path d="M0 ${6 + i * 20}H260" class="stroke-line/60" stroke-width=".6"/>`).join('');
    root.innerHTML = `<svg viewBox="0 0 260 172" class="block h-auto w-full" fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${rows}<path d="M8 ${BASE}H252" class="stroke-mute/50" stroke-width="1"/><g></g></svg>`;
    const svg = root.querySelector('svg'), stage = root.querySelector('g');
    // فرمول‌ها با KaTeX روی نقشه؛ فقط جایشان در هر فریم عوض می‌شود
    const tags = PARTS.map((p) => {
      const e = el('span', { class: 'pointer-events-none absolute left-1/2 top-[91%] whitespace-nowrap text-base' });
      if (window.katex) window.katex.render(p.tag, e, { throwOnError: false }); else e.textContent = p.tag;
      root.append(e);
      return e;
    });
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let off = W * 0.35, probe = null, rate = 1, drag = null, last = null, mounted = false;

    const paint = () => {
      stage.innerHTML = draw(off, probe);
      const pal = TONES[document.documentElement.classList.contains('dark') ? 'dark' : 'light'];
      const focus = probe == null ? off : off + probe - NOW; // تکه‌ای که پررنگ می‌شود
      // فقط فرمولِ تکه‌ی فعلی، ثابت در پایین؛ روی مرز دو تکه آرام عوض می‌شود
      tags.forEach((e, i) => {
        const d = wrap(focus - (i + 0.5) * W + LOOP / 2, LOOP) - LOOP / 2; // فاصله از وسط تکه
        const o = soft((W / 2 - Math.abs(d)) / 18);
        e.style.opacity = n(o);
        e.style.transform = `translate(-50%, -50%) translateY(${n((1 - o) * (d < 0 ? 8 : -8))}px)`;
        e.style.color = `rgb(${pal[PARTS[i].tone]})`;
      });
    };

    const toX = (ev) => ((ev.clientX - svg.getBoundingClientRect().left) / svg.getBoundingClientRect().width) * 260;
    const point = (ev) => { const x = toX(ev); probe = Math.min(252, Math.max(8, x)); return x; };
    root.addEventListener('pointerdown', (ev) => { drag = point(ev); root.setPointerCapture(ev.pointerId); if (still) paint(); });
    root.addEventListener('pointermove', (ev) => {
      const x = point(ev);
      if (drag != null) { off -= x - drag; drag = x; } // کشیدن کاغذ به چپ و راست
      if (still) paint();
    });
    const release = (ev) => { drag = null; if (ev.pointerType !== 'mouse') probe = null; if (still) paint(); };
    root.addEventListener('pointerup', release);
    root.addEventListener('pointercancel', release);
    root.addEventListener('pointerleave', () => { if (drag == null) { probe = null; if (still) paint(); } });

    paint();
    if (still) return root;
    const tick = (now) => {
      if (root.isConnected) mounted = true; else if (mounted) return; // با ترک صفحه‌ی اصلی متوقف می‌شود
      const dt = last === null ? 0 : Math.min(50, now - last);
      last = now;
      // زیر ماوس آرام می‌شود و هنگام کشیدن می‌ایستد؛ تغییر سرعت نرم است
      const target = drag != null ? 0 : probe != null ? 0.18 : 1;
      rate += (target - rate) * Math.min(1, dt / 220);
      off += (SPEED * rate * dt) / 1000;
      paint();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return root;
  };
})();
