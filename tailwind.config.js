/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fdf4f3',
          100: '#fce8e5',
          200: '#fad5d0',
          300: '#f6b4ab',
          400: '#ef8679',
          500: '#e4604e',
          600: '#d14434',
          700: '#af3528',
          800: '#912f25',
          900: '#782c25',
        },
      },
    },
  },
  plugins: [],
}
