/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Archival surfaces
        parchment: '#F6F2EA',
        khadi: '#F6F2EA',
        sand: '#EFE9DC',
        paper: '#FFFFFF',
        rule: '#D8CFC0',
        // Deep handloom indigo — ink, headers, primary actions
        ink: '#16263B',
        indigo: '#0F1C2E',
        // Terracotta clay — record, active, warm marks
        sindoor: '#C24D2C',
        clay: '#C24D2C',
        // Antique brass — capsules, heritage rules (use as fill with ink text, or as a line)
        saffron: '#B8862D',
        brass: '#B8862D',
        // Forest leaf — real voice and language-keeping
        moss: '#245946',
        leaf: '#245946',
      },
      fontFamily: {
        serif: ['"Fraunces"', '"Noto Serif"', 'Georgia', 'serif'],
        sans: ['"Noto Sans"', '"Noto Sans Oriya"', '"Noto Sans Devanagari"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: { card: '0 0 0 1px #D8CFC0' },
    },
  },
  plugins: [],
};
