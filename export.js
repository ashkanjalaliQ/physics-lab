/* صفحه‌ی آخر هر آزمایش: خروجی داده‌های ثبت‌شده، برای نوشتن گزارش در خانه.
   داده‌ها جدا تعریف نمی‌شوند: هر بخش بیرون از صفحه ساخته می‌شود و جدول، نتایج و نمودارش برداشته می‌شود. */
(function () {
  const { el } = L;

  /* عنوان‌های TeX به متن ساده، برای فایل اکسل */
  const SYM = { mu: 'μ', alpha: 'α', beta: 'β', eta: 'η', rho: 'ρ', theta: 'θ', Delta: 'Δ', pi: 'π', times: '×', circ: '°' };
  const plain = (s) => String(s)
    .replace(/<[^>]+>/g, '')
    .replace(/([_^])\{([^{}\\]*)\}/g, '$1$2')
    .replace(/\\overline\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, 'mean($1)')
    .replace(/\\sqrt/g, '√')
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\d?t?frac\s*(?:\{([^{}]*)\}|(\d))\s*(?:\{([^{}]*)\}|(\w))/g, (m, a, b, c, d) => `${a ?? b}/${c ?? d}`)
    .replace(/\\bar\s*(\\[a-zA-Z]+|\w)/g, '$1\u0304')
    .replace(/\^\{?\\circ\}?/g, '°')
    .replace(/\\(mu|alpha|beta|eta|rho|theta|Delta|pi|times|circ)(?![a-zA-Z])/g, (m, k) => SYM[k])
    .replace(/\\[,;:!]/g, ' ')
    .replace(/[$\\{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  /* ارقام لاتین تا اکسل عددها را عدد بشناسد */
  const latin = (s) => String(s)
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/(\d)٫(?=\d)/g, '$1.')
    .replace(/^—$/, '');
  const csvCell = (v) => `"${latin(v).replace(/"/g, '""')}"`;

  /* یک بخش را بیرون از صفحه می‌سازد و داده‌هایش را برمی‌دارد */
  function collect(step, state) {
    const host = el('div');
    step.render(host, { state, save: () => {} });
    const table = host.querySelector('[data-table]');
    let filled = 0;
    table.querySelectorAll('input').forEach((i) => {
      const v = i.value.trim(); if (v) filled++;
      i.replaceWith(el('bdi', { dir: 'ltr' }, v || '—'));
    });
    table.querySelectorAll('tr').forEach((tr) => { tr.removeAttribute('data-on'); tr.classList.remove('bg-brand-soft'); });
    host.querySelectorAll('[data-badge]').forEach((b) => b.parentElement.remove());
    const stats = [];
    host.querySelectorAll('[data-stats] > div').forEach((d) => {
      if (d.children.length >= 2) stats.push([d.firstElementChild.innerHTML, d.lastElementChild.textContent]);
    });
    const info = host.querySelector('[data-info]');
    const formula = host.querySelector('[data-formula]');
    return { title: step.title, id: step.id, table, filled, stats, info, formula, charts: [...host.querySelectorAll('[data-chart]')] };
  }

  function toCsv(title, parts) {
    const lines = [[title]];
    parts.forEach((p) => {
      lines.push([], [p.title]);
      if (p.info) lines.push([plain(p.info.textContent)]);
      p.table.querySelectorAll('tr').forEach((tr) => lines.push([...tr.cells].map((c) => (c.tagName === 'TH' ? plain(c.dataset.tex ?? c.innerHTML) : c.textContent))));
      p.stats.forEach(([k, v]) => lines.push([plain(k), v]));
    });
    return '\ufeff' + lines.map((r) => r.map(csvCell).join(',')).join('\r\n');
  }

  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const a = el('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  K.exportStep = (expId, questions) => ({
    id: 'report', title: 'خروجی داده‌ها', blurb: 'همه‌ی داده‌هایی که ثبت کرده‌ای یک‌جا؛ ذخیره‌شان کن تا گزارش را در خانه بنویسی.',
    render(host, { state }) {
      const exp = window.EXPERIMENTS[expId];
      const parts = exp.steps.filter((s) => s.id !== 'report').map((s) => collect(s, state));
      // متن خام TeX پیش از رندر شدن فرمول‌ها نگه داشته می‌شود
      parts.forEach((p) => {
        p.table.querySelectorAll('th').forEach((th) => { th.dataset.tex = th.innerHTML; });
      });
      const csv = toCsv(exp.title, parts);
      const empty = parts.every((p) => !p.filled);

      host.append(el('div', { class: 'mb-4 flex flex-wrap items-center gap-2 print:hidden' },
        UI.Button({ label: 'چاپ یا ذخیره‌ی PDF', icon: 'print', onClick: () => window.print(), disabled: empty }),
        UI.Button({ label: 'دانلود برای اکسل (CSV)', icon: 'file', variant: 'ghost', onClick: () => download(`${expId}-data.csv`, csv), disabled: empty })));

      host.append(el('p', { class: 'mb-4 hidden text-sm print:block' }, `${exp.title} — تاریخ خروجی: ${new Date().toLocaleDateString('fa-IR')}`));

      parts.forEach((p, i) => {
        host.append(UI.Section({ n: i + 1, title: p.title, children: [
          p.filled ? null : el('p', { class: 'mb-3 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn' }, 'در این بخش هنوز چیزی ثبت نکرده‌ای. ', el('a', { href: `#/${expId}/${p.id}`, class: 'font-semibold underline print:hidden' }, 'رفتن به این بخش')),
          p.info,
          p.table,
          p.formula,
          p.stats.length ? el('div', { class: 'mt-4' }, el('h3', { class: 'text-sm font-bold' }, 'نتایج محاسبه‌شده'), UI.StatList(...p.stats.map(([label, value]) => UI.Stat({ label, value })))) : null,
          ...p.charts.map((c) => el('div', { class: 'mx-auto mt-4 max-w-xl break-inside-avoid' }, c)),
        ] }));
      });

      if (questions.length) {
        host.append(UI.Panel({ title: 'سؤال‌هایی که باید در گزارش جواب بدهی', cls: 'break-inside-avoid',
          children: el('ol', { class: 'flex list-none flex-col gap-2 text-sm' }, questions.map((q, i) => el('li', { html: `<b>${L.toFa(i + 1)}.</b> ${q}` }))) }));
      }
    },
  });
})();
