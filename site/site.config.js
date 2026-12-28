/** What site-kit needs to know about this site. Its pages are listed in src/pages.json. */
export default {
  slug: 'logowright',
  title: 'Logowright',
  repo: 'mtblck/logowright',
  description:
    'A Claude Code plugin that designs a logo as clean SVG, picks its typeface from real Google Fonts by eye, and exports the whole brand kit from one file: icons, printable guidelines, an email signature, business cards, slides and social posts.',
  stars: { min: 10 },
  fonts: [
    { pkg: '@fontsource-variable/outfit', css: 'wght.css' },
    { pkg: '@fontsource-variable/ibm-plex-sans', css: 'wght.css' },
    { pkg: '@fontsource/ibm-plex-mono', css: '400.css' },
    { pkg: '@fontsource/ibm-plex-mono', css: '500.css' },
  ],
}
