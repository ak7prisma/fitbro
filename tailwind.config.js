/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        border: '#2A2635',
        input: '#2A2635',
        ring: '#8B5CF6',
        background: '#0B0A10',
        foreground: '#F5F3FA',
        primary: {
          DEFAULT: '#8B5CF6',
          foreground: '#FFFFFF',
          soft: '#1E1730',
          strong: '#6D28D9',
          light: '#A78BFA',
        },
        secondary: {
          DEFAULT: '#26232F',
          foreground: '#EDEAF5',
        },
        muted: {
          DEFAULT: '#1A1723',
          foreground: '#A1A1AA',
        },
        accent: {
          DEFAULT: '#2A2438',
          foreground: '#F5F3FA',
        },
        destructive: {
          DEFAULT: '#7F1D1D',
          foreground: '#FFFFFF',
        },
        card: {
          DEFAULT: '#14121C',
          foreground: '#F5F3FA',
        },
        popover: {
          DEFAULT: '#14121C',
          foreground: '#F5F3FA',
        },
        workout: '#10B981',
        calorie: '#F59E0B',
        protein: '#F43F5E',
        hydration: '#06B6D4',
        recovery: '#818CF8',
        posture: '#2DD4BF',
        ai: '#8B5CF6',
      },
      borderRadius: {
        lg: '10px',
        xl: '14px',
        '2xl': '20px',
        '3xl': '26px',
      },
      fontSize: {
        '2xs': '11px',
      },
    },
  },
  plugins: [],
};
