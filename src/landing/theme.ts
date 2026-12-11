// Landing page theme. 'dark': the navy night scene. 'light': the same scene printed as
// ink on a pale paper (the final post pass remaps it; see aberrationFragment in lib/shaders.ts).
export type LandingTheme = 'dark' | 'light';
export const LANDING_THEME: LandingTheme = 'light';
export const PAPER = 0xf4f1ea; // the light page's background, sRGB hex
export const PAPER_LOW = 0xe8e4da; // the water, below the waterline: a touch deeper
export const PAPER_HIGH = 0xf8f6f1; // the top of the sky: a touch lighter
// One ink colour for the whole scene in the light theme; null keeps each particle's own hue, deepened
export const INK: number | null = null;
// 'brand': GANP's teal-rose gradient on the contact button and accents; 'wine': one flat deep wine (the logo's
// warm end); 'orange': one flat signal orange
export const ACCENT: 'brand' | 'wine' | 'orange' = 'wine';
// Light theme with INK = null: how deep each particle's own colour is printed (lower = darker ink)
export const INK_DEPTH = 0.55;
