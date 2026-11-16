module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-manrope)', 'sans-serif'],
        display: ['var(--font-sora)', 'sans-serif'],
      },
      colors: {
        accent: {
          50: '#eff0ff',
          100: '#e1e3ff',
          500: '#5558eb',
          600: '#4447d9',
          700: '#383abb',
        },
      },
      boxShadow: {
        soft: '0 3px 20px rgba(17,24,39,.035)',
      },
    },
  },
  plugins: [],
};
