/** @type {import('tailwindcss').Config} */
// Palette issue du Guide de normes graphiques de l'UQO (déc. 2025) :
//   bleu officiel RGB 0/96/133 (#006085, PMS 7469) + couleurs complémentaires du guide.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7fa',
          100: '#d9ecf4',
          200: '#b3d8e8',
          300: '#7dbbd5',
          400: '#3d9bbe',
          500: '#0f7aa1',
          600: '#006085', // bleu officiel UQO
          700: '#004e6d',
          800: '#003b52',
          900: '#002938',
        },
        ink: '#1f2d35', // texte principal (dérivé du bleu gris UQO #344d5a)
        slate2: '#344d5a', // bleu gris UQO
        mint: '#c7ded6', // gris vert UQO
        sand: '#d7b997', // beige UQO
        leaf: '#58805d', // vert UQO
        aqua: '#2bccae', // bleu turquoise UQO
        coral: '#ed7265', // orange UQO
        sun: '#ebc740', // jaune UQO
        surface: '#f4f7f7',
      },
      fontFamily: {
        // Switzer est la police institutionnelle de l'UQO ; on retombe sur les polices système si elle n'est pas installée.
        sans: ['Switzer', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pop: { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.3)' }, '100%': { transform: 'scale(1)' } },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out both',
        'slide-up': 'slide-up 250ms ease-out both',
        pop: 'pop 300ms ease-out',
      },
    },
  },
  plugins: [],
};
