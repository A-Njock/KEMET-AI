/**
 * Comets that run round the waiting bubble while Anndal writes, then burst when the answer arrives.
 * We adapted the look from the "Cinderloop (Paper)" design: five ink and pigment comets, a ring that
 * fills as we wait, and a shockwave with sparks. We draw it on one canvas over the page.
 *
 * Author: A.Njock
 */
import { useEffect, useRef, type RefObject } from 'react';

const COLOURS = ['43,54,255', '20,20,22', '240,138,85', '139,136,127', '120,133,255'];
const OFFSETS = [0, 0.21, 0.43, 0.61, 0.8];
const SPARK_COUNT = 70;
const GAP = 5; // px between the bubble and the comets' path
const FILL_SECONDS = 8; // the ring is solid after this long
const BURST_SECONDS = 1.3;

type Box = { left: number; top: number; width: number; height: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; lasts: number; r: number; colour: string };

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);

/** The point at fraction s (0 to 1, clockwise) round a pill that wraps the box, and its outward direction. */
function onRim(box: Box, s: number) {
  const r = box.height / 2 + GAP;
  const half = Math.max(0, box.width / 2 + GAP - r);
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const total = 4 * half + 2 * Math.PI * r;
  let l = (((s % 1) + 1) % 1) * total;
  if (l < 2 * half) return { x: cx - half + l, y: cy - r, dx: 0, dy: -1 };
  l -= 2 * half;
  if (l < Math.PI * r) {
    const a = -Math.PI / 2 + l / r;
    return { x: cx + half + r * Math.cos(a), y: cy + r * Math.sin(a), dx: Math.cos(a), dy: Math.sin(a) };
  }
  l -= Math.PI * r;
  if (l < 2 * half) return { x: cx + half - l, y: cy + r, dx: 0, dy: 1 };
  l -= 2 * half;
  const a = Math.PI / 2 + l / r;
  return { x: cx - half + r * Math.cos(a), y: cy + r * Math.sin(a), dx: Math.cos(a), dy: Math.sin(a) };
}

function drawComets(ctx: CanvasRenderingContext2D, box: Box, phase: number, charge: number) {
  ctx.lineCap = 'round';
  // the ring that fills while we wait
  ctx.strokeStyle = `rgba(43,54,255,${0.08 + 0.7 * charge * charge})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(box.left - GAP, box.top - GAP, box.width + 2 * GAP, box.height + 2 * GAP, box.height / 2 + GAP);
  ctx.stroke();

  OFFSETS.forEach((offset, i) => {
    const head = phase + offset;
    const tail = 0.08 + 0.1 * charge;
    for (let k = 18; k > 0; k--) {
      const from = onRim(box, head - (tail * k) / 18);
      const to = onRim(box, head - (tail * (k - 1)) / 18);
      ctx.strokeStyle = `rgba(${COLOURS[i]},${Math.pow(1 - k / 19, 1.5)})`;
      ctx.lineWidth = 1 + 4 * (1 - k / 18);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    const p = onRim(box, head);
    ctx.fillStyle = `rgb(${COLOURS[i]})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, 2 * Math.PI);
    ctx.fill();
  });
}

function makeSparks(box: Box): Spark[] {
  return Array.from({ length: SPARK_COUNT }, (_, k) => {
    const p = onRim(box, Math.random());
    const speed = 140 + Math.random() * 360;
    return {
      x: p.x,
      y: p.y,
      vx: p.dx * speed,
      vy: p.dy * speed,
      life: 0,
      lasts: 0.7 + Math.random() * 0.9,
      r: 2 + Math.random() * 3,
      colour: COLOURS[k % 4],
    };
  });
}

function drawBurst(ctx: CanvasRenderingContext2D, box: Box, sparks: Spark[], progress: number, dt: number) {
  const e = easeOut(progress);
  const grow = GAP + 150 * e;
  ctx.strokeStyle = `rgba(43,54,255,${0.9 * (1 - progress)})`;
  ctx.lineWidth = 3 + 5 * e;
  ctx.beginPath();
  ctx.roundRect(box.left - grow, box.top - grow, box.width + 2 * grow, box.height + 2 * grow, box.height / 2 + grow);
  ctx.stroke();

  for (const q of sparks) {
    q.life += dt / q.lasts;
    if (q.life >= 1) continue;
    q.vx *= Math.exp(-dt * 2.2);
    q.vy = q.vy * Math.exp(-dt * 2.2) + 30 * dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    ctx.fillStyle = `rgba(${q.colour},${Math.pow(1 - q.life, 1.6)})`;
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.r * (1 - q.life * 0.5), 0, 2 * Math.PI);
    ctx.fill();
  }
}

/** `active` is true while we wait. `target` is the waiting bubble the comets run round. */
export default function EmberRim({ target, active }: { target: RefObject<HTMLElement | null>; active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastBox = useRef<Box | null>(null);
  const lastPhase = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // nothing to burst before the first wait
    if (!active && !lastBox.current) return;

    const sparks = active ? [] : makeSparks(lastBox.current!);
    const start = performance.now();
    let previous = start;
    let frame = 0;

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (active) {
        const rect = target.current?.getBoundingClientRect();
        if (rect) {
          const charge = easeInOut(Math.min(1, t / FILL_SECONDS));
          lastBox.current = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
          lastPhase.current += dt * (0.25 + 0.9 * charge);
          drawComets(ctx, lastBox.current, lastPhase.current, charge);
        }
      } else {
        const progress = t / BURST_SECONDS;
        if (progress >= 1) {
          lastBox.current = null;
          ctx.clearRect(0, 0, w, h);
          return;
        }
        drawBurst(ctx, lastBox.current!, sparks, progress, dt);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active, target]);

  return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 w-full h-full pointer-events-none z-[60]" />;
}
