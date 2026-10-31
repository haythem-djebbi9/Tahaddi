/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          pink: '#EC4899',
          pink2: '#F472B6',
          blue: '#3B82F6',
          blue2: '#60A5FA',
          purple: '#8B5CF6',
          yellow: '#FBBF24',
          green: '#22C55E',
          ink: '#1E293B',
          navy: '#1B2A6B',
          sky: '#2B9BE0',
          cream: '#FFF7F2',
        },
      },
      fontFamily: {
        sans: ['Tajawal', 'Cairo', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(0,0,0,0.15)',
        card: '0 8px 24px -8px rgba(236,72,153,0.25)',
      },
      borderRadius: {
        '3xl': '1.75rem',
        '4xl': '2.25rem',
      },
    },
  },
  plugins: [],
};
