/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Instrument Sans', 'system-ui', 'sans-serif'],
        body: ['Instrument Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        bg: '#f5f6f7',
        surface: '#ffffff',
        border: '#e9eaec',
        ink: '#212529',
        'ink-2': '#6b7280',
        'ink-3': '#9ca3af',
        dark: '#212529',
        green: '#22c55e',
        amber: '#f59e0b',
        red: '#ef4444',
        funchal: '#13b7bc',
        // trail difficulty
        easy: '#2faa6e',
        moderate: '#f59e0b',
        hard: '#e8714a',
        expert: '#ef4444',
      },
      borderRadius: {
        card: '20px',
        pill: '999px',
      },
      boxShadow: {
        soft: '0 1px 4px rgba(0,0,0,.08)',
        card: '0 4px 16px rgba(0,0,0,.10)',
        float: '0 8px 32px rgba(0,0,0,.14)',
      },
      spacing: {
        'screen-edge': '20px',
      },
    },
  },
  plugins: [],
};
