/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF7ED',
        cocoa: {
          50: '#FDF6F0',
          100: '#F7E8DC',
          600: '#9A5B33',
          700: '#7C4522',
          800: '#5C3317',
          900: '#3E2210',
        },
      },
      fontFamily: {
        display: ['Georgia', 'Cambria', 'serif'],
      },
    },
  },
  plugins: [],
};
