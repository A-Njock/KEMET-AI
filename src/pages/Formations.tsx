import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useReveal } from '../hooks/useReveal';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useTranslation } from 'react-i18next';
import { sendInterest } from '../lib/signup';
import { usePageMeta } from '../lib/seo';

// Nos Formations: a catalogue of short courses and one "keep me posted" line. No dates are announced: GANP collects
// the emails and writes to the people interested, with the date and terms, once a session has enough of them.
// Sign-ups go to FORM_ENDPOINT (a form service that emails GANP); while it is not set, the form opens an email
// (or WhatsApp) with the details already written.
// To add, remove or reorder a course, edit COURSES: the cards and the choice chips follow.

type L = { fr: string; en: string };
// Three levels, from first steps to building (as large training programmes sort their courses by progression)
type Level = 'decouverte' | 'pratique' | 'avance';
const LEVELS: Record<Level, L> = {
  decouverte: { fr: 'Découverte', en: 'Beginner' },
  pratique: { fr: 'Pratique', en: 'Intermediate' },
  avance: { fr: 'Avancé', en: 'Advanced' },
};
type Course = { id: string; level: Level; title: L; line: L; points: { fr: string[]; en: string[] } };


// Each course covers its own ground (no two teach the same thing): everyday use for anyone, students, business basics,
// leaders' decisions, personal data, figures and reports, automations, and building an assistant.
const COURSES: Course[] = [
  {
    id: 'ia-pour-tous',
    level: 'decouverte',
    title: { fr: 'L’IA pour tous', en: 'AI for everyone' },
    line: {
      fr: 'Sans prérequis : se servir des outils d’IA gratuits sur son téléphone, en confiance.',
      en: 'No prerequisites: using free AI tools on your phone, with confidence.',
    },
    points: {
      fr: [
        'Poser une bonne question à un assistant IA',
        'Écrire un message, une lettre ou un CV',
        'Reconnaître une fausse image, une fausse voix ou une arnaque',
        'Protéger vos informations personnelles',
      ],
      en: [
        'Asking an AI assistant a good question',
        'Writing a message, a letter or a CV',
        'Recognising a fake image, a fake voice or a scam',
        'Protecting your personal information',
      ],
    },
  },
  {
    id: 'ia-etudiants',
    level: 'decouverte',
    title: { fr: 'Étudier avec l’IA', en: 'Studying with AI' },
    line: {
      fr: 'Pour élèves et étudiants : apprendre avec l’IA, sans qu’elle travaille à votre place.',
      en: 'For pupils and students: learning with AI, without it doing the work for you.',
    },
    points: {
      fr: [
        'Se faire expliquer un cours, pas à pas',
        'S’entraîner avec des questions et des exercices',
        'Chercher des sources et vérifier ce que dit l’IA',
        'Ce qui est permis, et ce qui est du plagiat',
      ],
      en: [
        'Getting a lesson explained, step by step',
        'Practising with questions and exercises',
        'Finding sources and checking what AI says',
        'What is allowed, and what is plagiarism',
      ],
    },
  },
  {
    id: 'ia-bases',
    level: 'decouverte',
    title: { fr: 'L’IA au quotidien en entreprise', en: 'Everyday AI for your business' },
    line: {
      fr: 'Pour les équipes, sans compétence technique : l’IA dans le travail de bureau quotidien.',
      en: 'For teams, no technical skills needed: AI in everyday office work.',
    },
    points: {
      fr: [
        'Rédiger, résumer et traduire vos documents',
        'Préparer une réunion, un compte rendu, une offre',
        'Des modèles de demandes (prompts) adaptés à votre métier',
        'Vérifier une réponse avant de l’utiliser',
      ],
      en: [
        'Writing, summarising and translating your documents',
        'Preparing a meeting, minutes or a proposal',
        'Prompt templates suited to your trade',
        'Checking an answer before using it',
      ],
    },
  },
  {
    id: 'ia-dirigeants',
    level: 'decouverte',
    title: { fr: 'L’IA pour les dirigeants', en: 'AI for business leaders' },
    line: {
      fr: 'Une demi-journée pour décider où l’IA peut servir votre entreprise, à quel coût, et par où commencer.',
      en: 'Half a day to decide where AI can serve your business, at what cost, and where to start.',
    },
    points: {
      fr: [
        'Repérer les tâches où l’IA fait gagner du temps',
        'Estimer un coût et un gain avant de se lancer',
        'Acheter, construire ou attendre : comment choisir',
        'Les questions à poser à un prestataire',
      ],
      en: [
        'Spotting the tasks where AI saves time',
        'Estimating a cost and a gain before you start',
        'Buy, build or wait: how to choose',
        'The questions to ask a provider',
      ],
    },
  },
  {
    id: 'ia-donnees-personnelles',
    level: 'pratique',
    title: { fr: 'IA et données personnelles', en: 'AI and personal data' },
    line: {
      fr: 'Utiliser l’IA dans le respect de la loi n° 2024/017, en vigueur depuis juin 2026.',
      en: 'Using AI within Cameroon’s law no. 2024/017, in force since June 2026.',
    },
    points: {
      fr: [
        'Ce que la loi change pour vos fichiers clients',
        'Quelles données confier, ou non, à un outil d’IA',
        'Hébergement et transferts de données à l’étranger',
        'Une liste de contrôle pour votre entreprise',
      ],
      en: [
        'What the law changes for your customer files',
        'Which data to give, or not, to an AI tool',
        'Hosting and transfers of data abroad',
        'A checklist for your business',
      ],
    },
  },
  {
    id: 'ia-donnees',
    level: 'pratique',
    title: { fr: 'Faire parler vos chiffres', en: 'Making your figures talk' },
    line: {
      fr: 'De vos tableaux Excel à des rapports clairs, en posant vos questions en langage courant.',
      en: 'From your Excel sheets to clear reports, by asking your questions in plain language.',
    },
    points: {
      fr: [
        'Nettoyer et organiser un fichier avec l’IA',
        'Poser une question à vos données et vérifier la réponse',
        'Graphiques et résumés pour votre réunion du lundi',
        'Repérer une anomalie avant qu’elle ne coûte',
      ],
      en: [
        'Cleaning and organising a file with AI',
        'Asking your data a question and checking the answer',
        'Charts and summaries for your Monday meeting',
        'Spotting an anomaly before it costs you',
      ],
    },
  },
  {
    id: 'ia-automatisations',
    level: 'pratique',
    title: { fr: 'Vos premières automatisations', en: 'Your first automations' },
    line: {
      fr: 'Atelier pratique : des automatisations simples, construites sur vos propres tâches.',
      en: 'Hands-on workshop: simple automations, built on your own tasks.',
    },
    points: {
      fr: [
        'Trier les emails et documents qui arrivent',
        'Remplir un tableau à partir de factures ou de formulaires',
        'Relances et suivis envoyés au bon moment',
        'Les limites, et où garder un contrôle humain',
      ],
      en: [
        'Sorting incoming emails and documents',
        'Filling a sheet from invoices or forms',
        'Reminders and follow-ups sent at the right time',
        'The limits, and where to keep a human check',
      ],
    },
  },
  {
    id: 'ia-assistant',
    level: 'avance',
    title: { fr: 'Concevoir votre assistant IA', en: 'Designing your AI assistant' },
    line: {
      fr: 'Un assistant qui répond à partir de vos documents, comme Anndal.',
      en: 'An assistant that answers from your own documents, like Anndal.',
    },
    points: {
      fr: [
        'Choisir et préparer les documents de référence',
        'Un assistant qui cite ses sources',
        'Le tester, mesurer ses erreurs et le corriger',
        'Le mettre en ligne sur WhatsApp ou votre site',
      ],
      en: [
        'Choosing and preparing the reference documents',
        'An assistant that cites its sources',
        'Testing it, measuring its errors and correcting it',
        'Putting it online on WhatsApp or your website',
      ],
    },
  },
];

// The cards in the style the site's tool cards use: soft glass, a semibold title, wine dots
const CARD =
  'h-full rounded-[22px] border border-white/70 bg-white/60 shadow-[0_18px_50px_-28px_rgba(12,27,74,0.28)] backdrop-blur p-7 sm:p-9 flex flex-col';
const PILL = 'inline-flex items-center px-6 py-3 rounded-full border text-[14px] sm:text-[15px] 2xl:text-[16px] font-medium transition-colors';
const CHIP = 'px-4 py-2 rounded-full border text-[13px] sm:text-[14px] 2xl:text-[15px] transition-colors';

// The course row: still cards, moved one card at a time with the arrows (or a swipe on a touch screen). The strip is
// a scroll box that snaps to each card, so it always rests on whole cards. Each arrow fades at its end of the row.
function useCourseRow(count: number) {
  const stripRef = useRef<HTMLDivElement>(null);
  const [first, setFirst] = useState(0); // index of the first card in view
  const [shown, setShown] = useState(1); // how many cards are in view (1, 2 or 3 by screen)
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const slot = () => (stripRef.current?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 1;
  const update = () => {
    const el = stripRef.current;
    if (!el) return;
    setFirst(Math.min(count - 1, Math.round(el.scrollLeft / slot())));
    setShown(Math.max(1, Math.round(el.clientWidth / slot())));
    setAtStart(el.scrollLeft < 4);
    setAtEnd(el.scrollLeft + el.clientWidth > el.scrollWidth - 4);
  };
  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  });
  const step = (dir: 1 | -1) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stripRef.current?.scrollBy({ left: dir * slot(), behavior: reduce ? 'auto' : 'smooth' });
  };
  return { stripRef, first, shown, atStart, atEnd, update, step };
}

const ARROW =
  'flex-shrink-0 grid place-items-center h-10 w-10 sm:h-12 sm:w-12 2xl:h-14 2xl:w-14 rounded-full border border-[#0C1B4A]/15 bg-white/70 backdrop-blur text-[#0C1B4A] shadow-[0_10px_30px_-18px_rgba(12,27,74,0.45)] transition-all duration-300 hover:bg-[#0C1B4A] hover:text-white hover:border-[#0C1B4A] disabled:opacity-0 disabled:pointer-events-none';

function Arrow({ dir, disabled, onClick, label }: { dir: 1 | -1; disabled: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" className={ARROW} onClick={onClick} disabled={disabled} aria-label={label}>
      <svg viewBox="0 0 24 24" className={`h-4 w-4 sm:h-5 sm:w-5 ${dir < 0 ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}

type Status = 'idle' | 'sending' | 'sent' | 'error';

export default function Formations() {
  const { i18n } = useTranslation();
  const lang = i18n.language.startsWith('fr') ? 'fr' : 'en';
  const isFr = lang === 'fr';
  usePageMeta('formations');
  const ref = useReveal();
  const row = useCourseRow(COURSES.length);

  const [email, setEmail] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  // "Autre": a course not in the list, described in the visitor's own words
  const [otherOn, setOtherOn] = useState(false);
  const [other, setOther] = useState('');
  const otherRef = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<Status>('idle');

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const otherText = otherOn ? other.trim() : '';
  const chosen = [
    ...COURSES.filter((c) => picked.includes(c.id)).map((c) => c.title[lang]),
    ...(otherText ? [`${isFr ? 'Autre' : 'Other'} : ${otherText}`] : []),
  ];
  const toggleOther = () => {
    setOtherOn((on) => !on);
    // Once the panel has opened, put the cursor in it
    if (!otherOn) setTimeout(() => otherRef.current?.focus(), 320);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const list = chosen.length ? chosen.join(', ') : isFr ? 'à préciser' : 'to be specified';
    const text = isFr
      ? `Bonjour, je suis intéressé(e) par vos formations.\nFormation(s) : ${list}\nEmail : ${email}`
      : `Hello, I am interested in your training courses.\nCourse(s): ${list}\nEmail: ${email}`;

    setStatus('sending');
    const ok = await sendInterest({
      subject: isFr ? 'GANP · intérêt pour une formation' : 'GANP · interest in a training course',
      text,
      fields: { email, formations: list, langue: lang },
    });
    setStatus(ok ? 'sent' : 'error');
  };

  return (
    <div ref={ref} className="min-h-screen bg-[#F4F1EA] text-[#0C1B4A] font-sans flex flex-col">
      <Header />

      <main
        className="flex-1 w-full px-6 sm:px-10 lg:px-14 pt-32 sm:pt-40 pb-24 sm:pb-32"
        style={{ backgroundImage: 'radial-gradient(rgba(12,27,74,0.07) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
      >
        <div className="max-w-7xl mx-auto">
          <h1 className="reveal leading-[1.05]">
            <span className="block font-medium tracking-[-0.035em] text-[34px] sm:text-[46px] lg:text-[56px] 2xl:text-[64px]">
              {isFr ? 'Apprendre l’IA' : 'Learning AI'}
            </span>
            <span className="block font-display italic text-[#8C2F45] text-[36px] sm:text-[50px] lg:text-[60px] 2xl:text-[68px] mt-1">
              {isFr ? 'Pour vous et vos équipes' : 'For you and your teams'}
            </span>
          </h1>
          <p className="reveal mt-8 text-[15px] sm:text-[16px] lg:text-[17px] 2xl:text-[18px] leading-relaxed text-[#0C1B4A]/70 max-w-xl">
            {isFr
              ? 'Des formations en français ou en anglais, en salle ou en ligne, pour particuliers, étudiants et entreprises. Dites-nous lesquelles vous intéressent : nous vous écrivons dès qu’une session ouvre. Chaque participant reçoit une attestation GANP.'
              : 'Courses in French or English, in a room or online, for individuals, students and businesses. Tell us which ones interest you: we write as soon as a session opens. Every participant receives a GANP certificate.'}
          </p>

          {/* All the courses on one line, still. The strip, centred, is as wide as the cards it shows (a card's slot is its
              width plus a 20 px gap), with room for the arrows either side:
              under 640 px (phone): 1 card, 300 px, arrows below · 640 to 899 px: 1 card, 400 px
              · 900 to 1139 px: 2 cards, 340 px · 1140 to 1599 px: 2 cards, 440 px · 1600 px and over: 3 cards, 440 px.
              The position ("01 / 08", "01–02 / 08") sits above the strip's top right corner. */}
        </div>
        <div className="reveal w-full mt-2 sm:mt-4" role="region" aria-roledescription="carousel" aria-label={isFr ? 'Nos formations' : 'Our courses'}>
          <div className="flex items-center justify-center gap-3 lg:gap-5">
            <div className="hidden sm:block">
              <Arrow dir={-1} disabled={row.atStart} onClick={() => row.step(-1)} label={isFr ? 'Formations précédentes' : 'Previous courses'} />
            </div>
            <div className="w-full max-w-[300px] sm:max-w-[400px] min-[900px]:max-w-[680px] min-[1140px]:max-w-[880px] min-[1600px]:max-w-[1320px]">
              <p className="px-2.5 text-right text-[13px] tracking-[0.18em] text-[#8C2F45] tabular-nums" aria-live="polite">
                {/* "02 / 08" with one card in view, "02–03 / 08" with two, "02–04 / 08" with three */}
                {[row.first + 1, Math.min(COURSES.length, row.first + row.shown)]
                  .filter((n, k, a) => k === 0 || n !== a[0])
                  .map((n) => String(n).padStart(2, '0'))
                  .join('–')}{' '}
                / {String(COURSES.length).padStart(2, '0')}
              </p>
              <div ref={row.stripRef} onScroll={row.update} className="no-scrollbar flex overflow-x-auto snap-x snap-mandatory pt-3 pb-10">
                {COURSES.map((c, i) => (
                  <div
                    key={c.id}
                    className="snap-start w-[300px] sm:w-[400px] min-[900px]:w-[340px] min-[1140px]:w-[440px] flex-shrink-0 px-2.5"
                    aria-roledescription="slide"
                    aria-label={`${i + 1} / ${COURSES.length}`}
                  >
                    <article className={CARD}>
                      <p className="mb-3 text-[12px] sm:text-[13px] tracking-[0.18em] uppercase text-[#8C2F45]">{LEVELS[c.level][lang]}</p>
                      <h2 className="text-[18px] sm:text-[20px] lg:text-[22px] 2xl:text-[24px] font-semibold tracking-[-0.02em] leading-snug">{c.title[lang]}</h2>
                      <p className="mt-3 text-[14px] sm:text-[15px] 2xl:text-[16px] leading-relaxed text-[#0C1B4A]/65">{c.line[lang]}</p>
                      <ul className="mt-6 space-y-2.5">
                        {c.points[lang].map((pt) => (
                          <li key={pt} className="flex gap-3 text-[13px] sm:text-[14px] 2xl:text-[15px] leading-snug text-[#0C1B4A]/80">
                            <span className="mt-[7px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#8C2F45]" aria-hidden="true" />
                            {pt}
                          </li>
                        ))}
                      </ul>
                    </article>
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden sm:block">
              <Arrow dir={1} disabled={row.atEnd} onClick={() => row.step(1)} label={isFr ? 'Formations suivantes' : 'Next courses'} />
            </div>
          </div>
          {/* On a phone the two arrows sit below the card */}
          <div className="sm:hidden -mt-4 flex items-center justify-center gap-4">
            <Arrow dir={-1} disabled={row.atStart} onClick={() => row.step(-1)} label={isFr ? 'Formation précédente' : 'Previous course'} />
            <Arrow dir={1} disabled={row.atEnd} onClick={() => row.step(1)} label={isFr ? 'Formation suivante' : 'Next course'} />
          </div>
        </div>
        <div className="max-w-7xl mx-auto">
          {/* One quiet line to leave an email, with the courses chosen as chips */}
          <section className="reveal mt-20 sm:mt-28 max-w-3xl" aria-labelledby="interet-title">
            <h2 id="interet-title" className="leading-[1.05]">
              <span className="block font-medium tracking-[-0.03em] text-[26px] sm:text-[34px] lg:text-[40px] 2xl:text-[46px]">
                {isFr ? 'Restons en contact' : 'Stay in touch'}
              </span>
              <span className="block font-display italic text-[#8C2F45] text-[27px] sm:text-[36px] lg:text-[42px] 2xl:text-[48px] mt-1">
                {isFr ? 'Nous vous écrivons à l’ouverture' : 'We write when a session opens'}
              </span>
            </h2>

            {status === 'sent' ? (
              <p className="mt-8 text-[15px] sm:text-[16px] lg:text-[17px] 2xl:text-[18px] text-[#0C1B4A]/75" role="status">
                {isFr ? 'Merci. Nous vous écrirons dès qu’une session ouvre.' : 'Thank you. We will write to you as soon as a session opens.'}
              </p>
            ) : (
              <form onSubmit={submit} className="mt-8">
                <p className="text-[13px] sm:text-[14px] 2xl:text-[15px] text-[#0C1B4A]/55 mb-3">
                  {isFr ? 'Les formations qui vous intéressent' : 'The courses you are interested in'}
                </p>
                <div className="flex flex-wrap gap-2 mb-6">
                  {COURSES.map((c) => {
                    const on = picked.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggle(c.id)}
                        aria-pressed={on}
                        className={`${CHIP} ${on ? 'bg-[#0C1B4A] border-[#0C1B4A] text-white' : 'border-[#0C1B4A]/20 bg-white/50 text-[#0C1B4A]/80 hover:border-[#0C1B4A]/50'}`}
                      >
                        {c.title[lang]}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={toggleOther}
                    aria-pressed={otherOn}
                    aria-expanded={otherOn}
                    aria-controls="interet-autre"
                    className={`${CHIP} inline-flex items-center gap-1.5 ${otherOn ? 'bg-[#0C1B4A] border-[#0C1B4A] text-white' : 'border-dashed border-[#0C1B4A]/35 bg-white/50 text-[#0C1B4A]/80 hover:border-[#0C1B4A]/60'}`}
                  >
                    <span aria-hidden="true" className={`inline-block transition-transform duration-300 ${otherOn ? 'rotate-45' : ''}`}>+</span>
                    {isFr ? 'Autre' : 'Other'}
                  </button>
                </div>
                {/* "Autre" opens a small panel to describe the course wanted (height eases open, grid-rows trick) */}
                <div
                  id="interet-autre"
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${otherOn ? 'grid-rows-[1fr] opacity-100 mb-6' : 'grid-rows-[0fr] opacity-0'}`}
                >
                  <div className="overflow-hidden">
                    <label htmlFor="interet-autre-texte" className="block text-[13px] sm:text-[14px] 2xl:text-[15px] text-[#0C1B4A]/55 mb-2 pt-1">
                      {isFr ? 'Quelle formation aimeriez-vous suivre ?' : 'Which course would you like to take?'}
                    </label>
                    <textarea
                      id="interet-autre-texte"
                      ref={otherRef}
                      rows={3}
                      maxLength={500}
                      tabIndex={otherOn ? 0 : -1}
                      value={other}
                      onChange={(e) => setOther(e.target.value)}
                      placeholder={
                        isFr
                          ? 'Par exemple : l’IA pour la comptabilité, pour les enseignants, pour mon association…'
                          : 'For example: AI for accounting, for teachers, for my association…'
                      }
                      className="w-full resize-none rounded-[18px] border border-[#0C1B4A]/20 bg-white/60 backdrop-blur px-5 py-3.5 text-[14px] sm:text-[15px] 2xl:text-[16px] leading-relaxed placeholder:text-[#0C1B4A]/40 focus:outline-none focus:border-[#0C1B4A]/60"
                    />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <label className="sr-only" htmlFor="interet-email">Email</label>
                  <input
                    id="interet-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isFr ? 'Votre email' : 'Your email'}
                    className="flex-1 rounded-full border border-[#0C1B4A]/20 bg-white/60 backdrop-blur px-6 py-3 text-[14px] sm:text-[15px] 2xl:text-[16px] placeholder:text-[#0C1B4A]/40 focus:outline-none focus:border-[#0C1B4A]/60"
                  />
                  <button
                    type="submit"
                    disabled={status === 'sending'}
                    className={`${PILL} justify-center border-[#0C1B4A] bg-[#0C1B4A] text-white hover:bg-[#0C1B4A]/90 disabled:opacity-60`}
                  >
                    {status === 'sending' ? (isFr ? 'Envoi…' : 'Sending…') : isFr ? 'Être prévenu(e)' : 'Keep me posted'}
                  </button>
                </div>
                <p className="mt-3 text-[12px] 2xl:text-[13px] text-[#0C1B4A]/50">
                  {isFr
                    ? 'Votre email sert uniquement à vous écrire au sujet de ces formations.'
                    : 'Your email is used only to write to you about these courses.'}
                </p>
                {status === 'error' && (
                  <p className="mt-3 text-[13px] sm:text-[14px] text-[#8C2F45]" role="alert">
                    {isFr ? 'L’envoi a échoué. Réessayez, ou écrivez-nous directement.' : 'Sending failed. Try again, or write to us directly.'}
                  </p>
                )}
              </form>
            )}
          </section>
        </div>
      </main>

      <Footer tone="paper" />
    </div>
  );
}
