/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        calebe: {
          navy: '#0f172a',
          blue: '#1e3a8a',
          gold: '#d97706',
        },
      },
    },
  },
  plugins: [],
};