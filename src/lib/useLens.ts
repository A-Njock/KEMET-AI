import { useEffect, useRef } from 'react';

// Liquid glass for one element: the picture behind it is bent near its rim, like light through a lens.
// An SVG displacement filter is built for the element's exact size and handed to backdrop-filter. Only Chromium
// browsers (Chrome, Edge, Android) accept an SVG filter in backdrop-filter. Everywhere else the element keeps its
// ordinary frosted look from the stylesheet, so nothing breaks (the page marks the element data-lens="on" only when
// the filter is really in use, and the matching styles in index.css key off that).

const NS = 'http://www.w3.org/2000/svg';
let defs: SVGDefsElement | null = null;
let counter = 0;

const canBend = () =>
  typeof navigator !== 'undefined' &&
  /(Chrome|Chromium|Edg)\//.test(navigator.userAgent) && // iOS Chrome says CriOS, so it stays on the fallback
  typeof CSS !== 'undefined' &&
  CSS.supports('backdrop-filter', 'blur(1px)');

function sharedDefs(): SVGDefsElement {
  if (defs && defs.isConnected) return defs;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  defs = document.createElementNS(NS, 'defs');
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return defs;
}

// Displacement map for a pill of size w x h: red is the horizontal push, green the vertical one, 128 means none.
// Inside a band along the rim the push follows the surface normal and grows toward the edge. The sign is flipped so
// the filter draws from the inside of the button, never from outside its box.
function lensMap(w: number, h: number, bezel: number, corner = h / 2): string {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) return '';
  const img = g.createImageData(w, h);
  const r = Math.min(corner, h / 2, w / 2);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // rounded rectangle: a pill when the corner is half the height
      const cx = Math.min(Math.max(x + 0.5, r), w - r);
      const cy = Math.min(Math.max(y + 0.5, r), h - r);
      const vx = x + 0.5 - cx;
      const vy = y + 0.5 - cy;
      const dist = Math.hypot(vx, vy);
      let nx = vx / (dist || 1);
      let ny = vy / (dist || 1);
      let inside = r - dist;
      if (dist === 0) {
        // on a flat side: the nearest edge decides
        const left = x + 0.5;
        const right = w - x - 0.5;
        const top = y + 0.5;
        const bottom = h - y - 0.5;
        const m = Math.min(left, right, top, bottom);
        inside = m;
        nx = m === left ? -1 : m === right ? 1 : 0;
        ny = m === top ? -1 : m === bottom ? 1 : 0;
        if (nx === 0 && ny === 0) ny = 1;
      }
      let dx = 0;
      let dy = 0;
      if (inside < bezel) {
        const t = 1 - Math.max(inside, 0) / bezel;
        const f = Math.pow(t, 1.7);
        dx = nx * f;
        dy = ny * f;
      }
      const i = (y * w + x) * 4;
      img.data[i] = 128 - dx * 127;
      img.data[i + 1] = 128 - dy * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

// strength: how far the rim bends the picture. corner: the element's corner radius (a pill when left out).
// bezel: how wide the bent rim is. finish: the filters that follow the bending.
type Lens = { strength?: number; corner?: number; bezel?: number; finish?: string };

// Turns the glass on for one element; returns the function that takes it off
export function attachLens(
  el: HTMLElement,
  { strength = 26, corner, bezel = 28, finish = 'blur(0.6px) saturate(150%) brightness(1.03)' }: Lens = {},
): () => void {
  if (!canBend()) return () => {};
  const id = `lens-${++counter}`;
  const filter = document.createElementNS(NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const image = document.createElementNS(NS, 'feImage');
  image.setAttribute('x', '0');
  image.setAttribute('y', '0');
  image.setAttribute('result', 'map');
  const shift = document.createElementNS(NS, 'feDisplacementMap');
  shift.setAttribute('in', 'SourceGraphic');
  shift.setAttribute('in2', 'map');
  shift.setAttribute('scale', String(strength));
  shift.setAttribute('xChannelSelector', 'R');
  shift.setAttribute('yChannelSelector', 'G');
  filter.append(image, shift);
  sharedDefs().appendChild(filter);
  
  let size = '';
  let frame = 0;
  const apply = () => {
    const w = Math.round(el.offsetWidth);
    const h = Math.round(el.offsetHeight);
    if (w < 8 || h < 8) {
      // hidden (the link pill is not shown below 1024 px): use the ordinary look
      el.style.backdropFilter = '';
      el.removeAttribute('data-lens');
      size = '';
      return;
    }
    if (`${w}x${h}` === size) return;
    size = `${w}x${h}`;
    // the filter area is wider than the element, or the rim of the picture comes out empty
    filter.setAttribute('x', '-60');
    filter.setAttribute('y', '-60');
    filter.setAttribute('width', String(w + 120));
    filter.setAttribute('height', String(h + 120));
    image.setAttribute('width', String(w));
    image.setAttribute('height', String(h));
    image.setAttribute('href', lensMap(w, h, Math.min(h * 0.6, bezel), corner));
    el.style.backdropFilter = `url(#${id}) ${finish}`;
    el.setAttribute('data-lens', 'on');
  };
  const watch = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(apply);
  });
  watch.observe(el);
  apply();
  
  return () => {
    watch.disconnect();
    cancelAnimationFrame(frame);
    filter.remove();
    el.style.backdropFilter = '';
    el.removeAttribute('data-lens');
  };
}

export function useLens<T extends HTMLElement>(strength = 26, corner?: number) {
  const ref = useRef<T>(null);
  useEffect(() => (ref.current ? attachLens(ref.current, { strength, corner }) : undefined), [strength, corner]);
  return ref;
}
