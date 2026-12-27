/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#09090b',
          surface: '#111114',
          card: '#141418',
          border: 'rgba(255, 255, 255, 0.10)',
        },
        brand: {
          blue: '#FFFFFF',
          violet: '#D4D4D8',
          cyan: '#E4E4E7',
          glow: 'rgba(255, 255, 255, 0.12)',
          dark: '#09090b',
        },
        status: {
          safe: '#4ADE80',
          warning: '#FBBF24',
          danger: '#FB7185',
          undetermined: '#94A3B8',
        },
      },
      borderRadius: {
        '2xl': '14px',
        '3xl': '18px',
        '4xl': '20px',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
