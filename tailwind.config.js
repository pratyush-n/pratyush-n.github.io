/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#06070a',
        surface: '#0c0f16',
        panel: '#111622',
        bone: '#f3efe6',
        muted: '#949cb0',
        gold: '#f5a623',
        cyanx: '#38e8ff',
        mint: '#34f5a8',
        coral: '#ff5d73',
      },
      fontFamily: {
        display: ['"Syne"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
