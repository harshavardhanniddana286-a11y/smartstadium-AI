/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        stadium: {
          dark: '#0B0F19',
          card: '#161F33',
          border: '#23314F',
          accent: '#00F2FE', // cyan neon
          primary: '#38EF7D', // green neon
          warning: '#FAD961', // gold neon
          danger: '#FF416C', // red neon
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
