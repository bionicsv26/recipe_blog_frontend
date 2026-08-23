/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fff7ed',
          100: '#ffedd5',
          500: '#f97316', // Фирменный оранжевый акцент
          600: '#ea580c',
          700: '#c2410c',
        },
      },
    },
  },
  plugins: [],
}