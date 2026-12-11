/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#FAF6F0',
        sand: '#F1E7D8',
        sindoor: '#B84A27',
        saffron: '#D9822B',
        ink: '#1E2436',
        moss: '#4F6B4A',
      },
      fontFamily: {
        serif: ['"Fraunces"', '"Noto Serif"', 'Georgia', 'serif'],
        sans: ['"Noto Sans"', '"Noto Sans Oriya"', '"Noto Sans Devanagari"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif'],
      },
      boxShadow: { card: '0 2px 0 rgba(30,36,54,0.06), 0 10px 30px -12px rgba(30,36,54,0.25)' },
    },
  },
  plugins: [],
};
