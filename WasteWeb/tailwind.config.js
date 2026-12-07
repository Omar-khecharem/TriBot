/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F3F5F7',
        surface: '#FFFFFF',
        forest: '#0E2A44',
        graphite: '#111C27',
        lime: '#2F8A63',
        muted: '#667585',
        amber: '#9A6413',
        danger: '#B42318',
        line: '#DCE2E8',
        mist: '#E9EDF1',
        steel: '#4C6175',
        navy: {
          50: '#F2F5F8',
          100: '#E2E9F0',
          200: '#C4D3E0',
          300: '#9AB0C4',
          400: '#6A88A3',
          500: '#476983',
          600: '#31536D',
          700: '#233F57',
          800: '#172F44',
          900: '#0E2A44',
          950: '#081724',
        },
        success: {
          50: '#E9F4EE',
          100: '#D2E9DC',
          500: '#2F8A63',
          600: '#24724F',
          700: '#1B5B3F',
        },
      },
      fontFamily: {
        display: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(8, 23, 36, 0.05), 0 16px 40px -30px rgba(8, 23, 36, 0.28)',
        panel: '0 1px 2px rgba(8, 23, 36, 0.04), 0 20px 48px -40px rgba(8, 23, 36, 0.32)',
        drawer: '-16px 0 48px -30px rgba(8, 23, 36, 0.32)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-600px 0' },
          '100%': { backgroundPosition: '600px 0' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.8)' },
        },
        spin: {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.4s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.25s ease-out both',
        'slide-in-right': 'slide-in-right 0.28s cubic-bezier(0.22, 1, 0.36, 1) both',
        'toast-in': 'toast-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both',
        shimmer: 'shimmer 1.6s linear infinite',
        'pulse-soft': 'pulse-soft 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

