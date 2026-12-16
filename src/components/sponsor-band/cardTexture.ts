import * as THREE from 'three';

export interface BandSponsor {
  name: string;
  category: string;
  address: string;
  phone: string;
  tel: string;
  website: string;
  photo: string;
  tagline: string;
  placeholder?: boolean;      // an empty slot, shown until the owner lists real companies
}

const W = 1040;     // as wide as two of the earlier 640 x 400 cards, to match the card shape in bandScene
const H = 400;
// Colours of the Anndal palette, one picked per company so cards without a photo still differ
const TINTS: Array<[string, string]> = [
  ['#622504', '#AC571C'], ['#8A5A12', '#EBA01C'], ['#3F2A14', '#B8892A'], ['#7A2E0E', '#D9822B'], ['#4D1806', '#9A6A2A'],
];

function pick(name: string): [string, string] {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function paint(ctx: CanvasRenderingContext2D, s: BandSponsor, image: HTMLImageElement | null) {
  const [a, b] = pick(s.name + s.category);
  if (image) {
    const k = Math.max(W / image.width, H / image.height);
    ctx.drawImage(image, (W - image.width * k) / 2, (H - image.height * k) / 2, image.width * k, image.height * k);
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.font = '700 300px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    if (!s.placeholder) ctx.fillText(s.name.replace(/[^\p{L}]/gu, '').slice(0, 2).toUpperCase(), W - 30, 320);
    ctx.textAlign = 'left';
  }
  const shade = ctx.createLinearGradient(0, H * 0.35, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.78)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#F4C873';
  ctx.font = '600 40px Inter, system-ui, sans-serif';
  ctx.fillText((s.category || '').toUpperCase(), 40, H - 176);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 78px Inter, system-ui, sans-serif';
  wrap(ctx, s.name, W - 80, 2).forEach((l, i) => ctx.fillText(l, 40, H - 96 + i * 84));
}

/** A texture for one sponsor: drawn at once, redrawn with the photo when it arrives. */
export function sponsorTexture(s: BandSponsor, photoUrl: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  paint(ctx, s, null);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace; // the card shader writes the colours as they are
  texture.anisotropy = 8;
  if (photoUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      paint(ctx, s, img);
      texture.needsUpdate = true;
    };
    img.src = photoUrl;
  }
  return texture;
}
