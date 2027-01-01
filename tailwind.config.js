/** رنگ‌ها به‌صورت متغیر CSS تعریف شده‌اند تا یک کلاس هم در حالت روشن و هم تیره کار کند. */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './app.js', './core.js', './ui.js', './kit.js', './export.js', './hero.js', './exp-*.js'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), surface: v('surface'), sunk: v('sunk'), line: v('line'),
        ink: v('ink'), mute: v('mute'), onbrand: v('on-brand'),
        brand: { DEFAULT: v('brand'), strong: v('brand-strong'), soft: v('brand-soft') },
        ok: { DEFAULT: v('ok'), soft: v('ok-soft') },
        warn: { DEFAULT: v('warn'), soft: v('warn-soft') },
        bad: { DEFAULT: v('bad'), soft: v('bad-soft') },
      },
      fontFamily: { sans: ['Dorost', 'Tahoma', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgb(0 0 0 / .04), 0 6px 20px -8px rgb(0 0 0 / .10)' },
      keyframes: {
        // fill-mode برابر backwards است تا بعد از پایان، transform روی صفحه نماند
        page: { '0%': { opacity: 0, transform: 'translateY(10px)' } },
        stepNext: { '0%': { opacity: 0, transform: 'translateX(-24px)' } }, // در راست‌به‌چپ، «بعدی» از چپ می‌آید
        stepPrev: { '0%': { opacity: 0, transform: 'translateX(24px)' } },
        reveal: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'none' } },
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgb(var(--brand) / .45)' }, '100%': { boxShadow: '0 0 0 10px rgb(var(--brand) / 0)' } },
      },
      animation: { page: 'page .35s ease-out backwards', 'step-next': 'stepNext .3s ease-out backwards', 'step-prev': 'stepPrev .3s ease-out backwards', reveal: 'reveal .45s ease both', ping2: 'pulseRing 1.6s ease-out infinite' },
    },
  },
  plugins: [],
};
