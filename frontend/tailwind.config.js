import defaultTheme from 'tailwindcss/defaultTheme'

const role = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** Grows evenly from a 360px phone to a 1440px screen. Sizes in px, written in rem so browser text settings still work. */
const fluid = (min, max, lineHeight) => {
  const slope = (max - min) / 1080
  return [`clamp(${min / 16}rem, ${((min - slope * 360) / 16).toFixed(4)}rem + ${(slope * 100).toFixed(4)}vw, ${max / 16}rem)`, { lineHeight }]
}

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
      // The only text sizes (docs/UI_RULES.md, "Text sizes"). Reading sizes stay put, headings follow the screen.
      fontSize: {
        xs: ['0.875rem', { lineHeight: '1.45' }],
        sm: ['0.9375rem', { lineHeight: '1.5' }],
        base: ['1.0625rem', { lineHeight: '1.6' }],
        lg: fluid(17, 19, '1.5'),
        xl: fluid(19, 21, '1.4'),
        '2xl': fluid(21, 24, '1.3'),
        '3xl': fluid(25, 30, '1.25'),
        '4xl': fluid(27, 36, '1.2'),
        '5xl': fluid(30, 46, '1.15'),
        '6xl': fluid(32, 50, '1.15'),
        '7xl': fluid(38, 72, '1.05'),
      },
      // The two corners: cards and pop-ups, then buttons, fields and rows inside them.
      borderRadius: {
        card: '14px',
        control: '8px',
      },
      // Space above and below a full-width section on the home page.
      spacing: {
        section: 'clamp(3.5rem, 7vw, 6.5rem)',
        // Space at the left and right of every page (set in main.css).
        gutter: 'var(--gutter)',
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
        'rule': role('rule'),
        'band-line': role('band-line'),
        'on-highlight': role('on-highlight'),
        'on-navy': role('on-navy'),
        'link-hover': role('link-hover'),
        'cover-navy': role('cover-navy'),
        'faint': role('faint'),
        'danger': role('danger'),
        'danger-bg': role('danger-bg'),
        'on-danger': role('on-danger'),
        'warn': role('warn'),
        'warn-bg': role('warn-bg'),
        'now': role('now'),
        coral: '#C8403A',
      },
    },
  },
  plugins: [],
}
