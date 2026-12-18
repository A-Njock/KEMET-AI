import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useReveal } from '../hooks/useReveal';
import { usePageMeta } from '../lib/seo';
import { CARD, PILL } from './SolutionsOffers';

// Ingénierie IA: GANP's door for foreign AI teams, in two parts.
// 01 Engineering: what international AI engineer roles ask for (RAG and agents, evaluation, fine-tuning, deployment,
// speech), written in buyer language with a line of technical keywords an engineer scans for.
// 02 Données IA: the data work for companies that build models (annotation, RLHF rating, African-language data).
// Grounding: small AI studios sell a scoped, measured first step and show something live (BigData Boutique, Toptal);
// the data specialists (Scale AI, Appen, Sama) list services by task and say how quality, data and people are handled.
// No clients, volumes, delays or accuracy figures.
type L = { fr: string; en: string };
type Service = { title: L; line: L; text: L; keys?: string };

const ENGINEERING: Service[] = [
  {
    title: { fr: 'Assistants et agents', en: 'Assistants and agents' },
    line: { fr: 'Branchés sur vos outils', en: 'Wired into your tools' },
    text: {
      fr: 'Ils répondent à partir de vos documents et agissent dans vos outils, avec une personne qui valide les étapes clés.',
      en: 'They answer from your documents and act in your tools, with a person approving the key steps.',
    },
    keys: 'RAG · tool use · structured outputs · guardrails · routing',
  },
  {
    title: { fr: 'Évaluation des modèles', en: 'Model evaluation' },
    line: { fr: 'Testés sur vos tâches', en: 'Tested on your tasks' },
    text: {
      fr: 'Des jeux de test tirés de vos cas réels, et des modèles comparés en justesse, coût et vitesse, avant tout engagement.',
      en: 'Test sets drawn from your real cases, and models compared on accuracy, cost and speed before you commit.',
    },
    keys: 'evals · benchmarks · failure analysis · regression tests',
  },
  {
    title: { fr: 'Ajustement des modèles', en: 'Fine-tuning' },
    line: { fr: 'Seulement quand ça paie', en: 'Only when it pays' },
    text: {
      fr: 'Quand le prompt et la recherche documentaire ne suffisent plus, nous adaptons le modèle à votre domaine.',
      en: 'When prompting and retrieval are not enough, we adapt the model to your domain.',
    },
    keys: 'SFT · LoRA · preference tuning · distillation',
  },
  {
    title: { fr: 'Déploiement et suivi', en: 'Deployment and monitoring' },
    line: { fr: 'Fiable après le lancement', en: 'Reliable after launch' },
    text: {
      fr: 'Dans le cloud ou sur vos serveurs. Nous suivons la qualité et le coût, et revenons en arrière si une version fait moins bien.',
      en: 'In the cloud or on your servers. We watch quality and cost, and roll back if a new version does worse.',
    },
    keys: 'open-source models · vLLM · monitoring · staged rollout',
  },
  {
    title: { fr: 'Voix et langues locales', en: 'Speech and local languages' },
    line: { fr: 'Français, anglais, langues locales', en: 'French, English, local languages' },
    text: {
      fr: 'Reconnaissance et synthèse vocales en français, en anglais et en langues camerounaises, vérifiées par des locuteurs natifs.',
      en: 'Speech-to-text and voice output in French, English and Cameroonian languages, checked by native speakers.',
    },
    keys: 'ASR · TTS · pronunciation · multilingual',
  },
];

const LANGUAGES: L[] = [
  { fr: 'Français', en: 'French' },
  { fr: 'Anglais', en: 'English' },
  { fr: 'Duala', en: 'Duala' },
  { fr: 'Ewondo', en: 'Ewondo' },
  { fr: 'Fulfulde', en: 'Fulfulde' },
  { fr: 'Bassa', en: 'Bassa' },
  { fr: 'Pidgin camerounais', en: 'Cameroonian Pidgin' },
  { fr: 'Et d’autres', en: 'And more' },
];

const DATA: Service[] = [
  {
    title: { fr: 'Annotation de données', en: 'Data annotation' },
    line: { fr: 'Relue et contrôlée', en: 'Reviewed and checked' },
    text: {
      fr: 'Texte, audio et image, annotés par notre équipe, et par des juristes ou médecins si le sujet l’exige.',
      en: 'Text, audio and images, labelled by our team, and by lawyers or doctors when needed.',
    },
  },
  {
    title: { fr: 'Évaluation des réponses (RLHF)', en: 'Response rating (RLHF)' },
    line: { fr: 'Par des locuteurs natifs', en: 'By native speakers' },
    text: {
      fr: 'Comparer, noter et corriger les réponses de votre modèle, dans la langue de ses futurs utilisateurs.',
      en: 'Comparing, rating and correcting your model’s answers, in the language of its future users.',
    },
  },
  {
    title: { fr: 'Données texte et voix', en: 'Text and voice data' },
    line: { fr: 'Avec consentement', en: 'With consent' },
    text: {
      fr: 'Collectées auprès de locuteurs natifs, qui savent à quoi elles serviront.',
      en: 'Collected from native speakers, who know what it will be used for.',
    },
  },
  {
    title: { fr: 'Transcription et traduction', en: 'Transcription and translation' },
    line: { fr: 'Entre toutes vos langues', en: 'Across all your languages' },
    text: {
      fr: 'Entre le français, l’anglais et les langues du Cameroun, à l’écrit comme à l’oral.',
      en: 'Between French, English and the languages of Cameroon, written and spoken.',
    },
  },
  {
    title: { fr: 'Tests sur le terrain', en: 'Field testing' },
    line: { fr: 'En contexte réel', en: 'In real settings' },
    text: {
      fr: 'Votre modèle essayé par des utilisateurs locaux : langue, culture, usages.',
      en: 'Your model tried by local users: language, culture, everyday use.',
    },
  },
];

const COMMITMENTS: { title: L; text: L }[] = [
  {
    title: { fr: 'Qualité', en: 'Quality' },
    text: {
      fr: 'Double annotation, contrôles réguliers et échantillons de référence.',
      en: 'Double annotation, regular checks and reference samples.',
    },
  },
  {
    title: { fr: 'Données protégées', en: 'Protected data' },
    text: {
      fr: 'Consentement des participants, loi n° 2024/017 sur les données personnelles, et vos exigences de confidentialité.',
      en: 'Participants’ consent, Cameroon’s personal data law no. 2024/017, and your confidentiality requirements.',
    },
  },
  {
    title: { fr: 'Une équipe payée correctement', en: 'A fairly paid team' },
    text: {
      fr: 'Nos annotateurs sont rémunérés justement et accompagnés.',
      en: 'Our annotators are paid fairly and supported.',
    },
  },
];

// The engineering method: measure first, the simplest method that works, work another team can rerun
const PRINCIPLES: { title: L; text: L }[] = [
  {
    title: { fr: 'Mesurer d’abord', en: 'Measure first' },
    text: {
      fr: 'Avant de construire, nous fixons avec vous un jeu de test et un objectif. Vous voyez si ça marche.',
      en: 'Before building, we agree with you on a test set and a target, so you see whether it works.',
    },
  },
  {
    title: { fr: 'La méthode la plus simple qui marche', en: 'The simplest method that works' },
    text: {
      fr: 'D’abord un bon prompt, puis la recherche documentaire, puis l’ajustement du modèle, seulement si les résultats l’exigent.',
      en: 'A good prompt first, then retrieval, then fine-tuning, and only when the results call for it.',
    },
  },
  {
    title: { fr: 'Documenté et reproductible', en: 'Documented and reproducible' },
    text: {
      fr: 'Vous recevez le code, les résultats des tests et un guide court. Une autre équipe peut tout refaire.',
      en: 'You get the code, the test results and a short guide. Another team can rerun the work.',
    },
  },
];

// One card per task. On wide screens three, then the last two centred under them
function ServiceGrid({ items, lang }: { items: Service[]; lang: 'fr' | 'en' }) {
  return (
    <div className="mt-12 sm:mt-14 grid sm:grid-cols-2 lg:grid-cols-6 gap-5">
      {items.map((s, i) => (
        <article key={s.title.fr} className={`${CARD} p-7 flex flex-col lg:col-span-2 ${i === 3 ? 'lg:col-start-2' : ''}`}>
          <p className="text-[13px] tracking-[0.18em] text-[#8C2F45]">{`0${i + 1} / 0${items.length}`}</p>
          <h3 className="mt-4 text-[22px] font-medium tracking-[-0.025em] leading-tight">{s.title[lang]}</h3>
          <p className="font-display italic text-[#8C2F45] text-[21px] leading-tight">{s.line[lang]}</p>
          <p className="mt-4 text-[15px] leading-relaxed text-[#0C1B4A]/70">{s.text[lang]}</p>
          {s.keys && <p className="mt-auto pt-5 text-[13px] leading-relaxed text-[#0C1B4A]/50">{s.keys}</p>}
        </article>
      ))}
    </div>
  );
}

// The steps pinned like the landing: on wide screens the section holds still while scrolling walks through
// the cards, one at a time, with the list of titles on the left marking where you are. A tall wrapper gives the
// scroll distance; a sticky stage inside it stays on screen. Each card has a snap point (used when the page
// snaps screen by screen), so one scroll gesture moves one card. Phones and reduced motion keep the plain grid.
const PIN_QUERY = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';
const STAGE_PAD = 92; // the stage's top padding (clears the header) plus its bottom padding, in px
const STEP_VH = 40; // scroll distance between two cards' snap points, in viewport heights

type PinnedProps = {
  items: Service[];
  lang: 'fr' | 'en';
  label: string;
  heading: ReactNode;
  side?: ReactNode; // under the cards when pinned; under the heading in the plain grid
  footer?: ReactNode;
  onPinned?: (on: boolean) => void;
  // Room kept above the stage for what follows it (the footer, after the last section): at the page's last stop
  // the stage moves up by this much, and the extra top padding keeps it clear of the header. Used only when it fits.
  endRoom?: number;
};

function PinnedSteps({ items, lang, label, heading, side, footer, onPinned, endRoom = 0 }: PinnedProps) {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(PIN_QUERY).matches);
  // The stage must fit on one screen with nothing cut off. It is measured, not guessed: the text length changes
  // with the language and the width. When it does not fit, the plain grid shows instead.
  const [tooShort, setTooShort] = useState(false);
  const [room, setRoom] = useState(false);
  const need = useRef({ h: 0, w: 0 }); // the height the stage needed, and at which width
  const content = useRef<HTMLDivElement>(null);
  const pinned = wide && !tooShort;
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const last = items.length - 1;

  useEffect(() => onPinned?.(pinned), [pinned, onPinned]);

  useEffect(() => {
    const mq = window.matchMedia(PIN_QUERY);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = wrap.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / total)) : 0;
      setActive(Math.round(p * last));
      if (fill.current) fill.current.style.transform = `scaleY(${p})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pinned, last]);

  // Measure before paint, so a screen that is too short never flashes the pinned stage,
  // and again whenever the window is resized while pinned
  useLayoutEffect(() => {
    if (!pinned) return;
    const measure = () => {
      if (!content.current) return;
      const h = content.current.offsetHeight + STAGE_PAD;
      if (h > window.innerHeight) {
        need.current = { h, w: window.innerWidth };
        setTooShort(true);
      } else setRoom(endRoom > 0 && h + endRoom <= window.innerHeight);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [pinned, lang, endRoom]);

  // Once fallen back, try pinning again when the screen gets tall enough, or when the width (and so the text) changes
  useEffect(() => {
    if (!tooShort) return;
    const onResize = () => {
      if (window.innerWidth !== need.current.w || window.innerHeight >= need.current.h) setTooShort(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [tooShort]);

  // Language switch: measure again (not on first render, where the layout effect above already measured)
  const lastLang = useRef(lang);
  useEffect(() => {
    if (lastLang.current !== lang) {
      lastLang.current = lang;
      setTooShort(false);
    }
  }, [lang]);

  // A title in the list scrolls to that card's snap point
  const goTo = (i: number) => {
    const el = wrap.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (i / last) * total, behavior: 'smooth' });
  };

  if (!pinned)
    return (
      <>
        <p className="mb-5 text-[14px] tracking-[0.18em] text-[#8C2F45]" aria-hidden="true">{label}</p>
        {heading}
        {side && <div className="mt-6">{side}</div>}
        <ServiceGrid items={items} lang={lang} />
        {footer && <div className="mt-10">{footer}</div>}
      </>
    );

  return (
    <div ref={wrap} className="relative" style={{ height: `calc(100vh + ${last * STEP_VH}vh)` }}>
      {/* One snap point per card */}
      {items.map((s, i) => (
        <div key={s.title.fr} aria-hidden="true" className="absolute inset-x-0 h-px snap-start snap-always" style={{ top: `${i * STEP_VH}vh` }} />
      ))}
      {/* The whole stage on one screen: the cards, then the footer under them */}
      <div className="sticky top-0 h-screen pt-20 pb-3 flex flex-col justify-center" style={room ? { paddingTop: 80 + endRoom } : undefined}>
        <div ref={content} className="flex flex-col gap-6 xl:gap-8">
          <div className="grid grid-cols-12 gap-10 items-center">
            {/* Left: the heading, then the list of titles with a rail that fills as you scroll */}
            <div className="col-span-5">
              <p className="mb-4 text-[14px] tracking-[0.18em] text-[#8C2F45]" aria-hidden="true">{label}</p>
              {/* Pinned, the heading is set a little smaller so the whole stage fits a 720px-high screen */}
              <div className="[&_h2>span]:!text-[34px] xl:[&_h2>span]:!text-[36px] [&_h2+p]:!text-[15px] [&_h2+p]:!mt-3">{heading}</div>
              <div className="relative mt-6 pl-6">
                <span aria-hidden="true" className="absolute left-0 top-1 bottom-1 w-px bg-[#0C1B4A]/12" />
                <span ref={fill} aria-hidden="true" className="absolute left-0 top-1 bottom-1 w-px bg-[#8C2F45] origin-top" style={{ transform: 'scaleY(0)' }} />
                <ol className="space-y-1.5">
                  {items.map((s, i) => (
                    <li key={s.title.fr}>
                      <button
                        type="button"
                        onClick={() => goTo(i)}
                        aria-current={i === active ? 'step' : undefined}
                        className={`flex items-baseline gap-4 text-left text-[16px] tracking-[-0.015em] transition-colors duration-300 ${
                          i === active ? 'text-[#0C1B4A] font-medium' : 'text-[#0C1B4A]/40 hover:text-[#0C1B4A]/70'
                        }`}
                      >
                        <span className="text-[12px] tracking-[0.18em] text-[#8C2F45] tabular-nums">{`0${i + 1}`}</span>
                        {s.title[lang]}
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Right: one card at a time, the others stacked under it, faded out */}
            <div className="col-span-7">
              <div className="grid">
                {items.map((s, i) => (
                  <article
                    key={s.title.fr}
                    aria-hidden={i !== active}
                    className={`${CARD.replace('reveal ', '')} [grid-area:1/1] p-9 xl:p-11 flex flex-col min-h-[300px] transition-all duration-500 ease-out ${
                      i === active ? 'opacity-100 translate-y-0' : i < active ? 'opacity-0 -translate-y-6 pointer-events-none' : 'opacity-0 translate-y-6 pointer-events-none'
                    }`}
                  >
                    <p className="text-[13px] tracking-[0.18em] text-[#8C2F45]">{`0${i + 1} / 0${items.length}`}</p>
                    <h3 className="mt-5 text-[30px] xl:text-[34px] font-medium tracking-[-0.03em] leading-tight">{s.title[lang]}</h3>
                    <p className="font-display italic text-[#8C2F45] text-[26px] xl:text-[30px] leading-tight">{s.line[lang]}</p>
                    <p className="mt-5 text-[17px] leading-relaxed text-[#0C1B4A]/70 max-w-xl">{s.text[lang]}</p>
                    {s.keys && <p className="mt-auto pt-6 text-[14px] leading-relaxed text-[#0C1B4A]/50">{s.keys}</p>}
                  </article>
                ))}
              </div>
              {side && <div className="mt-6">{side}</div>}
            </div>
          </div>
          {footer}
        </div>
      </div>
    </div>
  );
}

// One gesture, one stop. CSS snapping alone makes a small wheel or trackpad move spring back to where it was,
// so in snap mode the wheel and the keys move exactly one stop (a snap point: the opening, each card, the
// closing screen), whatever the strength of the gesture. A trackpad's inertia counts as the same gesture until
// it pauses. Touch and the scrollbar keep the browser's own snapping.
const GESTURE_GAP = 160; // ms of quiet that separates two gestures
const MOVE_MS = 700; // time given to the smooth scroll to land

function useScreenPager(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let busyUntil = 0;
    let lastWheel = 0;

    const stops = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ys = [...document.querySelectorAll<HTMLElement>('main .snap-start')].map((el) =>
        Math.min(max, Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)))),
      );
      return [...new Set([...ys, max])].sort((a, b) => a - b);
    };
    const move = (dir: 1 | -1) => {
      const y = window.scrollY;
      const all = stops();
      const target = dir > 0 ? all.find((s) => s > y + 2) : [...all].reverse().find((s) => s < y - 2);
      if (target === undefined) return;
      busyUntil = performance.now() + MOVE_MS;
      window.scrollTo({ top: target, behavior: 'smooth' });
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; // pinch-zoom, sideways
      e.preventDefault();
      const now = performance.now();
      const fresh = now - lastWheel > GESTURE_GAP;
      lastWheel = now;
      if (!fresh || now < busyUntil || Math.abs(e.deltaY) < 2) return;
      move(e.deltaY > 0 ? 1 : -1);
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.altKey || e.ctrlKey || e.metaKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
      const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey);
      const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
      if (!down && !up) return;
      e.preventDefault();
      if (performance.now() < busyUntil) return;
      move(down ? 1 : -1);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
  }, [on]);
}

// The border-top three-column block used for principles and commitments
function Points({ items, lang }: { items: { title: L; text: L }[]; lang: 'fr' | 'en' }) {
  return (
    <div className="grid md:grid-cols-3 gap-8">
      {items.map((c) => (
        <div key={c.title.fr} className="reveal border-t border-[#8C2F45]/40 pt-5">
          <h3 className="text-[18px] font-medium tracking-[-0.02em]">{c.title[lang]}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-[#0C1B4A]/70">{c.text[lang]}</p>
        </div>
      ))}
    </div>
  );
}

export default function AIEngineering() {
  const { i18n } = useTranslation();
  const lang = i18n.language.startsWith('fr') ? 'fr' : 'en';
  const isFr = lang === 'fr';
  usePageMeta('ai-engineering');
  const ref = useReveal();

  // Screen by screen: when both sections are pinned (laptops and larger, tall enough), the page snaps from one
  // screen to the next: the opening, each engineering card, each data card, then the closing screen. One scroll
  // gesture moves one stop, and no two sections ever share the screen. Otherwise (phones, short screens) the
  // page scrolls normally.
  const [pins, setPins] = useState({ eng: false, data: false });
  const onEng = useCallback((on: boolean) => setPins((p) => (p.eng === on ? p : { ...p, eng: on })), []);
  const onData = useCallback((on: boolean) => setPins((p) => (p.data === on ? p : { ...p, data: on })), []);
  const snap = pins.eng && pins.data;
  useEffect(() => {
    document.documentElement.classList.toggle('snap-screens', snap);
    return () => document.documentElement.classList.remove('snap-screens');
  }, [snap]);
  useScreenPager(snap);

  const sectionTitle = 'page-title';
  const sectionLine = 'page-title-line';

  return (
    <div ref={ref} className="min-h-screen bg-[#F4F1EA] text-[#0C1B4A] font-sans flex flex-col">
      <Header />

      <main
        className={`flex-1 w-full px-6 sm:px-10 lg:px-14 pt-32 sm:pt-40 ${snap ? 'pb-0' : 'pb-24 sm:pb-32'}`}
        style={{ backgroundImage: 'radial-gradient(rgba(12,27,74,0.07) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
      >
        <div className="max-w-6xl mx-auto">
          {/* The opening fills the first screen on computers, so the pinned steps only come in once you scroll
              (main already has 10rem of top padding, hence the scroll margin that puts its snap point at the top) */}
          <div className="relative lg:min-h-[calc(100vh-10rem)] snap-start scroll-mt-40">
          <h1 className="reveal leading-[1.05]">
            <span className="page-title">
              {isFr ? 'Du prototype à la production' : 'From prototype to production'}
            </span>
            <span className="page-title-line">
              {isFr ? 'Mesurée avant d’être livrée' : 'Measured before it ships'}
            </span>
          </h1>
          <p className="reveal mt-8 text-[15px] sm:text-[16px] lg:text-[17px] leading-relaxed text-[#0C1B4A]/70 max-w-2xl">
            {isFr
              ? 'Nous construisons des assistants et agents IA pour de vraies tâches métier, les testons sur vos cas, puis les maintenons en service.'
              : 'We build AI assistants and agents for real business tasks, test them on your cases, and keep them running.'}
          </p>
          <div className="reveal mt-8 flex flex-wrap items-center gap-3">
            <a href="#engineering" className={PILL}>
              {isFr ? '01 Ingénierie' : '01 Engineering'}
            </a>
            <a href="#data" className={PILL}>
              {isFr ? '02 Données IA' : '02 AI Data'}
            </a>
            <Link to="/solutions" className="ml-1 text-[14px] text-[#0C1B4A]/60 hover:text-[#0C1B4A] transition-colors">
              {isFr ? 'Entreprise locale ? Voir nos Solutions →' : 'Local business? See our Solutions →'}
            </Link>
          </div>
          {/* Scroll cue: tells the visitor the page goes on below */}
          <a
            href="#engineering"
            aria-label={isFr ? 'Voir la suite' : 'See more below'}
            className="scroll-chevrons mt-12 mx-auto lg:absolute lg:bottom-5 lg:left-1/2 lg:-translate-x-1/2 lg:mt-0"
          >
            <small>{isFr ? 'Découvrir' : 'Explore'}</small>
            <svg viewBox="0 0 28 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 2l12 10L26 2" />
            </svg>
            <svg viewBox="0 0 28 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 2l12 10L26 2" />
            </svg>
            <svg viewBox="0 0 28 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 2l12 10L26 2" />
            </svg>
          </a>
          </div>

          {/* 01: engineering */}
          <section id="engineering" className={`mt-24 sm:mt-32 lg:mt-0 ${snap ? '' : 'scroll-mt-28'}`} aria-labelledby="engineering-title">
            <PinnedSteps
              items={ENGINEERING}
              lang={lang}
              label="01 / 02"
              onPinned={onEng}
              heading={
                <h2 id="engineering-title" className="leading-[1.05]">
                  <span className={sectionTitle}>{isFr ? 'Ce que nous construisons' : 'What we build'}</span>
                  <span className={sectionLine}>{isFr ? 'De l’idée au système en service' : 'From idea to a system in service'}</span>
                </h2>
              }
              footer={
                <>
                  <Points items={PRINCIPLES} lang={lang} />
                  <p className="mt-6 text-[14px] text-[#0C1B4A]/60">
                    {isFr ? 'Pilote cadré · Projet sur devis · Renfort mensuel' : 'Scoped pilot · Quoted project · Monthly support'}
                  </p>
                </>
              }
            />
          </section>

          {/* 02: data for companies that build models */}
          <section id="data" className={`mt-24 sm:mt-32 lg:mt-0 ${snap ? '' : 'scroll-mt-28'}`} aria-labelledby="data-title">
            <PinnedSteps
              items={DATA}
              lang={lang}
              label="02 / 02"
              onPinned={onData}
              endRoom={49}
              heading={
                <>
                  <h2 id="data-title" className="leading-[1.05]">
                    <span className={sectionTitle}>{isFr ? 'Données IA' : 'AI Data'}</span>
                    <span className={sectionLine}>{isFr ? 'Les langues africaines, prêtes pour l’IA' : 'African languages, ready for AI'}</span>
                  </h2>
                  <p className="mt-5 text-[15px] sm:text-[16px] leading-relaxed text-[#0C1B4A]/70 max-w-2xl">
                    {isFr
                      ? 'Pour les entreprises qui construisent des modèles d’IA. Nos annotateurs, linguistes et spécialistes (juristes, médecins) travaillent en français, en anglais et dans les principales langues du Cameroun.'
                      : 'For companies that build AI models. Our annotators, linguists and specialists (lawyers, doctors) work in French, English and the main languages of Cameroon.'}
                  </p>
                </>
              }
              side={
                <ul className="flex flex-wrap gap-2" aria-label={isFr ? 'Langues' : 'Languages'}>
                  {LANGUAGES.map((l) => (
                    <li key={l.fr} className="px-4 py-1.5 rounded-full border border-[#0C1B4A]/20 bg-white/50 text-[14px] text-[#0C1B4A]/80">
                      {l[lang]}
                    </li>
                  ))}
                </ul>
              }
              footer={<Points items={COMMITMENTS} lang={lang} />}
            />
          </section>

        </div>
      </main>

      {/* When snapping, the footer is the last stop (just under the data screen) */}
      <div className="snap-end">
        <Footer tone="paper" />
      </div>
    </div>
  );
}
