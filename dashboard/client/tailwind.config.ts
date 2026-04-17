import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0f1117',
        surface: '#1a1d27',
        surface2: '#22263a',
        border: '#2e3148',
        'text-base': '#e2e4f0',
        muted: '#8b8fa8',
        accent: '#6c63ff',
        'accent-light': '#8b85ff',
      },
      borderRadius: {
        DEFAULT: '12px',
        sm: '8px',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(18px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideDown: {
          from: { opacity: '0', transform: 'translateY(-10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(108,99,255,0)' },
          '50%': { boxShadow: '0 0 16px 3px rgba(108,99,255,0.25)' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        spin: {
          to: { transform: 'rotate(360deg)' },
        },
        countUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease forwards',
        'slide-up': 'slideUp 0.4s ease forwards',
        'slide-down': 'slideDown 0.3s ease forwards',
        shimmer: 'shimmer 1.6s linear infinite',
        'glow-pulse': 'glowPulse 2.5s ease-in-out infinite',
        'scale-in': 'scaleIn 0.25s ease forwards',
        spin: 'spin 0.8s linear infinite',
        'count-up': 'countUp 0.4s ease forwards',
      },
    },
  },
  plugins: [],
} satisfies Config
