/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      keyframes: {
        'drawer-in': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
      },
      animation: {
        'drawer-in': 'drawer-in 220ms ease-out',
      },
      fontFamily: {
        sans: ['Figtree', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        heading: ['Poppins', 'system-ui', 'sans-serif'],
        figtree: ['Figtree', 'system-ui', 'sans-serif'],
        poppins: ['Poppins', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Los colores de marca leen variables CSS (ver index.css) para que el
        // tema oscuro cambie toda la web sin tocar cada componente.
        brand: {
          blue: 'rgb(var(--c-blue) / <alpha-value>)',
          'blue-dark': 'rgb(var(--c-blue-dark) / <alpha-value>)',
          cyan: 'rgb(var(--c-cyan) / <alpha-value>)',
          cyan2: 'rgb(var(--c-cyan2) / <alpha-value>)',
          ice: 'rgb(var(--c-ice) / <alpha-value>)',
          ink: 'rgb(var(--c-ink) / <alpha-value>)',
          muted: 'rgb(var(--c-muted) / <alpha-value>)',
          line: 'rgb(var(--c-line) / <alpha-value>)',
          green: 'rgb(var(--c-green) / <alpha-value>)',
          'green-dark': 'rgb(var(--c-green-dark) / <alpha-value>)',
          'green-tint': 'rgb(var(--c-green-tint) / <alpha-value>)',
          red: 'rgb(var(--c-red) / <alpha-value>)',
          'red-tint': 'rgb(var(--c-red-tint) / <alpha-value>)',
          'blue-tint': 'rgb(var(--c-blue-tint) / <alpha-value>)',
          page: 'rgb(var(--c-page) / <alpha-value>)',
          soft: 'rgb(var(--c-soft) / <alpha-value>)',
          warning: 'rgb(var(--c-warning) / <alpha-value>)',
          'warning-tint': 'rgb(var(--c-warning-tint) / <alpha-value>)',
          'warning-line': 'rgb(var(--c-warning-line) / <alpha-value>)',
          'warning-ink': 'rgb(var(--c-warning-ink) / <alpha-value>)',
          danger: 'rgb(var(--c-danger) / <alpha-value>)',
          'danger-tint': 'rgb(var(--c-danger-tint) / <alpha-value>)',
          'danger-line': 'rgb(var(--c-danger-line) / <alpha-value>)',
          'danger-ink': 'rgb(var(--c-danger-ink) / <alpha-value>)',
          // Superficie oscura fija (barras, fondos de overlay): no cambia con el tema.
          night: '#2B3137',
          // Blanco fijo para botones sobre fondos de color: no cambia con el tema.
          paper: '#FFFFFF',
        },
      },
      borderRadius: {
        'card': '18px',
        'mark': '18px', // alias heredado de 'card'
      },
    },
  },
  plugins: [],
}