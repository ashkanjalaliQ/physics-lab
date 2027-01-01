/* مسیریابی، هدر، صفحه‌ی اصلی و قاب مشترک آزمایش‌ها */
(function () {
  const { el } = L;
  const app = document.getElementById('app');
  const headerHost = document.getElementById('header');

  const CATALOG = [
    { id: 'projectile', cat: 'مکانیک', title: 'حرکت پرتابی', desc: 'شتاب گلوله روی سطح شیبدار، سرعت انتهای مسیر و سرعت پرتاب' },
    { id: 'friction', cat: 'مکانیک', title: 'اصطکاک', desc: 'ضریب اصطکاک جنبشی و ایستایی' },
    { id: 'spring', cat: 'مکانیک', title: 'فنر', desc: 'ثابت فنر، قانون هوک و فنرهای سری و موازی' },
    { id: 'viscosity', cat: 'سیالات', title: 'ویسکوزیته سیالات', desc: 'گرانروی گلیسرین با قانون استوکس' },
    { id: 'archimedes', cat: 'سیالات', title: 'اصل ارشمیدس', desc: 'نیروی شناوری و وزن ظاهری' },
    { id: 'boyle', cat: 'گرما و گازها', title: 'قانون بویل - ماریوت', desc: 'فشار و حجم گاز، فشار جو و تعداد مول' },
    { id: 'gas', cat: 'گرما و گازها', title: 'انبساط حجمی گازها', desc: 'ضریب انبساط حجمی در فشار ثابت' },
    { id: 'thermal', cat: 'گرما و گازها', title: 'انبساط طولی جامدات', desc: 'ضریب انبساط طولی میله فلزی' },
  ];
  const CATS = ['همه', ...new Set(CATALOG.map((c) => c.cat))];
  const EXPS = window.EXPERIMENTS || {};
  const TITLE = 'آزمایشگاه مجازی فیزیک ۱';

  const percent = (prog) => {
    const v = Object.values(prog), tot = v.reduce((x, p) => x + p[1], 0), dn = v.reduce((x, p) => x + Math.min(p[0], p[1]), 0);
    return tot ? Math.round((dn / tot) * 100) : 0;
  };
  const pctOf = (id) => { const st = L.store.get('exp:' + id, null); return EXPS[id] && st ? percent(EXPS[id].progress(st)) : 0; };

  /* ---------- تم تیره/روشن ---------- */
  const root = document.documentElement;
  const setTheme = (dark) => { root.classList.toggle('dark', dark); try { localStorage.setItem('lab:theme', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ } };
  // چاپ همیشه با تم روشن
  let wasDark = false;
  window.addEventListener('beforeprint', () => { wasDark = root.classList.contains('dark'); root.classList.remove('dark'); });
  window.addEventListener('afterprint', () => root.classList.toggle('dark', wasDark));

  function header() {
    const themeBtn = el('button', { type: 'button', class: 'grid size-10 place-items-center rounded-xl text-mute transition hover:bg-sunk hover:text-ink', 'aria-label': 'تغییر تم روشن/تیره', onclick: () => setTheme(!root.classList.contains('dark')) },
      el('span', { class: 'dark:hidden' }, UI.Icon('moon', 'size-5')), el('span', { class: 'hidden dark:inline-flex' }, UI.Icon('sun', 'size-5')));
    headerHost.replaceChildren(el('header', { class: 'sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur no-print print:hidden' },
      el('div', { class: 'mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6' },
        el('a', { href: '#/', class: 'flex items-center gap-2.5 font-bold no-underline' },
          el('span', { class: 'grid size-9 place-items-center rounded-xl bg-brand text-onbrand' }, UI.Icon('flask', 'size-5')), TITLE),
        el('div', { class: 'flex items-center gap-1' }, UI.Button({ label: 'همه آزمایش‌ها', href: '#/', variant: 'link', icon: 'home', cls: 'hidden sm:inline-flex' }), themeBtn))));
  }

  /* ---------- انیمیشن ورود ---------- */
  let shown = null; // آزمایش و گامی که الان روی صفحه است
  const enter = (node, name) => {
    node.classList.remove('animate-page', 'animate-step-next', 'animate-step-prev');
    void node.offsetWidth; // تا انیمیشن دوباره از اول اجرا شود
    node.classList.add(name);
  };

  /* ---------- صفحه‌ی اصلی ---------- */
  let filter = 'همه';
  function home() {
    document.title = TITLE;
    const grid = el('div', { class: 'grid gap-3 sm:grid-cols-2 lg:grid-cols-4' });
    const chips = el('div', { class: 'flex flex-wrap gap-1 rounded-xl bg-sunk p-1', role: 'tablist' });
    const draw = () => {
      chips.replaceChildren(...CATS.map((c) => el('button', { type: 'button', role: 'tab', 'aria-selected': c === filter, onclick: () => { filter = c; draw(); },
        class: UI.cx('rounded-lg px-3 py-1 text-sm transition', c === filter ? 'bg-surface font-semibold text-ink shadow-sm' : 'text-mute hover:text-ink') }, c)));
      grid.replaceChildren(...CATALOG.filter((c) => filter === 'همه' || c.cat === filter).map((c) => {
        const ready = !!EXPS[c.id];
        return UI.ExperimentCard({ id: c.id, title: c.title, desc: c.desc, cat: c.cat, href: ready ? '#/' + c.id : null, pct: ready ? pctOf(c.id) : 0, minutes: ready ? EXPS[c.id].minutes : 0 });
      }));
      // کارت‌ها یکی‌یکی ظاهر می‌شوند
      [...grid.children].forEach((card, k) => { card.style.animationDelay = `${k * 40}ms`; card.classList.add('animate-page'); });
    };
    draw();

    const resume = CATALOG.find((c) => EXPS[c.id] && pctOf(c.id) > 0 && pctOf(c.id) < 100);
    const first = CATALOG.find((c) => EXPS[c.id] && pctOf(c.id) < 100);
    const go = resume || first;
    const done = CATALOG.filter((c) => pctOf(c.id) >= 100).length;
    app.replaceChildren(
      el('section', { class: 'mt-5 grid items-center gap-6 rounded-2xl border border-line bg-surface p-5 sm:p-8 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_22rem]' },
        el('div', {},
          el('p', { class: 'text-sm font-medium text-brand-strong' }, 'فیزیک ۱ · آزمایشگاه مجازی'),
          el('h1', { class: 'mt-1 text-2xl font-bold leading-snug sm:text-4xl sm:leading-snug' }, 'آزمایش کن، یاد بگیر، گزارش بگیر.'),
          el('p', { class: 'mt-2 max-w-xl text-mute' }, 'اندازه‌گیری روی شبیه‌ساز، ثبت در جدول، نمودار و گزارش. پیشرفتت خودکار ذخیره می‌شود.'),
          el('div', { class: 'mt-5 flex flex-wrap items-center gap-x-4 gap-y-2' },
            go ? UI.Button({ label: resume ? `ادامه‌ی «${go.title}»` : done ? `آزمایش بعدی: «${go.title}»` : 'شروع اولین آزمایش', href: '#/' + go.id, iconEnd: 'arrow' }) : null,
            el('span', { class: 'text-sm text-mute' }, done ? `${L.toFa(done)} از ${L.toFa(CATALOG.length)} آزمایش تمام شده` : `${L.toFa(CATALOG.length)} آزمایش آماده`))),
        Hero()),
      el('div', { class: 'mb-4 mt-8 flex flex-wrap items-center justify-between gap-3' }, el('h2', { class: 'text-lg font-bold' }, 'آزمایش‌ها'), chips),
      grid);
    shown = null;
    enter(app, 'animate-page');
  }

  /* ---------- صفحه‌ی آزمایش ---------- */
  function experiment(id, stepId) {
    const exp = EXPS[id];
    if (!exp) return home();
    const meta = CATALOG.find((c) => c.id === id);
    const key = 'exp:' + id;
    const state = L.store.get(key, null) || {};
    exp.init(state);
    L.store.set(key, state);
    current = { key, state };
    document.title = exp.title + ' | ' + TITLE;

    const steps = [{ id: 'intro', title: 'شروع', blurb: exp.goal }, ...exp.steps];
    let ci = steps.findIndex((s) => s.id === stepId); if (ci < 0) ci = 0;
    const cur = steps[ci];
    const href = (s) => `#/${id}/${s.id}`;

    const sideWrap = el('div', { class: 'hidden lg:block' }), miniWrap = el('div', { class: 'lg:hidden print:hidden' }), navWrap = el('div');
    const chrome = () => {
      const prog = exp.progress(state);
      const items = steps.map((s) => {
        const p = prog[s.id], done = s.id === 'intro' ? !!state.started : !!p && p[0] >= p[1];
        return { href: href(s), label: s.title, cur: s === cur, done, sub: p && !done && p[0] ? `${L.toFa(p[0])} از ${L.toFa(p[1])}` : null };
      });
      sideWrap.replaceChildren(UI.Stepper(items));
      miniWrap.replaceChildren(UI.MiniStepper(items));
      const pv = steps[ci - 1], nx = steps[ci + 1];
      navWrap.replaceChildren(UI.StepNav({
        prev: pv && { label: pv.title, href: href(pv) },
        next: nx && { label: nx.title, href: href(nx) },
        nextReady: ci === 0 || items[ci].done,
      }));
    };
    const save = () => { L.store.set(key, state); chrome(); };
    chrome();

    const body = el('div', { class: 'min-w-0' });
    if (cur.id === 'intro') {
      body.append(
        el('div', { class: 'mb-8' },
          el('p', { class: 'mb-1 text-sm text-brand-strong' }, meta ? meta.cat : ''),
          el('h1', { class: 'text-2xl font-bold leading-snug sm:text-3xl' }, exp.title),
          el('p', { class: 'mt-1 text-mute' }, exp.goal),
          el('div', { class: 'mt-5 flex flex-wrap items-center gap-4' },
            UI.Button({ label: state.started ? 'ادامه‌ی آزمایش' : 'شروع آزمایش', href: href(steps[1]), iconEnd: 'arrow', }),
            exp.minutes ? el('span', { class: 'flex items-center gap-1.5 text-sm text-mute' }, UI.Icon('clock', 'size-4'), `حدود ${L.toFa(exp.minutes)} دقیقه`) : null)),
        el('h2', { class: 'mb-3 text-lg font-bold' }, 'در این آزمایش چه می‌کنی؟'),
        el('ol', { class: 'mb-8 grid gap-3 sm:grid-cols-2' }, exp.steps.map((s, i) => el('li', {}, el('a', { href: href(s), class: 'flex h-full gap-3 rounded-2xl border border-line bg-surface p-4 no-underline transition hover:border-brand' },
          el('span', { class: 'grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand-strong' }, L.toFa(i + 1)),
          el('div', {}, el('p', { class: 'font-bold' }, s.title), el('p', { class: 'text-sm text-mute' }, s.blurb)))))),
        el('h2', { class: 'mb-3 text-lg font-bold' }, 'وسایل روی میز'), UI.Chips(exp.tools),
        el('h2', { class: 'mb-1 mt-8 text-lg font-bold' }, 'تئوری'),
        el('p', { class: 'mb-3 text-sm text-mute' }, 'برای مرور است؛ هر وقت حین آزمایش لازم شد برگرد.'),
        ...exp.theory.map((t) => UI.Accordion({ title: t.t, html: t.h })));
    } else {
      state.started = true; save();
      body.append(el('div', { class: 'mb-5' },
        el('h1', { class: 'text-2xl font-bold leading-snug sm:text-3xl' }, cur.title),
        el('p', { class: 'mt-1 text-mute' }, cur.blurb)));
      cur.render(body, { state, save });
    }
    body.append(navWrap);

    app.replaceChildren(
      el('div', { class: 'flex flex-wrap items-center justify-between gap-2 pb-4 pt-5 text-sm print:hidden' },
        el('nav', { 'aria-label': 'مسیر صفحه', class: 'flex items-center gap-2 text-mute' },
          el('a', { href: '#/', class: 'hover:text-ink' }, 'آزمایش‌ها'), el('span', { 'aria-hidden': 'true' }, '/'), el('span', { class: 'font-medium text-ink' }, exp.title)),
        UI.Button({ label: 'شروع مجدد', variant: 'link', icon: 'reset', onClick: () => { if (confirm('همه داده‌های این آزمایش پاک شود و آزمایش از نو شروع شود؟')) { current = null; L.store.del(key); location.hash = `#/${id}`; route(); } } })),
      el('div', { class: 'grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[13rem_minmax(0,1fr)] print:block' },
        el('aside', { class: 'print:hidden lg:sticky lg:top-20' }, miniWrap, sideWrap), body));
    window.scrollTo({ top: 0, behavior: 'instant' });
    // بین گام‌های یک آزمایش فقط محتوای گام می‌لغزد و نوار مراحل ثابت می‌ماند
    if (shown && shown.id === id && shown.ci !== ci) { app.classList.remove('animate-page'); enter(body, ci > shown.ci ? 'animate-step-next' : 'animate-step-prev'); }
    else enter(app, 'animate-page');
    shown = { id, ci };
  }

  // نتایج محاسبه‌شده بعد از آخرین ذخیره ساخته می‌شوند؛ پس هنگام رفتن به صفحه‌ی دیگر یا بستن تب دوباره ذخیره می‌کنیم
  let current = null;
  const flush = () => { if (current) L.store.set(current.key, current.state); };
  window.addEventListener('beforeunload', flush);
  window.addEventListener('pagehide', flush);

  function route() {
    flush(); current = null;
    const [, id, step] = location.hash.split('/');
    if (!id) home(); else experiment(id, step);
  }

  /* ---------- رندر فرمول‌ها ---------- */
  const DELIMS = [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }];
  let timer;
  const obs = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(math, 20); });
  function math() {
    if (!window.renderMathInElement) return;
    obs.disconnect();
    try { renderMathInElement(app, { delimiters: DELIMS, throwOnError: false }); } catch (e) { /* ignore */ }
    obs.observe(app, { childList: true, subtree: true, characterData: true });
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('load', math);
  obs.observe(app, { childList: true, subtree: true });
  header();
  route();
})();
