/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Segoe UI"',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
      colors: {
        night: {
          950: '#070B14',
          900: '#0C1220',
          850: '#111A2E',
          800: '#162138',
          700: '#1F2D4A',
        },
      },
      boxShadow: {
        'ios-card': '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        'ios-bar': '0 -1px 0 rgba(148, 163, 184, 0.16)',
      },
    },
  },
  plugins: [],
};
