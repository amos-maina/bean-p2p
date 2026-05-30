/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#ecf7ff',
          100: '#d7ecff',
          200: '#a9d4ff',
          300: '#7bbcff',
          400: '#4ca4ff',
          500: '#1e8cff',
          600: '#006fe6',
          700: '#0055b4',
          800: '#003b81',
          900: '#00234f'
        },
        accent: {
          400: '#00e699', // add this shade
          500: '#00d27f'
        }
      }
    }
  },
  plugins: []
};
