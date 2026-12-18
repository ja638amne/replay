/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // One typeface across the product; `display` kept as an alias so existing classes still resolve.
      fontFamily: {
        sans:    ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        cream:  '#F8F4EC',   // page background
        milk:   '#FFFDF8',   // raised surface
        butter: {
          DEFAULT: '#FFD66B', // brand accent (highlights, focus, badges)
          soft:    '#FFF3C7',
          deep:    '#8A6A12', // accent text on light backgrounds (AA contrast)
        },
        line:   '#E9E1D3',   // hairline borders
        'sky-soft':   '#AFCBFF',
        'pink-soft':  '#F6C1C7',
        'orange-warm':'#E07A4F',
        brown: {
          DEFAULT: '#3D2E24', // primary text & primary buttons
          mid:     '#6B5445', // secondary text
          lt:      '#9A8473', // tertiary / decorative only (not body text)
          deep:    '#2A1F17',
        },
        success: '#1F7A4D',
        danger:  '#B42318',
      },
      // Tighter, more professional radii. 4xl/5xl kept as names but toned down.
      borderRadius: {
        '4xl': '0.875rem',
        '5xl': '1rem',
      },
      boxShadow: {
        'piecen-sm': '0 1px 2px rgba(61,46,36,0.06), 0 1px 3px rgba(61,46,36,0.05)',
        'piecen-md': '0 4px 12px rgba(61,46,36,0.08)',
        'piecen-lg': '0 12px 32px rgba(61,46,36,0.12)',
      },
      maxWidth: {
        content: '1200px',
      },
    },
  },
  plugins: [],
};
