/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        brand: {
          primary: '#0066FF',
          dark: '#0A2540',
          secondary: '#2D7FF9',
          accent: '#38BDF8',
          navy: '#081426',
          surface: '#13243B',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        card: '20px',
      },
      boxShadow: {
        'fx-soft': '0 10px 30px -12px rgba(10, 37, 64, 0.14)',
        'fx-glow': '0 10px 30px -10px rgba(0, 102, 255, 0.35)',
        'fx-card': '0 4px 24px -4px rgba(10, 37, 64, 0.08), 0 1px 3px rgba(10, 37, 64, 0.04)',
      },
      keyframes: {
        'fx-fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fx-pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(56, 189, 248, 0.35)' },
          '50%': { boxShadow: '0 0 0 6px rgba(56, 189, 248, 0)' },
        },
      },
      animation: {
        'fx-fade-up': 'fx-fade-up 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        'fx-pulse-glow': 'fx-pulse-glow 2.4s infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
