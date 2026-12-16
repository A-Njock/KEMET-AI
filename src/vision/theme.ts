// Notre Vision's colours, matched to the landing page.
// 'paper': light, like the landing (silk printed in the logo's colours on paper, navy text, wine accents).
// 'night': the dark, cinematic scene, its silk moving through the logo's blue → plum → wine.
export type VisionPalette = 'paper' | 'night';
export const VISION_PALETTE: VisionPalette = 'paper';

// The dotted paper of Ingénierie IA, used as it is by Nos Solutions
export const DOTTED_PAPER = {
  backgroundImage: 'radial-gradient(rgba(12,27,74,0.07) 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

type Rgb = [number, number, number];
const rgb = (hex: number): Rgb => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

// The silk shader's colours: the base, the light at points 01, 02 and 03, the glow behind the mark at the end, and
// whether the silk is light on a dark base (0) or ink on paper (1)
export type SilkColours = { base: Rgb; tints: [Rgb, Rgb, Rgb]; glow: Rgb; ink: 0 | 1 };

export const SILK: Record<VisionPalette, SilkColours> = {
  paper: {
    base: rgb(0xf4f1ea),
    tints: [rgb(0x4f63a8), rgb(0x6d4f93), rgb(0x8c2f45)],
    glow: rgb(0xc98a96),
    ink: 1,
  },
  night: {
    base: rgb(0x070b1f),
    tints: [rgb(0x4f63a8), rgb(0x7a5aa6), rgb(0xa8405a)],
    glow: rgb(0xd8727c),
    ink: 0,
  },
};
