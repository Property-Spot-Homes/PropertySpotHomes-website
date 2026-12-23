import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#BE3B1C',
          purple: '#8F4D96',
          rose: '#C45882',
        },
        ink: '#1A1A1A',
        body: '#4B5563',
        muted: '#6B7280',
        border: '#E5E7EB',
        surface: '#FAFAFA',
        success: {
          DEFAULT: '#16A34A',
          light: '#DCFCE7',
        },
        error: {
          DEFAULT: '#DC2626',
          light: '#FEE2E2',
        },
        warning: {
          DEFAULT: '#D97706',
          light: '#FEF3C7',
        },
        admin: {
          sidebar: '#1E1B2E',
          sidebarText: '#C4B5FD',
          activeBg: 'rgba(143, 77, 150, 0.2)',
          surface: '#F9FAFB',
        },
      },
      fontFamily: {
        heading: ['var(--font-outfit)', 'Inter', 'system-ui', 'sans-serif'],
        body: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '4px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '24px',
        full: '9999px',
      },
      boxShadow: {
        card: '0 2px 8px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.04)',
        brand: '0 4px 24px rgba(232, 96, 63, 0.25)',
        modal: '0 24px 64px rgba(0,0,0,0.20)',
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #8F4D96 0%, #B84774 50%, #C94221 100%)',
        'gradient-brand-h': 'linear-gradient(90deg, #8F4D96 0%, #C45882 50%, #E8603F 100%)',
        'gradient-brand-v': 'linear-gradient(180deg, #8F4D96 0%, #B84774 50%, #C94221 100%)',
      },
    },
  },
  plugins: [],
}

export default config
