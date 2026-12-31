import defaultTheme from 'tailwindcss/defaultTheme'

const role = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  // Touch devices: don't sticky-hover translate/scale (Better Design hover rule).
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    extend: {
      fontFamily: {
        sans:   ['Readex Pro', 'Readex Fallback', ...defaultTheme.fontFamily.sans],
        arabic: ['Amiri Quran', 'Traditional Arabic', 'serif'],
      },
      transitionDuration: {
        '400': '400ms',
      },
      // Colour roles live in src/assets/theme.css, one value per mode.
      colors: {
        'page': role('page'),
        'panel': role('panel'),
        'closing': role('closing'),
        'card': role('card'),
        'band': role('band'),
        'side-menu': role('side-menu'),
        'heading': role('heading'),
        'body': role('body'),
        'quiet': role('quiet'),
        'on-band': role('on-band'),
        'navy': role('navy'),
        'highlight': role('highlight'),
        'memorised': role('memorised'),
        'divider': role('divider'),
        'field': role('field'),
        'focus': role('focus'),
        'footer': role('footer'),
        'progress': role('progress'),
        'track': role('track'),
        'on-highlight': role('on-highlight'),
        'on-navy': role('on-navy'),
        'link-hover': role('link-hover'),
        'cover-navy': role('cover-navy'),
        'faint': role('faint'),
        'danger': role('danger'),
        'danger-bg': role('danger-bg'),
        'warn': role('warn'),
        'warn-bg': role('warn-bg'),
        coral: '#C8403A',
      },
    },
  },
  plugins: [],
}
