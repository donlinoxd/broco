// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./src/**/*.{js,jsx,ts,tsx}'],
    presets: [require('nativewind/preset')],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Roboto_400Regular'],
                medium: ['Roboto_500Medium'],
                bold: ['Roboto_700Bold'],
            },
            colors: {
                broccoli: {
                    50:  '#F5FAF4',
                    100: '#E4F0E1',
                    200: '#CEEAC9',
                    300: '#A8D4A0',
                    400: '#6AAF58',
                    500: '#3B6E2E',
                    600: '#2E5624',
                    700: '#243F20',
                    800: '#1A3317',
                    900: '#0E1F0C',
                },
                // Page background
                page: '#F4F4F4',
                // Macro accent colors
                protein: '#FF7043',
                carbs:   '#F9A825',
                fat:     '#00ACC1',
                water:   '#00ACC1',
            },
        },
    },
    plugins: [],
}
