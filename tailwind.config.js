/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Figtree', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        heading: ['Poppins', 'system-ui', 'sans-serif'],
        figtree: ['Figtree', 'system-ui', 'sans-serif'],
        poppins: ['Poppins', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          blue: '#035C97',
          'blue-dark': '#024A7A',
          cyan: '#0481AC',
          cyan2: '#0498BA',
          ice: '#F1F6FB',
          ink: '#2B3137',
          muted: '#5C6670',
          line: '#E2E9F0',
          green: '#178052',
          'green-dark': '#11663F',
          'green-tint': '#E6F4EC',
          red: '#D92D20',
          'red-tint': '#FDE9E7',
          'blue-tint': '#E4EEF8',
          page: '#F7F2F1',
          soft: '#F3EEED',
        },
      },
      borderRadius: {
        'card': '18px',
        'mark': '15px',
      },
    },
  },
  plugins: [],
}