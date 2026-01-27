/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'mariner-black': '#000000',
                'mariner-gray': '#d1d5db',
                'mariner-sky': '#38bdf8',
                'mariner-emerald': '#10b981',
            },
            animation: {
                'glow-border': 'pulse-glow 2s infinite',
                'scroll-left': 'scroll-left 20s linear infinite',
                'rotate-circle': 'rotate-circle 10s linear infinite',
            },
            keyframes: {
                'pulse-glow': {
                    '0%, 100%': { boxShadow: '0 0 15px rgba(56, 189, 248, 0.3), 0 0 5px rgba(56, 189, 248, 0.2)', borderColor: 'rgba(56, 189, 248, 0.4)' },
                    '50%': { boxShadow: '0 0 25px rgba(56, 189, 248, 0.6), 0 0 10px rgba(56, 189, 248, 0.4)', borderColor: 'rgba(56, 189, 248, 0.8)' },
                },
                'scroll-left': {
                    '0%': { transform: 'translateX(100%)' },
                    '100%': { transform: 'translateX(-100%)' },
                },
                'rotate-circle': {
                    '0%': { transform: 'rotate(0deg)' },
                    '100%': { transform: 'rotate(360deg)' },
                },
            },
        },
    },
    plugins: [],
}
