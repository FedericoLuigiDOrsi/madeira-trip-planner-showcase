/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Light, photo-forward (TripGlide-inspired)
        bg: '#f5f6f7',
        surface: '#ffffff',
        'surface-2': '#fbfbfc',
        dark: '#212529', // primary actions, nav, dark pills
        ink: '#212529',
        'ink-2': '#6b7280',
        'ink-3': '#9ca3af',
        border: '#e9eaec',
        // Madeira zone identity (accents, kept vivid)
        funchal: '#13b7bc',
        'sud-ovest': '#e8714a',
        'nord-ovest': '#2faa6e',
        'nord-est': '#3f9b8c',
        'est-penisola': '#c9853f',
        'montagna-centrale': '#7c6fd0',
      },
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '40px',
        'screen-edge': '20px',
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        lg: '0.75rem',
        xl: '1rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
        full: '9999px',
        swipe: '28px',
      },
      fontFamily: {
        // One friendly geometric sans everywhere — hierarchy via weight/size
        display: ['Instrument Sans', 'system-ui', 'sans-serif'],
        body: ['Instrument Sans', 'system-ui', 'sans-serif'],
        mono: ['Instrument Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 24px rgba(17, 24, 39, 0.06)',
        card: '0 12px 32px rgba(17, 24, 39, 0.10)',
        float: '0 16px 40px rgba(17, 24, 39, 0.16)',
        nav: '0 12px 32px rgba(17, 24, 39, 0.22)',
      },
    },
  },
  plugins: [],
};
