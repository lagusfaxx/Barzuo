import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        /* Extracted from the BARZUO logo: deep black, blood red, bone white */
        ink: {
          DEFAULT: '#070707',
          soft: '#0d0d0f',
          raised: '#131316',
          line: '#232328',
        },
        blood: {
          50: '#fdf2f3',
          100: '#fbe0e2',
          200: '#f6c3c8',
          300: '#ee979f',
          400: '#e15f6c',
          500: '#cf2a3c',
          600: '#b31226',
          700: '#8f0f1f',
          800: '#6d0d19',
          900: '#4a0910',
          DEFAULT: '#b31226',
        },
        bone: {
          DEFAULT: '#f4f1ec',
          muted: '#b9b4ad',
          dim: '#7d7973',
        },
        gold: '#c9a227',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        cond: ['var(--font-cond)', 'Impact', 'sans-serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(179,18,38,0.55)',
        'glow-sm': '0 0 20px -6px rgba(179,18,38,0.5)',
        card: '0 20px 50px -20px rgba(0,0,0,0.9)',
      },
      backgroundImage: {
        'grain': "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E\")",
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-ring': {
          '0%': { boxShadow: '0 0 0 0 rgba(179,18,38,0.55)' },
          '70%': { boxShadow: '0 0 0 12px rgba(179,18,38,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(179,18,38,0)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .7s cubic-bezier(.22,1,.36,1) both',
        shimmer: 'shimmer 1.6s infinite',
        'pulse-ring': 'pulse-ring 2s infinite',
        marquee: 'marquee 32s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
