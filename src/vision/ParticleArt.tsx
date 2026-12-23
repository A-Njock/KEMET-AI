import { useEffect, useRef } from 'react';
import {
  BufferGeometry,
  Float32BufferAttribute,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three';
import { buildLogo } from '../landing/lib/logo';
import { mulberry32 } from '../landing/lib/random';
import { GRADIENT, gradient, buildLamp, buildCompass, COMPASS, LAMP, type Shape } from './visionShapes';

// Small particle pieces for the scene's art (Nos Solutions, Notre Vision), printed as ink on the paper the way the landing's light theme
// prints its cube (each point's own hue, deepened). Large screens only; the scene fades each wrapper.
// cube: the landing page's cube (GANP on the front face, the mark on the back), turning slowly (step 01)
// pages: a stack of three documents in the logo's colours, the front one written on, swaying (step 02)
// robot: a small floating assistant with a chat bubble on its chest, waving and blinking (kept, unused)
// compass, lamp: Notre Vision's steps 01 and 02 (built in visionShapes.ts)
export type ParticleShape = 'cube' | 'pages' | 'robot' | 'compass' | 'lamp';

// Three sheets fanned behind one another; the front one carries a title and lines of text
function buildPages(): Shape {
  const W = 3.7;
  const H = 5.0;
  const rnd = mulberry32(41);
  const pts: { p: [number, number, number]; c: [number, number, number]; s: number }[] = [];

  // Each sheet: its offset in the stack and a slight fan
  const sheets = [
    { dx: 0.5, dy: 0.38, z: -0.9, rot: 0.07 },
    { dx: 0.25, dy: 0.19, z: -0.45, rot: 0.035 },
    { dx: 0, dy: 0, z: 0, rot: 0 },
  ];
  const place = (k: number, x: number, y: number, size: number, ink?: number) => {
    const sh = sheets[k];
    const c = Math.cos(sh.rot);
    const s = Math.sin(sh.rot);
    const px = x * c - y * s + sh.dx - 0.25;
    const py = x * s + y * c + sh.dy - 0.19;
    const t = ink ?? (px / W + 0.5) * 0.55 + (py / H + 0.5) * 0.45;
    pts.push({ p: [px, py, sh.z], c: gradient(t), s: size });
  };

  sheets.forEach((_, k) => {
    const front = k === sheets.length - 1;
    // The outline, dense so the sheet reads as a crisp edge
    for (let i = 0; i < (front ? 1500 : 1100); i++) {
      const side = Math.floor(rnd() * 4);
      const u = rnd() * 2 - 1;
      const j = (rnd() - 0.5) * 0.04;
      if (side === 0) place(k, (u * W) / 2, H / 2 + j, 1.4 + rnd() * 1.2);
      else if (side === 1) place(k, (u * W) / 2, -H / 2 + j, 1.4 + rnd() * 1.2);
      else if (side === 2) place(k, -W / 2 + j, (u * H) / 2, 1.4 + rnd() * 1.2);
      else place(k, W / 2 + j, (u * H) / 2, 1.4 + rnd() * 1.2);
    }
    // A sparse paper surface
    for (let i = 0; i < (front ? 900 : 500); i++)
      place(k, (rnd() - 0.5) * W, (rnd() - 0.5) * H, 1.1 + rnd() * 1.0);
  });

  // Writing on the front sheet: a title, then lines of varying length in paragraphs
  const left = -W / 2 + 0.42;
  const right = W / 2 - 0.42;
  const line = (y: number, end: number, count: number, thick: number, ink: number) => {
    for (let i = 0; i < count; i++)
      place(2, left + rnd() * (end - left), y + (rnd() - 0.5) * thick, 1.5 + rnd() * 1.3, ink + (rnd() - 0.5) * 0.12);
  };
  line(H / 2 - 0.6, left + (right - left) * 0.62, 700, 0.2, 0.85);
  const lengths = [1, 0.94, 0.98, 0.7, 0, 1, 0.9, 0.96, 0.55, 0, 0.98, 0.82];
  let y = H / 2 - 1.15;
  for (const len of lengths) {
    if (len) line(y, left + (right - left) * len, 260, 0.07, 0.15 + rnd() * 0.25);
    y -= len ? 0.27 : 0.18;
  }

  const n = pts.length;
  const target = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const phase = new Float32Array(n);
  pts.forEach((q, i) => {
    target.set([q.p[0] * PAGES_SCALE, q.p[1] * PAGES_SCALE, q.p[2] * PAGES_SCALE], i * 3);
    color.set(q.c, i * 3);
    size[i] = q.s;
    phase[i] = rnd() * 20;
  });
  return { target, color, size, phase };
}

// The robot, in world units before ROBOT_SCALE: head with eyes, smile and antenna; torso with a chat bubble; one arm
// at rest, one raised to wave (pivoting at ROBOT.shoulder); no legs, it floats above a faint ring
const ROBOT = { shoulder: [1.55, 0.55] as [number, number], eyeY: 2.45 };
const ROBOT_SCALE = 1.08; // brings it to the cube's apparent size

function buildRobot(): Shape {
  const rnd = mulberry32(7);
  const pts: { p: [number, number, number]; c: [number, number, number]; s: number; part: number }[] = [];
  const add = (p: [number, number, number], c: [number, number, number], s = 1.3 + rnd() * 1.3, part = 0) =>
    pts.push({ p, c, s, part });
  // Colour from the logo's gradient by height (teal at the base, peach at the top), unless given
  const tone = (y: number) => gradient(0.12 + ((y + 2.6) / 6.6) * 0.8);

  // A box's surface, a third of its points pushed onto its edges so the outline stays crisp
  const box = (cx: number, cy: number, cz: number, w: number, h: number, d: number, n: number) => {
    const half = [w / 2, h / 2, d / 2];
    for (let i = 0; i < n; i++) {
      const p = [(rnd() * 2 - 1) * half[0], (rnd() * 2 - 1) * half[1], (rnd() * 2 - 1) * half[2]];
      const axis = Math.floor(rnd() * 3);
      p[axis] = (rnd() < 0.5 ? -1 : 1) * half[axis];
      if (rnd() < 0.36) {
        const a2 = (axis + 1 + Math.floor(rnd() * 2)) % 3;
        p[a2] = (rnd() < 0.5 ? -1 : 1) * half[a2];
      }
      add([cx + p[0], cy + p[1], cz + p[2]], tone(cy + p[1]));
    }
  };
  const ball = (cx: number, cy: number, cz: number, r: number, n: number, c?: [number, number, number], part = 0) => {
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1;
      const a = rnd() * Math.PI * 2;
      const q = Math.sqrt(1 - u * u);
      add([cx + Math.cos(a) * q * r, cy + u * r, cz + Math.sin(a) * q * r], c ?? tone(cy), undefined, part);
    }
  };
  // A tube between two points (arms, neck, antenna)
  const tube = (a: number[], b: number[], r: number, n: number, part = 0) => {
    for (let i = 0; i < n; i++) {
      const t = rnd();
      const ang = rnd() * Math.PI * 2;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = a[2] + (b[2] - a[2]) * t;
      add([x + Math.cos(ang) * r, y, z + Math.sin(ang) * r], tone(y), undefined, part);
    }
  };
  // A filled ellipse on a front face (eyes)
  const disc = (cx: number, cy: number, z: number, rx: number, ry: number, n: number, c: [number, number, number], part = 0) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd());
      add([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, z], c, 1.6 + rnd() * 1.4, part);
    }
  };

  const ink: [number, number, number] = GRADIENT[0];
  const rose: [number, number, number] = GRADIENT[2];

  // Head, ears, eyes, smile, antenna
  box(0, 2.35, 0, 2.6, 1.9, 1.8, 3600);
  ball(-1.42, 2.35, 0, 0.26, 260);
  ball(1.42, 2.35, 0, 0.26, 260);
  disc(-0.55, ROBOT.eyeY, 0.92, 0.26, 0.3, 520, ink, 2);
  disc(0.55, ROBOT.eyeY, 0.92, 0.26, 0.3, 520, ink, 2);
  for (let i = 0; i < 320; i++) {
    const a = Math.PI * (1.18 + rnd() * 0.64);
    add([Math.cos(a) * 0.55, 2.2 + Math.sin(a) * 0.32 + (rnd() - 0.5) * 0.05, 0.92], GRADIENT[1], 1.4 + rnd() * 1.1);
  }
  tube([0, 3.3, 0], [0, 3.85, 0], 0.04, 160);
  ball(0, 4.0, 0, 0.2, 320, rose);

  // Neck and torso
  tube([0, 1.0, 0], [0, 1.4, 0], 0.32, 260);
  box(0, -0.15, 0, 2.7, 2.3, 1.6, 3600);

  // The chat bubble on the chest: a rounded outline, a tail and three dots
  const bw = 1.3;
  const bh = 0.78;
  const by = 0.0;
  for (let i = 0; i < 900; i++) {
    const t = rnd() * 2 * (bw + bh);
    let x: number;
    let y: number;
    if (t < bw) (x = -bw / 2 + t, y = bh / 2);
    else if (t < bw + bh) (x = bw / 2, y = bh / 2 - (t - bw));
    else if (t < 2 * bw + bh) (x = bw / 2 - (t - bw - bh), y = -bh / 2);
    else (x = -bw / 2, y = -bh / 2 + (t - 2 * bw - bh));
    add([x + (rnd() - 0.5) * 0.04, by + y + (rnd() - 0.5) * 0.04, 0.82], GRADIENT[1], 1.5 + rnd() * 1.2);
  }
  for (let i = 0; i < 140; i++) {
    const t = rnd();
    add([-0.32 - t * 0.2, by - bh / 2 - t * 0.28, 0.82], GRADIENT[1], 1.5 + rnd() * 1.2);
  }
  for (const dx of [-0.34, 0, 0.34]) disc(dx, by, 0.82, 0.08, 0.08, 120, rose);

  // Arms: the left at rest, the right raised to wave
  tube([-1.5, 0.6, 0], [-1.95, -1.0, 0], 0.17, 700);
  ball(-2.0, -1.2, 0, 0.27, 300);
  const [sx, sy] = ROBOT.shoulder;
  tube([sx, sy, 0], [sx + 0.75, sy + 1.25, 0], 0.17, 700, 1);
  ball(sx + 0.82, sy + 1.48, 0, 0.29, 320, undefined, 1);

  // Floating: the body tapers to a small base above a faint ring
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 1.05 + (rnd() - 0.5) * 0.08;
    add([Math.cos(a) * r, -2.35, Math.sin(a) * r * 0.85], GRADIENT[0], 1.1 + rnd() * 0.9);
  }
  box(0, -1.55, 0, 1.4, 0.5, 1.0, 700);

  const n = pts.length;
  const target = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const phase = new Float32Array(n);
  const part = new Float32Array(n);
  pts.forEach((q, i) => {
    target.set([q.p[0] * ROBOT_SCALE, (q.p[1] - 0.7) * ROBOT_SCALE, q.p[2] * ROBOT_SCALE], i * 3);
    color.set(q.c, i * 3);
    size[i] = q.s;
    phase[i] = rnd() * 20;
    part[i] = q.part;
  });
  return { target, color, size, phase, part };
}

const SPIN = 0.108; // rad/s, as on the landing
const TILT = { x: 0.34, z: 0.08 }; // the landing cube's resting tilt
const SWAY = { speed: 0.4, angle: 0.42 }; // the pages turn to and fro: from behind they would read mirrored
const INK_DEPTH = 0.55; // as the landing's light theme
const MAX_PIXEL_RATIO = 2;
// Every piece turns towards the pointer: at most this much (rad) about x (up/down) and y (left/right), reached when the
// pointer is REACH of the window's half-width (or half-height) away from the piece's centre
const FOLLOW = { x: 0.5, y: 0.75 };
const REACH = 0.6;
const PAGES_SCALE = 1.4; // brings the stack to the cube's apparent size

const vertex = /* glsl */ `
attribute float aSize, aPhase, aPart;
attribute vec3 aTarget, aColor;
uniform float uTime, uPixelRatio, uScale, uEyeY;
uniform vec2 uShoulder, uPulse, uPivot;
varying float vDepth, vGlow;
varying vec3 vColor;

void main() {
  vColor = aColor;
  vec3 p = aTarget;
  // The waving arm turns to and fro about its shoulder
  if (aPart > 0.5 && aPart < 1.5) {
    float a = sin(uTime * 2.4) * 0.32;
    vec2 d = p.xy - uShoulder;
    p.xy = uShoulder + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
  }
  // The eyes blink every four seconds
  if (aPart > 1.5 && aPart < 2.5) {
    float f = fract(uTime / 4.0 + 0.3);
    float blink = smoothstep(0.95, 0.965, f) * (1.0 - smoothstep(0.975, 0.99, f));
    p.y = uEyeY + (p.y - uEyeY) * mix(1.0, 0.08, blink);
  }
  // The lamp's rays breathe out and back from the bulb
  float fade = 1.0;
  if (aPart > 2.5 && aPart < 3.5) {
    float b = 0.5 + 0.5 * sin(uTime * 1.6);
    p.xy = uPulse + (p.xy - uPulse) * (1.0 + 0.07 * b);
    fade = 0.55 + 0.45 * b;
  }
  // The compass needle trembles, swings and settles back on north, every seven seconds
  if (aPart > 3.5 && aPart < 4.5) {
    float c = mod(uTime, 7.0);
    float a = 0.55 * exp(-c * 0.85) * sin(c * 4.2);
    vec2 d = p.xy - uPivot;
    p.xy = uPivot + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vDepth = clamp((-mv.z - 15.0) / 6.0, 0.0, 1.0);
  vGlow = (0.7 + 0.3 * sin(aPhase + uTime * 1.4)) * fade;
  gl_PointSize = aSize * mix(1.15, 0.8, vDepth) * uPixelRatio * uScale;
}`;

const fragment = /* glsl */ `
varying float vDepth, vGlow;
varying vec3 vColor;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, d);
  if (a < 0.01) discard;
  vec3 ink = vColor / max(max(vColor.r, vColor.g), max(vColor.b, 0.0001)) * ${INK_DEPTH.toFixed(2)};
  gl_FragColor = vec4(ink, a * vGlow * mix(0.85, 0.3, vDepth));
}`;

// phones: also drawn on small screens (elsewhere the pieces are for large screens only)
export default function SolutionsParticles({ shape, phones = false }: { shape: ParticleShape; phones?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || (!phones && !window.matchMedia('(min-width: 1024px)').matches)) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let disposed = false;
    let raf = 0;
    let onScreen = true; // nothing is drawn while the piece is scrolled out of view
    const watcher = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
    watcher.observe(host);
    let renderer: WebGLRenderer | null = null;
    let geometry: BufferGeometry | null = null;
    let material: ShaderMaterial | null = null;

    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false });
    } catch {
      watcher.disconnect();
      return;
    }
    const canvas = renderer.domElement;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    host.appendChild(canvas);

    const scene = new Scene();
    const camera = new PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(0, 0, 18);

    const size = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h || !renderer) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (material) material.uniforms.uScale.value = h / 340;
    };

    // The cube's wordmark is drawn in Figtree: wait for it, or the front face falls back to another font
    const build = (): Promise<Shape> =>
      shape === 'pages'
        ? Promise.resolve(buildPages())
        : shape === 'robot'
          ? Promise.resolve(buildRobot())
          : shape === 'compass'
              ? Promise.resolve(buildCompass())
            : shape === 'lamp'
              ? Promise.resolve(buildLamp())
              : (document.fonts?.load('700 150px "Figtree"').catch(() => undefined) ?? Promise.resolve()).then(() =>
            buildLogo(true),
          );
    build()
      .then((data) => {
        if (disposed || !renderer) return;
        geometry = new BufferGeometry();
        geometry.setAttribute('position', new Float32BufferAttribute(data.target, 3));
        geometry.setAttribute('aTarget', new Float32BufferAttribute(data.target, 3));
        geometry.setAttribute('aColor', new Float32BufferAttribute(data.color, 3));
        geometry.setAttribute('aSize', new Float32BufferAttribute(data.size, 1));
        geometry.setAttribute('aPhase', new Float32BufferAttribute(data.phase, 1));
        geometry.setAttribute('aPart', new Float32BufferAttribute(data.part ?? new Float32Array(data.size.length), 1));
        material = new ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: renderer.getPixelRatio() },
            uScale: { value: 1 },
            uShoulder: { value: new Vector2(ROBOT.shoulder[0] * ROBOT_SCALE, (ROBOT.shoulder[1] - 0.7) * ROBOT_SCALE) },
            uEyeY: { value: (ROBOT.eyeY - 0.7) * ROBOT_SCALE },
            uPulse: { value: new Vector2(0, (LAMP.center - 0.8) * 0.98) },
            uPivot: { value: new Vector2(0, COMPASS.shiftY * COMPASS.scale) },
          },
          vertexShader: vertex,
          fragmentShader: fragment,
          transparent: true,
          depthWrite: false,
          blending: NormalBlending,
        });
        const points = new Points(geometry, material);
        points.frustumCulled = false;
        if (shape === 'pages') points.rotation.set(0.1, -0.3, 0);
        else if (shape === 'robot') points.rotation.set(0.08, -0.25, 0);
        else if (shape !== 'cube') points.rotation.set(0.08, 0, 0);
        else points.rotation.set(TILT.x, 0.5, TILT.z);
        scene.add(points);
        size();

        const t0 = performance.now();
        let prev = t0;
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          if (!onScreen) return;
          // The scene fades the wrapper out after step 01: stop drawing once it is gone
          if (Number(getComputedStyle(host.parentElement ?? host).opacity) < 0.002) return;
          const t = (now - t0) / 1000;
          const dt = Math.min(0.1, (now - prev) / 1000);
          prev = now;
          // Eased towards the pointer: about a third of a second to catch up, so the turn feels light, never jerky
          const ease = 1 - Math.exp(-dt * 3);
          look.x += (aim.x - look.x) * ease;
          look.y += (aim.y - look.y) * ease;
          if (!reduced) {
            // Each piece's own motion (a sway, or the cube's slow spin), plus the turn towards the pointer
            const turnY = look.x * FOLLOW.y;
            const turnX = look.y * FOLLOW.x;
            if (shape === 'pages') {
              points.rotation.y = -0.3 + Math.sin(t * SWAY.speed) * SWAY.angle * 0.6 + turnY;
              points.rotation.x = 0.1 + turnX;
            } else if (shape === 'robot') {
              // Turns a little to and fro, never its back to the reader, and bobs as it floats
              points.rotation.y = -0.15 + Math.sin(t * 0.35) * 0.25 + turnY;
              points.rotation.x = 0.08 + turnX;
              points.position.y = Math.sin(t * 1.1) * 0.12;
            } else if (shape === 'compass' || shape === 'lamp') {
              points.rotation.y = Math.sin(t * 0.35) * 0.12 + turnY;
              points.rotation.x = 0.08 + turnX;
            } else {
              points.rotation.y = 0.5 + t * SPIN + turnY;
              points.rotation.x = TILT.x + turnX * 0.5; // the cube fills its frame: tilting it less keeps its corners in
            }
          }
          material!.uniforms.uTime.value = reduced ? 0 : t;
          renderer!.render(scene, camera);
        };
        raf = requestAnimationFrame(frame);
        canvas.style.opacity = '1';
      })
      .catch(() => undefined);

    // The pointer, relative to the piece's centre, from -1 to 1 (every piece turns towards it)
    const aim = { x: 0, y: 0 };
    const look = { x: 0, y: 0 };
    const point = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      aim.x = clamp((e.clientX - (r.left + r.width / 2)) / ((window.innerWidth / 2) * REACH));
      aim.y = clamp((e.clientY - (r.top + r.height / 2)) / ((window.innerHeight / 2) * REACH));
    };
    const away = () => ((aim.x = 0), (aim.y = 0));
    if (!reduced) {
      window.addEventListener('pointermove', point, { passive: true });
      document.documentElement.addEventListener('pointerleave', away);
    }

    window.addEventListener('resize', size);
    return () => {
      window.removeEventListener('pointermove', point);
      document.documentElement.removeEventListener('pointerleave', away);
      disposed = true;
      watcher.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
      canvas.remove();
    };
  }, [shape, phones]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="h-full w-full [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full [&>canvas]:opacity-0 [&>canvas]:transition-opacity [&>canvas]:duration-1000"
    />
  );
}
