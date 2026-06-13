/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        zen: {
          // Morados basados en tu logo
          light: '#f5f3ff',     
          primary: '#8b5cf6',   // Violeta vibrante
          secondary: '#7c3aed', // Violeta intenso
          dark: '#2e1065',      // Morado casi negro para textos
          accent: '#a78bfa',    // Morado suave para detalles
        }
      },
      backgroundImage: {
        // El degradado maestro de tu marca
        'zen-gradient': 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
      }
    },
  },
  plugins: [],
}