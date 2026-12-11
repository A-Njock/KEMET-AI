import { useEffect, useRef } from "react";
import styles from "./Cursor.module.css";

// Furtive: few particles, short-lived and faint, so the trail is glimpsed rather than watched
const SPACING = 18; // px of pointer travel per trail particle
const LIFE = 0.35; // seconds a trail particle lives
const BURST = 6; // particles in a click ripple
const ALPHA = 0.26; // peak opacity of a particle
const MAX = 260;

// The logo's own particle colours: blue → plum → maroon on paper, teal → rose → peach on the night scene
const INKS = {
  light: ["#4f63a8", "#6d4f93", "#8c3d6e", "#9a2f45"],
  dark: ["#5fb3c7", "#a58bd0", "#e08a95", "#e6b48f"],
};

type Particle = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string };

// The system's own pointer, followed by a short comet of particles in the logo's colours (mouse devices only).
// A click sends a small particle ripple, like the water.
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = ref.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = { x: -100, y: -100 };
    const lastEmit = { x: -100, y: -100 };
    const particles: Particle[] = [];
    let first = true;
    let last = performance.now();
    let raf = 0;
    let hue = 0;

    const palette = () => (document.documentElement.dataset.theme === "light" ? INKS.light : INKS.dark);

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawn(x: number, y: number, vx: number, vy: number, life: number, size: number) {
      if (particles.length >= MAX) particles.shift();
      const colors = palette();
      hue = (hue + 1) % (colors.length * 6);
      particles.push({ x, y, vx, vy, age: 0, life, size, color: colors[Math.floor(hue / 6)] });
    }

    function move(e: PointerEvent) {
      target.x = e.clientX;
      target.y = e.clientY;
      if (first) {
        lastEmit.x = target.x;
        lastEmit.y = target.y;
        first = false;
      }
      el.dataset.visible = "true";
      if (reduced) return;
      // Particles along the path, evenly spaced however fast the pointer moves
      const dx = target.x - lastEmit.x;
      const dy = target.y - lastEmit.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.min(6, Math.floor(dist / SPACING));
      for (let i = 1; i <= steps; i++) {
        const k = i / steps;
        spawn(
          lastEmit.x + dx * k + (Math.random() - 0.5) * 4,
          lastEmit.y + dy * k + (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8 + 4,
          LIFE * (0.6 + Math.random() * 0.6),
          0.8 + Math.random() * 0.9,
        );
      }
      if (steps) ((lastEmit.x = target.x), (lastEmit.y = target.y));
    }

    function down(e: PointerEvent) {
      if (reduced) return;
      for (let i = 0; i < BURST; i++) {
        const a = (i / BURST) * Math.PI * 2 + Math.random() * 0.3;
        const speed = 30 + Math.random() * 25;
        spawn(e.clientX, e.clientY, Math.cos(a) * speed, Math.sin(a) * speed * 0.55, 0.3 + Math.random() * 0.15, 0.8 + Math.random() * 0.8);
      }
    }
    const leave = () => (el.dataset.visible = "false");

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }
        const drag = Math.pow(0.04, dt); // they slow down as they drift, like dots settling on water
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const t = p.age / p.life;
        ctx.globalAlpha = (1 - t) * (1 - t) * ALPHA; // faint: a hint of the logo, not a second cursor
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={ref} className={styles.root} aria-hidden="true">
      <canvas ref={canvasRef} className={styles.trail} />
    </div>
  );
}
