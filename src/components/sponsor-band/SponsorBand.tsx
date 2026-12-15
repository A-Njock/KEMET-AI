import { useEffect, useRef, useState } from 'react';
import { createBand, type Band } from './bandScene';
import type { BandSponsor } from './cardTexture';

interface Props {
  sponsors: BandSponsor[];
  rotateSeconds: number;
  hideAfterSeconds: number;      // 0 = stays
  french: boolean;
  photoBase: string;             // where /sponsor-photos/... lives (the brain)
}

/**
 * The recommended-professionals band under an answer: the Walking Gallery strip (sponsor cards drifting past, a half-body figure
 * in the corner) with the company in the spot written out above it. It is always labelled as an advertisement.
 */
export default function SponsorBand({ sponsors, rotateSeconds, hideAfterSeconds, french, photoBase }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const band = useRef<Band | null>(null);
  const [spot, setSpot] = useState<{ i: number; held: boolean }>({ i: 0, held: false });
  const [visible, setVisible] = useState(true);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [cheer, setCheer] = useState(false);          // the figure hops while the pointer is over "Appeler"
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!hideAfterSeconds) return;
    const timer = setTimeout(() => setVisible(false), hideAfterSeconds * 1000);
    return () => clearTimeout(timer);
  }, [hideAfterSeconds]);

  useEffect(() => {
    if (!visible || !stage.current || !canvas.current || sponsors.length === 0) return;
    try {
      band.current = createBand(stage.current, canvas.current, {
        sponsors,
        photoUrl: (p) => (p.startsWith('/') ? photoBase + p : p),
        rotateSeconds,
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onSpot: (i, held) => setSpot({ i: i ?? 0, held }),
      });
    } catch {
      setSceneFailed(true);                      // no WebGL: the written details still show
    }
    return () => { band.current?.destroy(); band.current = null; };
  }, [visible, sponsors, rotateSeconds, photoBase]);

  if (!visible || sponsors.length === 0) return null;
  const s = sponsors[spot.i % sponsors.length];

  return (
    <aside
      aria-label={french ? 'Annonce : professionnel recommandé' : 'Advertisement: recommended professional'}
      className="rounded-xl border border-[#622504]/[0.07] bg-[#FCFAF7]/70 overflow-hidden opacity-80 hover:opacity-100 transition-opacity duration-500 animate-fade-in"
      style={{ animationDelay: '1.5s', animationFillMode: 'backwards' }}
    >
      <div key={s.name} className="flex items-center gap-2 px-3 pt-2 text-[12px] leading-tight text-slate/70 animate-fade-in">
        <span className="shrink-0 text-[10px] uppercase tracking-[0.14em] text-slate/50">{french ? 'Annonce' : 'Ad'}</span>
        <span className="min-w-0 truncate">
          <span className="font-medium text-[#622504]/90">{s.name}</span>
          {s.category && <span> · {s.category}</span>}
          {(s.address || s.phone) && <span className="hidden sm:inline"> · {[s.address, s.phone].filter(Boolean).join(' · ')}</span>}
        </span>
        <span className="ml-auto flex shrink-0 gap-3">
          {s.tel && (
            <a
              href={`tel:${s.tel}`}
              onPointerEnter={() => setCheer(true)}
              onPointerLeave={() => setCheer(false)}
              className="text-[#AC571C] hover:text-[#622504] underline underline-offset-2"
            >
              {french ? 'Appeler' : 'Call'}
            </a>
          )}
          {s.website && (
            <a
              href={s.website}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="text-slate/60 hover:text-[#622504] underline underline-offset-2"
            >
              {french ? 'Site' : 'Web'}
            </a>
          )}
        </span>
      </div>
      <div className="relative h-[78px] sm:h-[90px] touch-pan-y select-none">
        {!sceneFailed && (
          <div ref={stage} className="absolute inset-0">
            <canvas ref={canvas} className="absolute inset-0 w-full h-full" />
          </div>
        )}
        <img
          src={still ? '/band/reactor-still.png' : '/band/reactor.webp'}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`pointer-events-none absolute bottom-0 right-2 h-[86%] w-auto drop-shadow-[0_2px_3px_rgba(98,37,4,0.25)] transition-transform duration-300 ${cheer ? '-translate-y-1.5 scale-105' : ''}`}
        />
      </div>
    </aside>
  );
}
