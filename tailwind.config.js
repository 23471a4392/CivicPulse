/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#FDFBF6',
          100: '#F6F2E9',
          200: '#EDE7D9',
          300: '#DDD5C5',
          400: '#C7BDA9',
        },
        charcoal: {
          950: '#161917',
          900: '#1C1F1D',
          850: '#222724',
          800: '#2A302C',
          700: '#353C38',
          600: '#49524C',
          500: '#636962',
          400: '#8C928B',
          300: '#B8BDB7',
        },
        emerald: {
          950: '#0E2920',
          900: '#123D30',
          800: '#145945',
          700: '#186B52',
          600: '#1E7A5F',
          500: '#289675',
          400: '#3EB08E',
          300: '#76C9AE',
          100: '#DCEDE6',
          50: '#EDF6F2',
        },
        ember: {
          900: '#5C2B10',
          800: '#823D17',
          700: '#A64E1E',
          600: '#C96A32',
          500: '#D97C44',
          400: '#E59766',
          100: '#F7E6D9',
          50: '#FCF3EC',
        },
        brick: {
          700: '#8A2D25',
          600: '#A63D34',
          500: '#BF4E44',
          100: '#F5E1DF',
          50: '#FAF0EF',
        },
        sage: {
          700: '#3D5249',
          600: '#4F665B',
          100: '#E4ECE8',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(22, 25, 23, 0.05), 0 0 0 1px rgba(221, 213, 197, 0.7)',
        'panel-dark': '0 1px 2px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(53, 60, 56, 0.9)',
        drawer: '-12px 0 40px rgba(22, 25, 23, 0.22)',
        popover: '0 10px 30px rgba(22, 25, 23, 0.16), 0 0 0 1px rgba(221, 213, 197, 0.8)',
      },
      borderRadius: {
        card: '0.5rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'pulse-dot': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.55', transform: 'scale(1.18)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.22s ease-out both',
        'slide-in-right': 'slide-in-right 0.24s cubic-bezier(0.16, 1, 0.3, 1) both',
        'pulse-dot': 'pulse-dot 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
