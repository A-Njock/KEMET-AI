import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { SilkRenderer } from './silkRenderer';
import { DOTTED_PAPER, SILK, VISION_PALETTE } from './theme';
import s from './VisionScene.module.css';
import { useLens } from '../lib/useLens';

function LensCard({ className, children }: { className: string; children: ReactNode }) {
  const ref = useLens<HTMLElement>(26, 26);
  return (
    <article ref={ref} data-clear="" className={className}>
      {children}
    </article>
  );
}

// Notre Vision as one pinned screen that the scroll plays through: three blocks of copy that leave and arrive word
// by word, then two glass cards and the GANP mark in a soft glow. Structure after uberdesigner's "alpha project";
// the moving background is GANP's own WebGL shader (silkRenderer.ts), no images.

export type Card = { title: string; text: string };
// One point of the vision: its short name (for the rail), two-line title, paragraph and two glass cards
export type Block = { short: string; line1: string; line2: string; text: string; cards: [Card, Card]; extra?: ReactNode };

type Timing = { enter?: [number, number]; exit?: [number, number] };
type Point = { from: number; to: number; land: number };
// Each point's words, its cards (which arrive a little ahead of the words), the rail (where each point starts and
// ends in the scroll, and where a click on it lands) and the mark's glow
type Layout = { words: Timing[]; cards: Timing[]; points: Point[]; mark: [number, number] };

// Three points (the values Notre Vision was approved with; Nos Solutions uses the same)
const LAYOUT_3: Layout = {
  words: [{ exit: [0.16, 0.28] }, { enter: [0.38, 0.46], exit: [0.58, 0.68] }, { enter: [0.82, 0.9] }],
  cards: [{ exit: [0.16, 0.28] }, { enter: [0.34, 0.42], exit: [0.58, 0.68] }, { enter: [0.76, 0.84] }],
  points: [
    { from: 0, to: 0.33, land: 0 },
    { from: 0.33, to: 0.75, land: 0.52 },
    { from: 0.75, to: 0.95, land: 1 },
  ],
  mark: [0.7, 0.88],
};
// With a rail link: its segment fills as the linked section's top rises from LINK_START to LINK_END
// (fractions of the window height), and the link is lit once that top passes LINK_ON
const LINK_START = 0.95;
const LINK_END = 0.25;
const LINK_ON = 0.5;
const ENTER_RISE = 24;
const EXIT_LIFT = -16;
const SCROLL_SMOOTHING = 0.09; // per 60 fps frame
const POINTER_SMOOTHING = 0.055;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a || 1));
const damp = (f: number, dt: number) => 1 - Math.pow(1 - f, clamp(dt, 0, 100) / 16.67);

function stateStyle(progress: number, { enter, exit }: Timing) {
  let opacity = 1;
  let y = 0;
  if (enter && progress < enter[1]) {
    const t = smoothstep(invLerp(enter[0], enter[1], progress));
    opacity = t;
    y = lerp(ENTER_RISE, 0, t);
  } else if (exit && progress > exit[0]) {
    const t = smoothstep(invLerp(exit[0], exit[1], progress));
    opacity = 1 - t;
    y = lerp(0, EXIT_LIFT, t);
  }
  return { opacity, y, visible: opacity > 0.002 };
}

// Words of both lines, numbered across the two lines for the staggered reveal
function Words({ text, from }: { text: string; from: number }) {
  const words = text.split(' ');
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <span className={s.word} data-word style={{ '--i': from + i } as CSSProperties}>
            {w}
          </span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </>
  );
}

function CopyBlock({ block, heading, className, id, index, total }: { block: Block; heading: 'h1' | 'h2'; className?: string; id: string; index: number; total: number }) {
  const H = heading;
  const n1 = block.line1.split(' ').length + 1;
  return (
    <section className={`${s.block} ${className ?? ''}`} data-block={id}>
      <div>
      <span className={s.index} aria-hidden="true">
        <span className={s.word} data-word style={{ '--i': 0 } as CSSProperties}>{`0${index} / 0${total}`}</span>
      </span>
      <H className={s.headline}>
        <span className={s.line1}>
          <Words text={block.line1} from={1} />
        </span>
        <span className={s.line2}>
          <Words text={block.line2} from={n1} />
        </span>
      </H>
      </div>
      <div className={s.detail} data-detail>
        <p>{block.text}</p>
        {block.extra}
      </div>
    </section>
  );
}

// Three points. Optional, for a page that continues after the scene (Nos Solutions): `total` counts the steps that live
// below the scene in the "0X / 0N" labels, and `railLinks` adds them to the rail, in order, as links to their sections.
// `art` puts something in the middle of a step (one entry per step), shown on large screens only, at the spot where
// the closing mark gathers.
export default function VisionScene({
  blocks,
  markSrc,
  railLabel,
  total = blocks.length,
  railLinks = [],
  art,
  backdrop = 'silk',
}: {
  blocks: Block[];
  markSrc: string;
  railLabel: string;
  total?: number;
  railLinks?: { short: string; href: string }[];
  art?: (ReactNode | undefined)[];
  backdrop?: 'silk' | 'dots';      // 'dots': still dotted paper instead of the moving silk
}) {
  const layout = LAYOUT_3;
  // Clear glass cards where the backdrop is the plain dotted paper (Nos Solutions); the silk scene keeps its blurred copy
  const clear = backdrop === 'dots';
  const scrollRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLImageElement>(null);
  const artRefs = useRef<(HTMLDivElement | null)[]>([]);
  const railRef = useRef<HTMLElement>(null);
  const [intro, setIntro] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setIntro(true), 80);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const scroll = scrollRef.current;
    const stage = stageRef.current;
    const host = hostRef.current;
    if (!scroll || !stage || !host) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // The canvas is made here, not in JSX, so StrictMode's second mount gets a fresh WebGL context
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    let renderer: SilkRenderer | null = null;
    if (backdrop === 'silk') {
      host.appendChild(canvas);
      try {
        renderer = new SilkRenderer(canvas, SILK[VISION_PALETTE]);
      } catch (e) {
        console.warn('Notre Vision: WebGL background unavailable', e);
      }
    }

    let unit = 1;
    const measure = () => {
      unit = (probeRef.current?.getBoundingClientRect().width ?? 100) / 100;
    };
    measure();

    let target = 0;
    let progress = 0;
    const readScroll = () => {
      const r = scroll.getBoundingClientRect();
      target = clamp(-r.top / Math.max(1, scroll.offsetHeight - window.innerHeight));
    };
    readScroll();

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      if (reduced) return;
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (0.5 - e.clientY / window.innerHeight) * 2;
    };
    const onLeave = () => {
      pointer.tx = 0;
      pointer.ty = 0;
    };
    const onResize = () => {
      measure();
      readScroll();
    };
    window.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('mouseleave', onLeave);

    // One copy block and one card group per point, in order
    const blockEls = layout.words.map((_, k) => stage.querySelector<HTMLElement>(`[data-block="b${k}"]`));
    const cardEls = layout.cards.map((_, k) => stage.querySelector<HTMLElement>(`[data-cards="b${k}"]`));
    const apply = (el: HTMLElement | null, t: Timing) => {
      if (!el) return;
      const st = stateStyle(progress, t);
      el.style.opacity = String(st.opacity);
      el.style.transform = `translate3d(0, ${st.y * unit}px, 0)`;
      el.style.visibility = st.visible ? 'visible' : 'hidden';
    };
    // Every block after the first: words appear one after the other as their entry plays, then the paragraph
    const reveal = (el: HTMLElement | null, enter: [number, number]) => {
      if (!el) return;
      const local = invLerp(enter[0], enter[1], progress);
      const words = el.querySelectorAll<HTMLElement>('[data-word]');
      words.forEach((w, i) => w.style.setProperty('--reveal', String(clamp((local - (i / words.length) * 0.58) / 0.34))));
      el.querySelector<HTMLElement>('[data-detail]')?.style.setProperty('--detail', String(clamp((local - 0.62) / 0.38)));
    };

    // Glass: each card holds a blurred copy of the background canvas behind it
    const glass = () => {
      const src = canvas.getBoundingClientRect();
      if (!src.width) return;
      const scale = canvas.width / src.width;
      stage.querySelectorAll<HTMLCanvasElement>('canvas[data-blur]').forEach((c) => {
        const box = c.parentElement!;
        const r = box.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(box).visibility === 'hidden') return;
        const blur = Number(c.dataset.blur);
        const pad = blur * 2;
        const cssW = r.width + pad * 2;
        const cssH = r.height + pad * 2;
        const w = Math.max(1, Math.round(cssW * scale));
        const h = Math.max(1, Math.round(cssH * scale));
        if (c.width !== w || c.height !== h) {
          c.width = w;
          c.height = h;
        }
        Object.assign(c.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${cssW}px`, height: `${cssH}px` });
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.filter = `blur(${blur * scale}px)`;
        ctx.drawImage(canvas, -(r.left - src.left - pad) * scale, -(r.top - src.top - pad) * scale);
        ctx.filter = 'none';
      });
    };

    const start = performance.now();
    let last = start;
    let raf = 0;
    const phone = window.matchMedia('(max-width: 1023px)');
    // The sections below the scene that the rail links to (in page order); the rail stays through the last one
    const linkTargets = railLinks.map((l) => (l.href.startsWith('#') ? l.href : null));
    const linkTarget = linkTargets[linkTargets.length - 1] ?? null;
    const frame = (now: number) => {
      const dt = Math.max(0, now - last);
      last = now;
      progress = lerp(progress, target, damp(SCROLL_SMOOTHING, dt));
      if (Math.abs(progress - target) < 0.0004) progress = target;
      pointer.x = lerp(pointer.x, pointer.tx, damp(POINTER_SMOOTHING, dt));
      pointer.y = lerp(pointer.y, pointer.ty, damp(POINTER_SMOOTHING, dt));

      if (renderer && renderer.resize(phone.matches ? 1.5 : 2)) {
        renderer.draw(reduced ? 0 : Math.max(0, now - start) / 1000, progress, pointer.x, pointer.y);
      }

      blockEls.forEach((el, k) => apply(el, layout.words[k]));
      cardEls.forEach((el, k) => apply(el, layout.cards[k]));

      // At the very end the footer pushes the stage up: fade the rail out and hold it in place,
      // so it never slides up across the header's menu. With a rail link on a large screen, the rail instead stays
      // fixed through the linked section (the last step, Coût filled and lit) and fades as that section ends.
      const rail = railRef.current;
      if (rail) {
        const shift = Math.max(0, window.innerHeight - scroll.getBoundingClientRect().bottom);
        const target = linkTarget && !phone.matches ? document.querySelector(linkTarget) : null;
        let fade = 1 - clamp(shift / 24);
        if (target) {
          const h = window.innerHeight;
          fade = clamp((target.getBoundingClientRect().bottom - h * 0.55) / (h * 0.2));
          rail.style.position = 'fixed';
          rail.style.translate = '';
        } else {
          rail.style.position = '';
          rail.style.translate = `0 ${shift}px`;
        }
        rail.style.opacity = String(fade);
        rail.style.visibility = fade > 0.002 ? 'visible' : 'hidden';
      }

      // The rail: each segment fills across its point; the current point is highlighted
      // With rail links (sections below the scene), each link's segment fills only as its section scrolls up into
      // view; the last section past the middle of the screen takes the highlight
      const links = [...(railRef.current?.querySelectorAll<HTMLElement>('[data-link]') ?? [])];
      const h = window.innerHeight;
      const tops = links.map((_, k) => {
        const el = linkTargets[k] ? document.querySelector(linkTargets[k]!) : null;
        return el ? el.getBoundingClientRect().top : Infinity;
      });
      let current = -1;
      tops.forEach((top, k) => {
        if (top < h * LINK_ON) current = k;
      });
      const linkOn = current >= 0;
      links.forEach((link, k) => {
        link.style.setProperty('--fill', String(invLerp(h * LINK_START, h * LINK_END, tops[k])));
        link.dataset.active = String(k === current);
      });
      railRef.current?.querySelectorAll<HTMLElement>('[data-point]').forEach((el, i) => {
        const last = i === layout.points.length - 1;
        const pt = layout.points[i];
        el.style.setProperty('--fill', String(invLerp(pt.from, pt.to, progress)));
        const active = progress >= pt.from && (progress < pt.to || (last && !linkOn));
        el.dataset.active = String(active);
        if (active) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
      blockEls.forEach((el, k) => {
        const enter = layout.words[k].enter;
        if (k > 0 && enter) reveal(el, enter);
      });

      // Optional art in the middle of a step: it comes and goes with that step's words
      artRefs.current.forEach((el, k) => {
        if (!el) return;
        const { opacity } = stateStyle(progress, layout.words[k]);
        el.style.opacity = String(opacity);
        el.style.visibility = opacity > 0.002 ? 'visible' : 'hidden';
        el.style.transform = `translate(-50%, -50%) scale(${lerp(0.92, 1, opacity)})`;
      });

      const m = smoothstep(invLerp(layout.mark[0], layout.mark[1], progress));
      if (markRef.current) {
        markRef.current.style.opacity = String(m * 0.95);
        markRef.current.style.transform = `translate(-50%, -50%) scale(${lerp(0.86, 1, m)})`;
      }

      if (renderer) glass();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      renderer?.dispose();
      canvas.remove();
    };
  }, []);

  // A click on the rail scrolls to that point
  const goTo = (i: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: top + layout.points[i].land * (el.offsetHeight - window.innerHeight), behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <main ref={scrollRef} className={s.scroll} data-palette={VISION_PALETTE} data-backdrop={backdrop}>
      <div ref={stageRef} className={s.stage}>
        <div ref={hostRef} className={s.canvas} style={backdrop === 'dots' ? DOTTED_PAPER : undefined} />
        <img ref={markRef} src={markSrc} alt="" className={s.mark} />
        {art?.map(
          (a, k) =>
            a && (
              <div key={k} ref={(el) => void (artRefs.current[k] = el)} className={s.art}>
                {a}
              </div>
            ),
        )}
        <div className={s.shade} />
        <div className={s.content}>
          {blocks.map((_, k) => (
            <div
              key={k}
              data-cards={`b${k}`}
              className={`${s.cards} ${k === 0 ? `${s.cardsFirst} ${intro ? s.introCards : ''}` : ''}`}
            >
              {blocks[k].cards.map((c, i) => {
                const Wrap = clear ? LensCard : 'article';
                return (
                <Wrap key={c.title} className={`${s.card} ${i === 0 ? s.cardLeft : s.cardRight}`}>
                  {!clear && <canvas data-blur="24" aria-hidden="true" />}
                  <div className={s.cardText}>
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                  </div>
                </Wrap>
                );
              })}
            </div>
          ))}
          {blocks.map((b, k) => (
            <CopyBlock
              key={k}
              id={`b${k}`}
              index={k + 1}
              total={total}
              block={b}
              heading={k === 0 ? 'h1' : 'h2'}
              className={k === 0 && intro ? s.intro : ''}
            />
          ))}
        </div>
        <nav ref={railRef} className={s.rail} aria-label={railLabel}>
          {blocks.map((b, i) => (
            <button key={b.short} type="button" data-point={i} className={s.railItem} onClick={() => goTo(i)}>
              <span className={s.railLabel}>{b.short}</span>
              <span className={s.seg}>
                <span className={s.segFill} />
              </span>
            </button>
          ))}
          {railLinks.map((l) => (
            <a key={l.href} href={l.href} className={s.railItem} data-link>
              <span className={s.railLabel}>{l.short}</span>
              <span className={s.seg}>
                <span className={s.segFill} />
              </span>
            </a>
          ))}
        </nav>
        <div ref={probeRef} className={s.probe} />
      </div>
    </main>
  );
}

export const visionStyles = s;
