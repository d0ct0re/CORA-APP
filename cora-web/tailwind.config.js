/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        sidebar: '#1c2b2b',
        'sidebar-text': '#8fa89e',
        'sidebar-active-bg': 'rgba(34,201,138,0.12)',
        'sidebar-active-text': '#22c98a',
        canvas: '#f0f2f5',
        card: '#ffffff',
        'card-border': '#e4e9ef',
        primary: '#22c98a',
        'primary-dark': '#1aaa74',
        'primary-light': '#e8faf4',
        'text-primary': '#0f1c1c',
        'text-secondary': '#4a5568',
        'text-muted': '#8fa89e',
        'badge-red-bg': '#fef2f2',
        'badge-red-text': '#dc2626',
        'badge-yellow-bg': '#fffbeb',
        'badge-yellow-text': '#d97706',
        'badge-green-bg': '#e8faf4',
        'badge-green-text': '#059669',
        'alert-bg': '#fffbeb',
        'alert-border': '#fde68a',
        input: '#f0f4f8',
      },
      width: {
        sidebar: '192px',
      },
      minHeight: {
        topbar: '56px',
      },
    },
  },
  plugins: [],
}
