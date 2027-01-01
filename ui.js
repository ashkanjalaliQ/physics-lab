/* کتابخانه‌ی کامپوننت‌های رابط (Tailwind). همه‌ی آزمایش‌ها فقط از این‌ها استفاده می‌کنند. */
(function () {
  const { el } = L;
  const cx = (...a) => a.filter(Boolean).join(' ');
  const UI = { cx };

  /* ---------- آیکون‌ها (سبک خطی، ۲۴×۲۴) ---------- */
  const ICONS = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    arrow: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/>',
    bulb: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    flask: '<path d="M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/>',
    alert: '<path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    play: '<path d="M6 4l14 8-14 8z"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    home: '<path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10"/>',
    pencil: '<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    // نشانه‌ی هر آزمایش در صفحه‌ی اصلی
    projectile: '<path d="M3 7h6c6 0 10 5 11 13"/><circle cx="6" cy="4.5" r="2"/><path d="M3 21h18"/>',
    friction: '<path d="M2 19h20M5 19l-2 3m8-3-2 3m8-3-2 3"/><rect x="5" y="9" width="10" height="10" rx="1.5"/><path d="M15 14h6m-2.500-3 3 3-3 3"/>',
    spring: '<path d="M5 2h14M12 2v3l-4 1.500 8 3-8 3 8 3-4 1.500v1"/><rect x="8.500" y="18" width="7" height="4" rx="1"/>',
    viscosity: '<path d="M7 2v17a3 3 0 0 0 3 3h4a3 3 0 0 0 3-3V2M5 2h14M7 8h10"/><circle cx="12" cy="14" r="2.200"/>',
    archimedes: '<path d="M4 6v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6M4 11c2-1.500 4-1.500 6 0m4 0c2-1.500 4-1.500 6 0M12 2v9"/><rect x="9" y="11" width="6" height="6" rx="1"/>',
    boyle: '<path d="M6 3v13a6 6 0 0 0 12 0V3M10 3v13a2 2 0 0 0 4 0V3M6 3h4m4 0h4M6 9h4m4 5h4"/>',
    gas: '<path d="M12 3c3 4 6 6.500 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2.500-5 .2 2 1.2 3 2.500 3 0-3-1-5 1.500-9z"/>',
    thermal: '<path d="M14 14.800V5a2 2 0 0 0-4 0v9.800a4 4 0 1 0 4 0zM12 9v8M18 6h3M18 10h3"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    chart: '<path d="M3 3v18h18M7 14l4-4 4 4 5-6"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.6-.6-.6-2.6z"/>',
  };
  // جهت فلش: fwd = «بعدی» (در RTL به چپ)، back = «قبلی»
  const FLIP = { fwd: 'rtl:-scale-x-100', back: 'ltr:-scale-x-100' };
  UI.Icon = (name, cls = 'size-5', dir) => el('span', {
    class: 'inline-flex shrink-0', 'aria-hidden': 'true',
    html: `<svg viewBox="0 0 24 24" class="${cls} ${dir ? FLIP[dir] : ''}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name === 'arrow' ? 'arrow' : name]}</svg>`,
  });

  /* ---------- دکمه ---------- */
  const BTN = 'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50';
  const BTN_V = {
    primary: 'bg-brand text-onbrand hover:bg-brand-strong',
    soft: 'bg-brand-soft text-brand-strong hover:brightness-95',
    ghost: 'border border-line bg-surface text-ink hover:border-brand hover:text-brand-strong',
    link: 'px-2 py-1 text-mute hover:text-ink',
  };
  UI.Button = ({ label, href, onClick, variant = 'primary', cls, disabled, icon, iconEnd }) => {
    const at = { class: cx(BTN, BTN_V[variant], cls) };
    if (href) at.href = href; else at.type = 'button';
    const e = el(href ? 'a' : 'button', at,
      icon ? UI.Icon(icon, 'size-4', icon === 'arrow' ? 'back' : undefined) : null, label,
      iconEnd ? UI.Icon(iconEnd, 'size-4', iconEnd === 'arrow' ? 'fwd' : undefined) : null);
    if (onClick) e.addEventListener('click', onClick);
    if (disabled) e.disabled = true;
    return e;
  };

  /* ---------- کادرها ---------- */
  const PANEL = 'min-w-0 rounded-xl border border-line bg-surface p-4 sm:p-5';
  UI.Panel = ({ title, icon, cls, children }) => el('section', { class: cx(PANEL, cls) },
    title ? el('h2', { class: 'mb-4 flex items-center gap-2 text-base font-bold' }, icon ? el('span', { class: 'text-brand-strong' }, UI.Icon(icon, 'size-5')) : null, el('span', { html: title })) : null, children);
  UI.Section = ({ n, title, children, cls }) => UI.Panel({ title: `${L.toFa(n)}. ${title}`, cls: cx('mb-4', cls), children });

  UI.Bench = ({ controls, children }) => el('div', { class: cx(PANEL, 'overflow-hidden') },
    el('div', { class: 'mb-3 flex flex-wrap items-center gap-3' }, controls), children);
  UI.Workspace = (...kids) => el('div', { class: 'grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]' }, kids);
  UI.Notebook = (tb, hint) => UI.Panel({ title: 'دفترچه‌ی یادداشت', icon: 'pencil', children: [tb.el,
    hint ? el('p', { 'data-formula': '', class: 'mt-3 rounded-lg bg-sunk px-3 py-2 text-sm text-mute', html: 'فرمول: ' + hint }) : null,
    el('p', { class: 'mt-2 text-xs text-mute print:hidden' }, 'با Enter به خانه‌ی بعدی برو. اعداد فارسی و انگلیسی هر دو قبول است.')] });
  UI.Hint = (t) => el('p', { class: 'my-2 text-xs leading-relaxed text-mute' }, t);
  UI.Muted = (t) => el('span', { class: 'text-xs text-mute' }, t);
  UI.Spacer = () => el('span', { class: 'flex-1' });

  /* زمان‌سنج دیجیتال */
  UI.Lcd = (label = 'زمان‌سنج (s)') => {
    const v = el('output', { class: 'min-w-24 rounded-lg bg-slate-900 px-3 py-0.5 text-center font-mono text-xl tracking-widest text-emerald-300 shadow-inner [direction:ltr]', 'aria-live': 'off' }, '0.000');
    return { el: el('div', { class: 'flex items-center gap-2' }, el('span', { class: 'text-xs text-mute' }, label), v), set: (t) => { v.textContent = t; } };
  };

  /* ---------- نتایج ---------- */
  UI.Stat = ({ label, value, main }) => main
    ? el('div', { class: 'mb-2 rounded-xl bg-brand-soft p-4' },
      el('div', { class: 'text-sm text-brand-strong', html: label }),
      el('div', { class: 'mt-1 text-3xl font-bold tabular-nums text-brand-strong' }, value))
    : el('div', { class: 'flex items-baseline justify-between gap-3 border-b border-line py-2 text-sm last:border-0' },
      el('span', { class: 'text-mute', html: label }), el('b', { class: 'font-semibold tabular-nums' }, value));
  UI.StatList = (...kids) => el('div', { class: 'flex flex-col', 'data-stats': '' }, kids);
  UI.Badge = ({ ok, text }) => el('span', { 'data-badge': '', class: cx('mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium', ok ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn') },
    UI.Icon(ok ? 'check' : 'alert', 'size-3.5'), text);

  UI.Chips = (items) => el('ul', { class: 'grid grid-cols-2 gap-2 sm:grid-cols-3' }, items.map((t) => el('li', { class: 'flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-sm' },
    el('span', { class: 'text-brand-strong' }, UI.Icon('wrench', 'size-4')), t)));
  UI.Accordion = ({ title, html }) => el('details', { class: 'group mb-2 rounded-xl border border-line bg-surface' },
    el('summary', { class: 'flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium [&::-webkit-details-marker]:hidden' },
      el('span', {}, title), el('span', { class: 'text-mute transition group-open:rotate-180' }, UI.Icon('chevron', 'size-4'))),
    el('div', { class: 'border-t border-line px-4 py-3', html }));
  UI.Toggle = ({ label, checked, onChange }) => {
    const cb = el('input', { type: 'checkbox', class: 'peer sr-only' }); cb.checked = !!checked;
    cb.addEventListener('change', () => onChange(cb.checked));
    return el('label', { class: 'mb-4 flex cursor-pointer items-center gap-3 text-sm text-mute' }, cb,
      el('span', { class: 'relative h-6 w-11 shrink-0 rounded-full bg-line transition peer-checked:bg-brand peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:absolute after:start-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5' }),
      el('span', { html: label }));
  };

  UI.AnalysisCard = ({ title, caption, option, chart, stats }) => el('section', { class: cx(PANEL, 'mt-5 animate-reveal') },
    el('h2', { class: 'mb-1 flex items-center gap-2 text-base font-bold' }, el('span', { class: 'text-brand-strong' }, UI.Icon('chart', 'size-5')), el('span', { html: title })),
    caption ? el('p', { class: 'mb-4 text-sm text-mute' }, caption) : null, option,
    el('div', { class: 'grid items-start gap-5 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]' }, chart, stats));

  /* ---------- کارت راهنما: «الان چه کار کنم؟» ---------- */
  const G_KIND = {
    info: { box: 'border-brand/40 bg-surface', ic: 'bg-brand text-onbrand', icon: 'bulb' },
    ok: { box: 'border-ok/50 bg-ok-soft', ic: 'bg-ok text-onbrand', icon: 'check' },
    warn: { box: 'border-warn/60 bg-warn-soft', ic: 'bg-warn text-onbrand', icon: 'alert' },
  };
  const PHASES = ['تنظیم', 'اجرا', 'ثبت در جدول'];
  UI.Guide = () => {
    const root = el('div', { 'aria-live': 'polite' });
    return {
      el: root,
      set({ kind = 'info', title = 'الان چه کار کنم؟', html, dots, phase, cta }) {
        const k = G_KIND[kind];
        root.className = cx('mb-4 flex items-start gap-3 rounded-xl border p-3 sm:items-center md:[@media(min-height:720px)]:sticky md:[@media(min-height:720px)]:top-[4rem] md:[@media(min-height:720px)]:z-20', k.box);
        root.replaceChildren(...[
          el('span', { class: cx('grid size-8 shrink-0 place-items-center rounded-full', k.ic) }, UI.Icon(k.icon, 'size-4')),
          el('div', { class: 'min-w-0 flex-1' },
            el('small', { class: 'block text-xs font-medium text-mute' }, title),
            el('p', { class: 'text-sm font-semibold leading-relaxed', html }),
            el('div', { class: 'mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5' },
              phase != null ? el('ol', { class: 'flex items-center gap-1.5 text-xs' }, PHASES.map((p, i) => el('li', { class: cx('flex items-center gap-1 rounded-full px-2.5 py-0.5', i === phase ? 'bg-brand font-semibold text-onbrand' : i < phase ? 'text-brand-strong' : 'text-mute') }, i < phase ? UI.Icon('check', 'size-3') : null, p))) : null,
              dots ? el('div', { class: 'flex flex-wrap items-center gap-2' },
                el('div', { class: 'flex flex-wrap gap-1' }, Array.from({ length: dots[1] }, (_, i) => el('b', { class: cx('h-1.5 w-3 rounded-full', i < dots[0] ? (kind === 'ok' ? 'bg-ok' : 'bg-brand') : 'bg-line') }))),
                el('span', { class: 'text-xs text-mute' }, `${L.toFa(dots[0])} از ${L.toFa(dots[1])} اندازه‌گیری`)) : null)),
          cta ? UI.Button({ label: cta.label, href: cta.href, iconEnd: 'arrow', cls: 'hidden shrink-0 sm:inline-flex' }) : null].filter(Boolean));
      },
    };
  };

  /* ---------- پیشرفت و ناوبری ---------- */
  const dot = (s, i) => el('i', { class: cx('grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-bold not-italic transition',
    s.done ? 'border-brand bg-brand text-onbrand' : s.cur ? 'border-brand bg-surface text-brand-strong' : 'border-line bg-surface text-mute') },
  s.done ? UI.Icon('check', 'size-4') : i ? L.toFa(i) : UI.Icon('flask', 'size-4'));
  /* نوار کناری (دسکتاپ) */
  UI.Stepper = (items) => el('ol', { class: 'flex flex-col gap-1', 'aria-label': 'مراحل آزمایش' }, items.map((s, i) => el('li', {},
    el('a', { href: s.href, 'aria-current': s.cur ? 'step' : null, class: cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm no-underline transition', s.cur ? 'bg-brand-soft font-semibold text-brand-strong' : 'text-mute hover:bg-sunk hover:text-ink') },
      dot(s, i), el('span', { class: 'min-w-0 flex-1' }, s.label, s.sub ? el('em', { class: 'block text-xs font-normal not-italic text-mute' }, s.sub) : null)))));
  /* نوار فشرده (موبایل) */
  UI.MiniStepper = (items) => {
    const i = Math.max(0, items.findIndex((s) => s.cur));
    return el('nav', { class: 'rounded-xl border border-line bg-surface p-3', 'aria-label': 'مراحل آزمایش' },
      el('div', { class: 'mb-2 flex items-center justify-between text-sm' }, el('b', {}, items[i].label), el('span', { class: 'text-mute' }, i ? `گام ${L.toFa(i)} از ${L.toFa(items.length - 1)}` : '')),
      el('div', { class: 'flex gap-1.5' }, items.map((s) => el('a', { href: s.href, 'aria-label': s.label, class: cx('h-2 flex-1 rounded-full', s.done ? 'bg-brand' : s.cur ? 'bg-brand/50' : 'bg-line') }))));
  };
  /* قبلی / بعدی */
  UI.StepNav = ({ prev, next, nextReady }) => el('div', { class: 'mt-8 flex items-center justify-between gap-3 border-t border-line pt-5 print:hidden' },
    prev ? UI.Button({ label: prev.label, href: prev.href, variant: 'ghost', icon: 'arrow' }) : el('span'),
    next ? UI.Button({ label: next.label, href: next.href, variant: nextReady ? 'primary' : 'ghost', iconEnd: 'arrow' }) : el('span'));

  /* کارت آزمایش در صفحه‌ی اصلی؛ رنگ نشانه از دسته‌ی آزمایش می‌آید */
  const TONES = {
    'مکانیک': 'bg-brand-soft text-brand-strong',
    'سیالات': 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
    'گرما و گازها': 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  };
  UI.ExperimentCard = ({ id, title, desc, href, cat, pct, minutes }) => el(href ? 'a' : 'div',
    Object.assign({ class: cx('group flex flex-col rounded-2xl border border-line bg-surface p-4 no-underline transition', href ? 'hover:-translate-y-0.5 hover:border-brand hover:shadow-card' : 'opacity-60') }, href ? { href } : {}),
    el('div', { class: 'flex items-center gap-3 sm:block' },
      el('span', { class: cx('grid size-11 shrink-0 place-items-center rounded-xl', TONES[cat]) }, UI.Icon(id, 'size-6')),
      el('div', { class: 'min-w-0 sm:mt-3' },
        el('h3', { class: 'font-bold leading-snug' }, title),
        el('p', { class: 'text-xs text-mute' }, cat))),
    el('p', { class: 'mt-2 flex-1 text-sm leading-relaxed text-mute' }, desc),
    pct > 0 ? el('div', { class: 'mt-3 h-1 overflow-hidden rounded-full bg-line' }, el('i', { class: 'block h-full rounded-full bg-brand', style: `width:${pct}%` })) : null,
    el('div', { class: 'mt-3 flex items-center justify-between border-t border-line pt-2 text-xs' },
      el('span', { class: 'flex items-center gap-1.5 text-mute' }, minutes ? [UI.Icon('clock', 'size-3.5'), `${L.toFa(minutes)} دقیقه`] : ''),
      href ? el('span', { class: 'flex items-center gap-1 font-semibold text-brand-strong' }, pct >= 100 ? 'تمام شد' : pct > 0 ? `ادامه · ${L.toFa(pct)}٪` : 'شروع',
        el('span', { class: 'transition group-hover:-translate-x-1' }, UI.Icon('arrow', 'size-3.5', 'fwd'))) : el('span', { class: 'text-mute' }, 'به‌زودی')));

  window.UI = UI;
})();
