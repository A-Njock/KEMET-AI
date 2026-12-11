import { mulberry32 } from '../landing/lib/random';

// Particle shapes for the scene's art (ParticleArt.tsx): Notre Vision's pieces, and the shared toolkit.
// World units; each shape fits a box of about ±3.6 so it reads at the size of the landing's cube.

type V3 = [number, number, number];
type RGB = [number, number, number];

// part (optional, per point): 1 waving arm (robot), 2 blinking eyes (robot), 3 pulsing about uPulse (lamp rays);
// 0 or absent: rigid
export type Shape = {
  target: Float32Array;
  color: Float32Array;
  size: Float32Array;
  phase: Float32Array;
  part?: Float32Array;
};

// The logo's gradient: slate-teal, plum, rose, peach
export const GRADIENT: RGB[] = [
  [0.17, 0.37, 0.44],
  [0.42, 0.32, 0.49],
  [0.85, 0.45, 0.49],
  [0.85, 0.63, 0.49],
];
export function gradient(t: number): RGB {
  const x = Math.min(0.999, Math.max(0, t)) * (GRADIENT.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = GRADIENT[i];
  const b = GRADIENT[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
const [TEAL, PLUM, ROSE, PEACH] = GRADIENT;

// A small kit of samplers that all write into one point list
function kit(seed: number) {
  const rnd = mulberry32(seed);
  const pts: { p: V3; c: RGB; s: number; part: number }[] = [];
  const size = () => 1.3 + rnd() * 1.3;
  const add = (p: V3, c: RGB, s = size(), part = 0) => pts.push({ p, c, s, part });

  // Two unit vectors square to a direction, for tubes in any direction
  const basis = (d: V3): [V3, V3] => {
    const up: V3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u: V3 = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
    const lu = Math.hypot(...u);
    u[0] /= lu;
    u[1] /= lu;
    u[2] /= lu;
    const v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    return [u, v];
  };

  return {
    rnd,
    add,
    // The surface of a tube from a to b, radius r (r1 at b if given), with rounded ends
    tube(a: V3, b: V3, r: number, n: number, color: (t: number) => RGB, r1 = r, part = 0) {
      const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const len = Math.hypot(...d) || 1;
      const dn: V3 = [d[0] / len, d[1] / len, d[2] / len];
      const [u, v] = basis(dn);
      for (let i = 0; i < n; i++) {
        const t = rnd();
        const rr = r + (r1 - r) * t;
        const ang = rnd() * Math.PI * 2;
        const c = Math.cos(ang) * rr;
        const s = Math.sin(ang) * rr;
        add(
          [a[0] + d[0] * t + u[0] * c + v[0] * s, a[1] + d[1] * t + u[1] * c + v[1] * s, a[2] + d[2] * t + u[2] * c + v[2] * s],
          color(t),
          undefined,
          part,
        );
      }
    },
    // The surface of an ellipsoid
    ellipsoid(c: V3, rx: number, ry: number, rz: number, n: number, color: (p: V3) => RGB, keep?: (p: V3) => boolean) {
      for (let i = 0; i < n; i++) {
        const u = rnd() * 2 - 1;
        const a = rnd() * Math.PI * 2;
        const q = Math.sqrt(1 - u * u);
        const p: V3 = [c[0] + Math.cos(a) * q * rx, c[1] + u * ry, c[2] + Math.sin(a) * q * rz];
        if (!keep || keep(p)) add(p, color(p));
      }
    },
    // A filled ellipse facing the viewer
    disc(cx: number, cy: number, z: number, rx: number, ry: number, n: number, c: RGB) {
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(rnd());
        add([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, z], c, 1.5 + rnd() * 1.3);
      }
    },
    // A straight line of points (outlines, text lines)
    line(a: V3, b: V3, n: number, c: RGB, jitter = 0.04, part = 0) {
      for (let i = 0; i < n; i++) {
        const t = rnd();
        add(
          [a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * jitter, a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * jitter, a[2] + (b[2] - a[2]) * t],
          c,
          1.4 + rnd() * 1.2,
          part,
        );
      }
    },
    finish(scale: number, shiftY: number): Shape {
      const n = pts.length;
      const out: Shape = {
        target: new Float32Array(n * 3),
        color: new Float32Array(n * 3),
        size: new Float32Array(n),
        phase: new Float32Array(n),
        part: new Float32Array(n),
      };
      pts.forEach((q, i) => {
        out.target.set([q.p[0] * scale, (q.p[1] + shiftY) * scale, q.p[2] * scale], i * 3);
        out.color.set(q.c, i * 3);
        out.size[i] = q.s;
        out.phase[i] = rnd() * 20;
        out.part![i] = q.part;
      });
      return out;
    },
  };
}

// Confiance, "au service de vos objectifs": a compass. A round case in the logo's gradient with its loop on top, tick
// marks, and a diamond needle (rose north, teal south) that now and then trembles and settles back on north (part 4,
// turned about the centre in ParticleArt's shader). Faces the viewer, centred on the origin.
export function buildCompass(): Shape {
  const k = kit(13);
  const R = 2.35; // case radius
  // A torus in the viewer's plane (x, y), radius rad, tube r; colour runs round and back, so it has no seam
  const torus = (cx: number, cy: number, rad: number, r: number, n: number, from: number, to: number) => {
    for (let i = 0; i < n; i++) {
      const phi = k.rnd() * Math.PI * 2;
      const psi = k.rnd() * Math.PI * 2;
      const rr = rad + Math.cos(psi) * r;
      const t = from + (to - from) * (0.5 - 0.5 * Math.cos(phi - Math.PI / 2));
      k.add([cx + Math.cos(phi) * rr, cy + Math.sin(phi) * rr, Math.sin(psi) * r], gradient(t), 1.1 + k.rnd() * 1.0);
    }
  };

  torus(0, 0, R, 0.16, 6000, 0.05, 0.75); // the case
  torus(0, 0, R - 0.36, 0.03, 1300, 0.3, 0.55); // the bezel
  torus(0, R + 0.5, 0.32, 0.07, 650, 0.05, 0.25); // the loop on top
  k.tube([0, R + 0.12, 0], [0, R + 0.2, 0], 0.13, 160, () => TEAL); // the stem joining it

  // The dial: 16 ticks, the four cardinal ones longer; a small peach triangle marks north
  const r0 = R - 0.48;
  for (let i = 1; i < 16; i++) {
    const a = Math.PI / 2 - (i / 16) * Math.PI * 2;
    const long = i % 4 === 0;
    const r1 = r0 - (long ? 0.38 : 0.18);
    k.line([Math.cos(a) * r0, Math.sin(a) * r0, 0], [Math.cos(a) * r1, Math.sin(a) * r1, 0], long ? 70 : 30, PLUM, 0.03);
  }
  // North: a filled triangle in place of the tick, its tip towards the case
  for (let i = 0; i < 220; i++) {
    const t = Math.sqrt(k.rnd()); // denser towards the base, so the fill is even
    const y = r0 - t * 0.4;
    const x = (k.rnd() * 2 - 1) * 0.17 * t;
    k.add([x, y, 0], PEACH, 1.3 + k.rnd() * 0.8);
  }

  // The needle: two flat triangles, filled (part 4)
  const half = (tipY: number, n: number, c: RGB) => {
    for (let i = 0; i < n; i++) {
      let u = k.rnd();
      let v = k.rnd();
      if (u + v > 1) ((u = 1 - u), (v = 1 - v));
      // Vertices (-w, 0), (w, 0), (0, tipY)
      const w = 0.3;
      const x = -w * (1 - u - v) + w * u;
      const y = tipY * v;
      k.add([x, y, (k.rnd() - 0.5) * 0.06], c, 1.0 + k.rnd() * 0.9, 4);
    }
  };
  half(1.6, 1500, ROSE);
  half(-1.6, 1500, TEAL);
  k.ellipsoid([0, 0, 0.05], 0.13, 0.13, 0.08, 200, () => PEACH); // the pivot

  return k.finish(COMPASS.scale, COMPASS.shiftY);
}
// Scaled to the lamp's apparent height (about 180 px at 1440 x 900, rays included); shifted down so case and loop
// together sit centred. ParticleArt turns the needle about its pivot, which the shift moves to (0, shiftY * scale).
export const COMPASS = { scale: 1.0, shiftY: -0.37 };

// Démystifier: a lamp. A pear-shaped bulb with its glowing filament, a screw base, and rays that pulse
export const LAMP = { center: 0.9 }; // the bulb's centre, before scale and shift
export function buildLamp(): Shape {
  const k = kit(23);
  const c = LAMP.center;
  const R = 1.65;
  const glass = (p: V3) => gradient(0.15 + ((p[1] + 1) / 3.6) * 0.45);

  // The bulb's glass: a sphere down to its widest low point, then a neck narrowing to the base
  k.ellipsoid([0, c, 0], R, R, R, 3600, glass, (p) => p[1] > -0.05);
  for (let i = 0; i < 1300; i++) {
    const t = k.rnd();
    const y = -0.05 - t * 0.95;
    const r = 1.29 - (1.29 - 0.72) * Math.sin((t * Math.PI) / 2);
    const a = k.rnd() * Math.PI * 2;
    k.add([Math.cos(a) * r, y, Math.sin(a) * r], glass([0, y, 0]));
  }

  // The screw base: a cylinder with ridges, then the contact
  for (let i = 0; i < 1500; i++) {
    const y = -1.0 - k.rnd() * 0.95;
    const a = k.rnd() * Math.PI * 2;
    const ridge = 0.06 * Math.max(0, Math.sin(((y + 1) / 0.95) * Math.PI * 4));
    k.add([Math.cos(a) * (0.72 + ridge), y, Math.sin(a) * (0.72 + ridge)], TEAL);
  }
  k.ellipsoid([0, -2.05, 0], 0.36, 0.16, 0.36, 260, () => TEAL);

  // The filament: two posts and a zigzag between them, in warm light
  k.line([-0.32, -0.8, 0], [-0.32, 0.65, 0], 160, PLUM);
  k.line([0.32, -0.8, 0], [0.32, 0.65, 0], 160, PLUM);
  const zig = 7;
  for (let i = 0; i < zig; i++) {
    const x0 = -0.32 + (0.64 * i) / zig;
    const x1 = -0.32 + (0.64 * (i + 1)) / zig;
    k.line([x0, i % 2 ? 0.85 : 0.65, 0], [x1, i % 2 ? 0.65 : 0.85, 0], 70, PEACH, 0.03);
  }

  // Rays around the top of the bulb; they pulse out and back (part 3)
  for (let i = 0; i < 9; i++) {
    const a = (-25 + (230 / 8) * i) * (Math.PI / 180);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    k.line([dx * 2.15, c + dy * 2.15, 0], [dx * 2.85, c + dy * 2.85, 0], 140, i % 2 ? ROSE : PEACH, 0.05, 3);
  }

  return k.finish(0.98, -0.8);
}
