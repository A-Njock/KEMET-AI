// Nos Outils colours, in the landing page's "ink on paper" palette.
// 'paper': a light page like the landing; 'plum': the hero and screen panels in a deep plum → wine glow.
export const OUTILS_PALETTE: 'paper' | 'plum' = 'paper';

const INK = '#0C1B4A';
const WINE = '#8C2F45';

// Each value becomes a CSS variable on the page root (--o-hero, --o-panel, ...)
export const OUTILS_THEMES = {
  paper: {
    darkHero: false,
    vars: {
      '--o-paper': '#F4F1EA',
      '--o-ink': INK,
      '--o-wine': WINE,
      '--o-blue': '#4F63A8',
      '--o-hero': '#F4F1EA',
      '--o-hero-text': INK,
      '--o-hero-fade': 'linear-gradient(to bottom, transparent 55%, #F4F1EA)', // melts the band into the page
      '--o-hero-soft': 'rgba(12, 27, 74, 0.68)',
      '--o-grid': 'rgba(12, 27, 74, 0.05)',
      '--o-panel': '#EEEAE2', // the tool cards' preview half: one gentle step below the card
      '--o-card': '#FAF8F3', // the cards: a warm white, in the paper's family
      '--o-glow-a': 'rgba(79, 99, 168, 0.28)', // logo blue
      '--o-glow-b': 'rgba(109, 79, 147, 0.18)', // plum
      '--o-glow-c': 'rgba(140, 47, 69, 0.22)', // wine
      '--o-tile': '#2A2140',
      '--o-custom-bg': '#FAF8F3',
      '--o-custom-text': INK,
      '--o-custom-soft': 'rgba(12, 27, 74, 0.68)',
      '--o-custom-kicker': WINE,
      '--o-custom-btn': WINE,
      '--o-custom-btn-text': '#FFFFFF',
      '--o-custom-line': 'rgba(12, 27, 74, 0.1)',
    },
  },
  plum: {
    darkHero: true,
    vars: {
      '--o-paper': '#F4F1EA',
      '--o-ink': INK,
      '--o-wine': WINE,
      '--o-blue': '#4F63A8',
      '--o-hero': 'linear-gradient(135deg, #2A2140 0%, #4A2A45 100%)',
      '--o-hero-text': '#FFFFFF',
      '--o-hero-fade': 'none',
      '--o-hero-soft': 'rgba(255, 255, 255, 0.72)',
      '--o-grid': 'rgba(255, 255, 255, 0.05)',
      '--o-panel': 'linear-gradient(135deg, #2A2140 0%, #4A2A45 100%)',
      '--o-card': '#FFFFFF',
      '--o-glow-a': 'rgba(79, 99, 168, 0.35)',
      '--o-glow-b': 'rgba(109, 79, 147, 0.3)',
      '--o-glow-c': 'rgba(196, 92, 116, 0.28)',
      '--o-tile': '#2A2140',
      '--o-custom-bg': WINE,
      '--o-custom-text': '#FFFFFF',
      '--o-custom-soft': 'rgba(255, 255, 255, 0.78)',
      '--o-custom-kicker': 'rgba(255, 255, 255, 0.7)',
      '--o-custom-btn': '#FFFFFF',
      '--o-custom-btn-text': WINE,
      '--o-custom-line': 'transparent',
    },
  },
} as const;
