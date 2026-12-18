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
function lensMap(w: number, h: number, bezel: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) return '';
  const img = g.createImageData(w, h);
  const r = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = Math.min(Math.max(x + 0.5, r), w - r);
      const vx = x + 0.5 - cx;
      const vy = y + 0.5 - h / 2;
      const dist = Math.hypot(vx, vy) || 1;
      const inside = r - dist;
      let dx = 0;
      let dy = 0;
      if (inside < bezel) {
        const t = 1 - Math.max(inside, 0) / bezel;
        const f = Math.pow(t, 1.7);
        dx = (vx / dist) * f;
        dy = (vy / dist) * f;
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

export function useLens<T extends HTMLElement>(strength = 26) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !canBend()) return;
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
      filter.setAttribute('width', String(w));
      filter.setAttribute('height', String(h));
      image.setAttribute('width', String(w));
      image.setAttribute('height', String(h));
      image.setAttribute('href', lensMap(w, h, Math.min(h * 0.6, 28)));
      el.style.backdropFilter = `url(#${id}) blur(0.6px) saturate(150%) brightness(1.03)`;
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
  }, [strength]);

  return ref;
}
