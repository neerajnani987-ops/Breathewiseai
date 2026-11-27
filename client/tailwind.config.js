/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f2f7f4',
          100: '#e1ede6',
          200: '#c5dcce',
          300: '#9bc2ad',
          400: '#6ca287',
          500: '#488568',
          600: '#346a52',
          700: '#2a5441',
          800: '#1b4031',
          900: '#133024',
          950: '#0a1c15',
        },
        charcoal: {
          50: '#f6f7f6',
          100: '#e2e5e3',
          200: '#c5cac6',
          300: '#9fa7a1',
          400: '#5e6861', // WCAG 2.2 AA compliant (>= 4.5:1 contrast against white & canvas)
          500: '#58635c',
          600: '#434d47',
          700: '#353c37',
          800: '#232825',
          900: '#151917',
          950: '#0d100e',
        },
        aqi: {
          good: '#10b981',
          moderate: '#f59e0b',
          unhealthySensitive: '#f97316',
          unhealthy: '#ef4444',
          veryUnhealthy: '#9333ea',
          hazardous: '#881337',
        },
        canvas: '#f8faf8',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"Segoe UI"', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['"SF Mono"', 'ui-monospace', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(19, 48, 36, 0.04), 0 1px 2px -1px rgba(19, 48, 36, 0.04)',
        'premium': '0 4px 20px -2px rgba(19, 48, 36, 0.06), 0 2px 6px -1px rgba(19, 48, 36, 0.03)',
        'card': '0 10px 30px -4px rgba(19, 48, 36, 0.08), 0 4px 12px -2px rgba(19, 48, 36, 0.04)',
        'glow-emerald': '0 0 20px -3px rgba(16, 185, 129, 0.35)',
        'glow-amber': '0 0 20px -3px rgba(245, 158, 11, 0.35)',
        'glow-red': '0 0 20px -3px rgba(239, 68, 68, 0.35)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'slide-up': 'slideUp 0.35s ease-out forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
