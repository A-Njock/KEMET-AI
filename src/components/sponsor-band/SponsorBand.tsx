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
  const [open, setOpen] = useState(false);          // the band only appears when the reader asks for it
  const [visible, setVisible] = useState(true);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [cheer, setCheer] = useState(false);          // the figure hops while the pointer is over "Appeler"
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (!open || !hideAfterSeconds) return;
    const timer = setTimeout(() => setVisible(false), hideAfterSeconds * 1000);
    return () => clearTimeout(timer);
  }, [open, hideAfterSeconds]);

  useEffect(() => {
    if (!open || !visible || !stage.current || !canvas.current || sponsors.length === 0) return;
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
  }, [open, visible, sponsors, rotateSeconds, photoBase]);

  if (!visible || sponsors.length === 0) return null;
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="self-start pl-1 text-left text-[13px] text-ann-soft hover:text-ann-brown animate-fade-in"
        style={{ animationDelay: '1.2s', animationFillMode: 'backwards' }}
      >
        {french ? 'Besoin d’un professionnel pour ce dossier ? ' : 'Need a professional for this matter? '}
        <span className="text-ann-wood underline underline-offset-2">{french ? 'Voir les professionnels recommandés' : 'See recommended professionals'}</span>
      </button>
    );
  }
  const s = sponsors[spot.i % sponsors.length];

  return (
    <aside
      aria-label={french ? 'Annonce : professionnel recommandé' : 'Advertisement: recommended professional'}
      className="relative mt-3 rounded-xl border border-ann-brown/10 bg-ann-ad shadow-sm overflow-hidden opacity-90 hover:opacity-100 transition-opacity duration-500 animate-fade-in"
      style={{ animationDelay: '1.5s', animationFillMode: 'backwards' }}
    >
      <div key={s.name + s.category} className="flex items-center gap-2 px-3 py-1.5 bg-ann-adhead/70 text-[12px] leading-tight text-ann-soft animate-fade-in">
        <span className="shrink-0 text-[10px] uppercase tracking-[0.14em] text-ann-soft">{french ? 'Annonce' : 'Ad'}</span>
        <span className="min-w-0 truncate">
          {s.placeholder ? (
            <span className="font-medium text-ann-brown/80">{french ? 'Espace réservé aux professionnels recommandés' : 'Space for recommended professionals'}</span>
          ) : (
            <span className="font-medium text-ann-brown/90">{s.name}</span>
          )}
          {!s.placeholder && s.category && <span> · {s.category}</span>}
          {!s.placeholder && (s.address || s.phone) && <span className="hidden sm:inline"> · {[s.address, s.phone].filter(Boolean).join(' · ')}</span>}
        </span>
        <span className="ml-auto flex shrink-0 gap-3">
          <button onClick={() => setOpen(false)} className="text-ann-soft hover:text-ann-brown" aria-label={french ? 'Masquer' : 'Hide'}>×</button>
          {s.tel && (
            <a
              href={`tel:${s.tel}`}
              onPointerEnter={() => setCheer(true)}
              onPointerLeave={() => setCheer(false)}
              className="text-ann-wood hover:text-ann-brown underline underline-offset-2"
            >
              {french ? 'Appeler' : 'Call'}
            </a>
          )}
          {/^https?:\/\//i.test(s.website) && (   // only a web address may become a link
            <a
              href={s.website}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="text-ann-soft hover:text-ann-brown underline underline-offset-2"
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
