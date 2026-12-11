import { mulberry32 } from "./random";

// The point cloud behind the landing page. Every point has a place in the GANP logo (position), in the opening
// sphere (aSphere) and in the cube (aTarget: a quarter on the wordmark across the cube's front face, a quarter on the
// GANP mark across its back face, each keeping its own logo colour there).
// Its colour (aColor) is the colour of the logo pixel it was sampled from, so the gradient is the logo's own.
// World units: the logo stands on the water at the origin and reaches y ≈ LOGO_H.

export const LOGO_SRC = "/ganp-logo-multicolor.png";
export const WORDMARK = "GANP"; // drawn in particles on the cube
const WORDMARK_FONT = '700 150px "Figtree"';
const CUBE_HALF = 2.65;
const LOGO_H = 6.9; // world height of the logo
const LOGO_BASE = 0.12; // its bottom, above the group's origin
const DEPTH = 0.42; // half thickness: the logo is a slab of points, so it reads as 3D when it turns
const FACE_SHARE = 0.45; // share of points pressed onto the front and back faces (keeps the outline crisp)
const MARK_SIZE = 3.7; // the mark on the cube's back face: its longer side, in world units (the face is 5.3)
const SPHERE = { y: 3.7, r: 3.2 }; // the opening sphere, centred on the logo

export type LogoData = {
  count: number;
  position: Float32Array;
  target: Float32Array;
  sphere: Float32Array;
  color: Float32Array;
  size: Float32Array;
  phase: Float32Array;
};

type V3 = [number, number, number];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

// Pixels of the brand name, as points on the cube's front face
function wordmarkPoints(): [number, number, number][] {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 220;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.fillStyle = "#fff";
  ctx.font = WORDMARK_FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(WORDMARK, 360, 112);
  const data = ctx.getImageData(0, 0, 720, 220).data;
  const out: [number, number, number][] = [];
  for (let y = 0; y < 220; y += 3)
    for (let x = 0; x < 720; x += 3)
      if (data[(y * 720 + x) * 4 + 3] > 80) out.push([(x - 360) / 102.5, -(y - 110) / 102.5, CUBE_HALF + 0.05]);
  return out;
}

export async function buildLogo(small: boolean): Promise<LogoData> {
  const img = await loadImage(LOGO_SRC);
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, W, H).data;

  // Every opaque pixel of the logo is a candidate
  const opaque: number[] = [];
  for (let i = 0; i < W * H; i++) if (pixels[i * 4 + 3] > 140) opaque.push(i);

  const rnd = mulberry32(29);
  const text = wordmarkPoints();
  const count = small ? 30000 : 56000;
  const scale = LOGO_H / H;

  const position = new Float32Array(count * 3);
  const target = new Float32Array(count * 3);
  const sphere = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);

  const markScale = MARK_SIZE / Math.max(W, H);

  // One point in 4 lands on the wordmark (front face), one in 4 on the mark (back face); the rest on the cube's faces,
  // a third of those pushed onto its edges
  function cubeTarget(i: number, px: number, py: number): V3 {
    if (i % 4 === 2) {
      // The same logo pixel this point stands on, laid on the back face; x mirrored so it reads from behind
      return [-(px - W / 2) * markScale, -(py - H / 2) * markScale, -(CUBE_HALF + 0.05)];
    }
    if (i % 4 === 0 && text.length) {
      const t = text[Math.floor(rnd() * text.length)];
      return [t[0] + (rnd() - 0.5) * 0.04, t[1] + (rnd() - 0.5) * 0.04, t[2]];
    }
    const s = CUBE_HALF;
    const p: V3 = [(rnd() * 2 - 1) * s, (rnd() * 2 - 1) * s, (rnd() * 2 - 1) * s];
    const face = Math.floor(rnd() * 6);
    const axis = Math.floor(face / 2);
    p[axis] = (face % 2 ? 1 : -1) * s;
    if (rnd() < 0.34) {
      const a2 = (axis + 1 + Math.floor(rnd() * 2)) % 3;
      p[a2] = (rnd() < 0.5 ? -1 : 1) * s;
    }
    return p;
  }

  for (let i = 0; i < count; i++) {
    // Logo: a random opaque pixel, jittered inside its pixel, given a depth in the slab
    const pix = opaque[Math.floor(rnd() * opaque.length)];
    const px = (pix % W) + rnd();
    const py = Math.floor(pix / W) + rnd();
    const onFace = rnd() < FACE_SHARE;
    const z = onFace ? (rnd() < 0.5 ? -1 : 1) * DEPTH * (0.9 + rnd() * 0.1) : (rnd() * 2 - 1) * DEPTH;
    position.set([(px - W / 2) * scale, LOGO_BASE + (H - py) * scale, z], i * 3);

    // The pixel's own colour, as written (the scene does no colour conversion)
    color.set([pixels[pix * 4] / 255, pixels[pix * 4 + 1] / 255, pixels[pix * 4 + 2] / 255], i * 3);

    target.set(cubeTarget(i, px, py), i * 3);
    size[i] = (onFace ? 1.5 : 1.25) + rnd() * 1.6;
    phase[i] = rnd() * 20;

    // The opening sphere: a shell between 90% and 100% of its radius
    const u = 1 - rnd() * 2;
    const a = rnd() * Math.PI * 2;
    const r = SPHERE.r * Math.cbrt(0.72 + rnd() * 0.28);
    const s = Math.sqrt(1 - u * u);
    sphere.set([Math.cos(a) * s * r, SPHERE.y + u * r, Math.sin(a) * s * r], i * 3);
  }

  return { count, position, target, sphere, color, size, phase };
}
