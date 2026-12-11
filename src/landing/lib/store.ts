// Mutable state shared by App, the scene and the logo ring. Written by event handlers and read every frame, so it
// lives outside React state.
export type Store = {
  p: number; // page scroll progress, 0–1
  mx: number; // pointer, −0.5 … 0.5 across the window
  my: number;
  px: number; // pointer in CSS px, y up (the scene's repulsion)
  py: number;
  hover: number; // 1 while the pointer is over the window
  introStart: number; // performance.now() at which the sphere starts turning into the logo (Infinity until then)
  reduced: boolean; // prefers-reduced-motion
  ringCy: number; // the logo centre's height on screen, 0 (top) – 1 (bottom): where the phone card ring circles
  logoBase: number; // the logo base's height on screen, 0 – 1: where the phone card column starts
};

export const createStore = (): Store => ({
  p: 0,
  mx: 0,
  my: 0,
  px: -1000,
  py: -1000,
  hover: 0,
  introStart: Infinity,
  reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  ringCy: 0.52,
  logoBase: 0.5,
});
