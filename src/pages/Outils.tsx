import { useState, type FormEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useReveal } from '../hooks/useReveal';
import { usePageMeta } from '../lib/seo';
import { whatsapp } from '../lib/contact';
import { sendInterest } from '../lib/signup';
import { TOOLS, isExternal, type Tool } from '../landing/tools';
import { CARD, PILL } from './SolutionsOffers';

// Produits: GANP's two tools side by side, as on the landing page's hover cards but larger. Hovering (or tapping,
// or arrowing to) a tile switches the product sheet under them: what the tool does, for whom, and how to get it. The panel is never empty: Anndal shows first, and the last tool chosen stays.
// Same idiom as the other pages: paper, a Figtree title with a wine Cormorant italic line, glass cards.
type Lang = 'fr' | 'en';

// The tiles are folder tabs: the active one is the panel's own surface and joins it, the other sits lower,
// recessed. A slice of each tool's real screen fills the right of its tab, lit and in place when the tab is active.
const TILE_BASE =
  'relative overflow-hidden text-left border border-b-0 rounded-t-[22px] px-4 sm:px-7 transition-all duration-300 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0C1B4A]/40';
const tileClass = (on: boolean) =>
  on
    ? 'bg-[#FBFAF6] border-white/80 pt-5 sm:pt-7 pb-6 sm:pb-8 z-10'
    : 'bg-[#0C1B4A]/[0.035] border-[#0C1B4A]/[0.06] pt-4 sm:pt-5 pb-4 sm:pb-6 hover:bg-white/55';

export default function Outils() {
  const { i18n } = useTranslation();
  usePageMeta('outils');
  const lang: Lang = i18n.language.startsWith('fr') ? 'fr' : 'en';
  const isFr = lang === 'fr';
  const ref = useReveal();
  const [active, setActive] = useState(TOOLS[0].id);
  const [openFor, setOpenFor] = useState<string | null>(null); // the tool whose "keep me posted" form is open
  const tool = TOOLS.find((t) => t.id === active) ?? TOOLS[0];

  return (
    <div ref={ref} className="min-h-screen bg-[#F4F1EA] text-[#0C1B4A] font-sans flex flex-col">
      <Header />

      <main
        className="flex-1 w-full px-6 sm:px-10 lg:px-14 pt-32 sm:pt-40 pb-24 sm:pb-32"
        style={{ backgroundImage: 'radial-gradient(rgba(12,27,74,0.07) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
      >
        <div className="max-w-6xl mx-auto">
          <h1 className="reveal leading-[1.05]">
            <span className="block font-medium tracking-[-0.035em] text-[34px] sm:text-[46px] lg:text-[56px] 2xl:text-[64px]">
              {isFr ? 'Conçus par GANP, utiles au quotidien' : 'Made by GANP, useful every day'}
            </span>
          </h1>

          {/* The two tiles, as folder tabs over the panel */}
          {/* Each tile is a link: a live tool opens; a coming one shows its sheet with the "keep me posted" form open.
              Hovering (or focusing) a tile switches the sheet under them. */}
          <div className="reveal mt-12 sm:mt-16 grid grid-cols-2 gap-2 items-end">
            {TOOLS.map((t) => {
              const on = t.id === tool.id;
              const props = {
                id: `tab-${t.id}`,
                onPointerEnter: (e: PointerEvent<HTMLElement>) => {
                  if (e.pointerType === 'mouse') setActive(t.id);
                },
                onFocus: () => setActive(t.id),
                className: `block ${TILE_BASE} ${tileClass(on)}`,
              };
              const inside = (
                <>
                  {/* The active tab's wine edge */}
                  {on && <span aria-hidden="true" className="absolute top-0 inset-x-6 h-[2px] rounded-full bg-[#8C2F45]" />}
                  {/* A slice of the tool's real screen, faded in from the left */}
                  {t.preview && (
                    <span
                      aria-hidden="true"
                      className={`hidden sm:block absolute top-6 bottom-0 right-0 w-[52%] transition-all duration-500 motion-reduce:transition-none ${
                        on ? 'opacity-100 translate-x-0' : 'opacity-40 translate-x-3'
                      }`}
                      style={{
                        maskImage: 'linear-gradient(to right, transparent, black 40%)',
                        WebkitMaskImage: 'linear-gradient(to right, transparent, black 40%)',
                      }}
                    >
                      <img
                        src={t.preview}
                        alt=""
                        className="h-full w-full object-cover object-left-top rounded-tl-xl border-l border-t border-[#0C1B4A]/10 [transform:perspective(900px)_rotateY(-8deg)] origin-right"
                      />
                    </span>
                  )}
                  <span className="relative block sm:max-w-[52%]">
                    <span className="text-[11px] sm:text-[12px] tracking-[0.18em] uppercase text-[#8C2F45]">
                      {t.status === 'live' ? (isFr ? 'En ligne' : 'Live') : isFr ? 'Bientôt' : 'Coming soon'}
                    </span>
                    {t.logo && (
                      <img
                        src={t.logoLight ?? t.logo}
                        alt={t.name}
                        className={`mt-4 sm:mt-6 h-12 sm:h-16 lg:h-20 w-auto origin-left transition-opacity duration-300 ${on ? '' : 'opacity-60'}`}
                        style={t.logoScale ? { transform: `scale(${t.logoScale})`, transformOrigin: 'left top', marginBottom: `${(t.logoScale - 1) * 5 + 1}rem` /* the growth, plus the tagline's own gap (the two margins collapse) */ } : undefined}
                      />
                    )}
                    <span className="hidden sm:block mt-4 font-display italic text-[#8C2F45] text-[21px] leading-tight">{t.tagline[lang]}</span>
                  </span>
                </>
              );
              if (t.status === 'live' && t.href)
                return isExternal(t.href) ? (
                  <a key={t.id} href={t.href} target="_blank" rel="noopener noreferrer" {...props}>
                    {inside}
                  </a>
                ) : (
                  <Link key={t.id} to={t.href} {...props}>
                    {inside}
                  </Link>
                );
              return (
                <button
                  key={t.id}
                  type="button"
                  {...props}
                  onClick={() => {
                    setActive(t.id);
                    setOpenFor(t.id);
                  }}
                >
                  {inside}
                </button>
              );
            })}
          </div>

          {/* The preview of the chosen tool, joined to its tab; remounted on each switch so it rises in */}
          <div className="reveal mt-2">
          <section
            id="product-panel"
            aria-labelledby={`tab-${tool.id}`}
            className={`rounded-[22px] border border-[#0C1B4A]/[0.08] bg-[#FBFAF6] ${
              TOOLS.indexOf(tool) === 0 ? 'rounded-tl-none' : 'rounded-tr-none'
            } p-6 sm:p-9 lg:p-11`}
          >
            {/* Both sheets share one grid cell (the hidden one keeps its room), so the panel is the same size for both tools */}
            <div className="grid">
              {TOOLS.map((t) => (
                <div key={t.id} className={`[grid-area:1/1] ${t.id === tool.id ? '' : 'invisible'}`} aria-hidden={t.id !== tool.id}>
                  <Sheet tool={t} lang={lang} open={openFor === t.id} onOpen={() => setOpenFor(t.id)} />
                </div>
              ))}
            </div>
          </section>
          </div>

          {/* A custom tool */}
          <div className={`${CARD} mt-24 sm:mt-32 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8`}>
            <div>
              <h2 className="leading-[1.05]">
                <span className="block font-medium tracking-[-0.035em] text-[28px] sm:text-[38px]">
                  {isFr ? 'Un outil pour votre métier ?' : 'A tool for your trade?'}
                </span>
                <span className="block font-display italic text-[#8C2F45] text-[26px] sm:text-[34px] mt-1">
                  {isFr ? 'Nous le construisons avec vous' : 'We build it with you'}
                </span>
              </h2>
              <p className="mt-5 text-[15px] sm:text-[16px] leading-relaxed text-[#0C1B4A]/70 max-w-xl">
                {isFr
                  ? 'Un outil IA adapté à votre métier, à vos données et à vos équipes. Sur devis.'
                  : 'An AI tool built around your trade, your data and your teams. Quoted per project.'}
              </p>
            </div>
            <a
              href={whatsapp(isFr ? 'Bonjour, je souhaite un outil IA sur mesure.' : 'Hello, I would like a custom AI tool.')}
              target="_blank"
              rel="noopener noreferrer"
              className={`${PILL} shrink-0 self-start lg:self-auto`}
            >
              {isFr ? 'Parler à un expert' : 'Talk to an expert'}
            </a>
          </div>
        </div>
      </main>

      <Footer tone="paper" />
    </div>
  );
}

// The panel, as a printed product sheet. The description large in the serif on the left with a plain
// link, a small label/value table on the right, and one fine footer line for what is coming (its form opens on click).
// The same four rows for every tool, written for a buyer: who it serves, the problem, what it changes, how to get it
const SPECS: Record<string, { fr: [string, string][]; en: [string, string][] }> = {
  anndal: {
    fr: [
      ['Pour qui', 'Citoyens, entreprises, étudiants, juristes'],
      ['Le problème', 'Les textes de loi sont longs et difficiles à trouver'],
      ['Ce que ça change', 'Une réponse claire, avec les articles à l’appui'],
      ['Accès', 'Gratuit, en français et en anglais'],
    ],
    en: [
      ['For whom', 'Citizens, businesses, students, lawyers'],
      ['The problem', 'Legal texts are long and hard to find'],
      ['What it changes', 'A clear answer, backed by the articles'],
      ['Access', 'Free, in French and English'],
    ],
  },
  diwasa: {
    fr: [
      ['Pour qui', 'Patients, familles, centres de santé'],
      ['Le problème', 'Les signes d’alerte sont souvent reconnus trop tard'],
      ['Ce que ça change', 'Une consigne claire pour agir à temps'],
      ['Accès', 'Bientôt, prototype de recherche'],
    ],
    en: [
      ['For whom', 'Patients, families, health centres'],
      ['The problem', 'Warning signs are often recognised too late'],
      ['What it changes', 'Clear advice, to act in time'],
      ['Access', 'Coming soon, research prototype'],
    ],
  },
};

function Sheet({ tool, lang, open, onOpen }: { tool: Tool; lang: Lang; open: boolean; onOpen: () => void }) {
  const isFr = lang === 'fr';
  const live = tool.status === 'live' && tool.href;
  const specs = SPECS[tool.id]?.[lang] ?? [];
  const link =
    'group inline-flex items-center gap-3 text-[16px] font-medium text-[#0C1B4A] border-b border-[#0C1B4A]/25 pb-1 hover:border-[#8C2F45] transition-colors';
  const arrow = <span className="text-[#8C2F45] transition-transform duration-300 group-hover:translate-x-1">⟶</span>;
  const useLabel = isFr ? `Utiliser ${tool.name}` : `Use ${tool.name}`;
  const coming = tool.upcoming ? (
    <>
      <span className="block font-medium text-[#8C2F45]">{isFr ? `Bientôt : ${tool.upcoming.name}` : `Coming soon: ${tool.upcoming.name}`}</span>
      <span className="block mt-1">
        {isFr
          ? 'Pour les cabinets et les entreprises : le droit OHADA et la fiscalité en plus du droit camerounais.'
          : 'For firms and businesses: OHADA business law and tax on top of Cameroonian law.'}
      </span>
    </>
  ) : (
    // Two lines, like Anndal Pro's: the medical caution, then the required anatomy credit
    <>
      <span className="block">{isFr ? 'Ne pose pas de diagnostic et ne remplace pas un médecin.' : 'It does not make a diagnosis and does not replace a doctor.'}</span>
      {tool.id === 'diwasa' && (
        <span className="block mt-1 text-[11px] text-[#0C1B4A]/40">
          {isFr ? 'Anatomie : ' : 'Anatomy: '}BodyParts3D, © The Database Center for Life Science, CC BY 4.0
        </span>
      )}
    </>
  );
  const waitName = tool.upcoming?.name ?? tool.name;

  return (
    <div className="stage-in">
      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-16 items-start">
        <div>
          <p className="font-display text-[30px] sm:text-[36px] lg:text-[40px] leading-[1.12] tracking-[-0.01em]">{tool.blurb[lang]}</p>
          {tool.etymology && <p className="mt-4 text-[14px] leading-relaxed text-[#0C1B4A]/55">{tool.etymology[lang]}</p>}
          <div className="mt-8">
            {live ? (
              isExternal(tool.href!) ? (
                <a href={tool.href!} target="_blank" rel="noopener noreferrer" className={link}>
                  {useLabel} {arrow}
                </a>
              ) : (
                <Link to={tool.href!} className={link}>
                  {useLabel} {arrow}
                </Link>
              )
            ) : (
              <button type="button" onClick={onOpen} className={link}>
                {isFr ? 'Être prévenu(e) du lancement' : 'Hear when it launches'} {arrow}
              </button>
            )}
          </div>
        </div>

        <dl className="text-[15px] leading-snug">
          {specs.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[120px_1fr] sm:grid-cols-[150px_1fr] gap-4 py-2.5">
              <dt className="text-[#0C1B4A]/45">{k}</dt>
              <dd className="text-[#0C1B4A]/85">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-8 lg:mt-10 border-t border-[#0C1B4A]/10 pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[14px]">
        <div className="text-[#0C1B4A]/60 leading-relaxed">{coming}</div>
        {tool.upcoming && live && !open && (
          <button type="button" onClick={onOpen} className="group inline-flex items-center gap-2 self-start font-medium text-[#0C1B4A]">
            {isFr ? 'Être prévenu(e)' : 'Keep me posted'} {arrow}
          </button>
        )}
      </div>
      {open && (
        <div className="mt-2 max-w-xl">
          <Interest id={`sheet-${tool.id}`} name={waitName} label="" lang={lang} bare />
        </div>
      )}
    </div>
  );
}

// An email list for a tool that is coming: GANP measures the demand before building or opening it
function Interest({ id, name, label, text, lang, bare }: { id: string; name: string; label: string; text?: string; lang: Lang; bare?: boolean }) {
  const isFr = lang === 'fr';
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    const ok = await sendInterest({
      subject: `GANP · ${name} : liste d’attente`,
      text: isFr
        ? `Bonjour, je souhaite être prévenu(e) du lancement de ${name}.\nEmail : ${email}`
        : `Hello, I would like to hear when ${name} launches.\nEmail: ${email}`,
      fields: { email, outil: name, langue: lang },
    });
    setStatus(ok ? 'sent' : 'error');
  };
  return (
    <div className={bare ? '' : 'mt-6 border-t border-[#0C1B4A]/10 pt-5'}>
      {!bare && <p className="text-[12px] tracking-[0.18em] uppercase text-[#8C2F45]">{label}</p>}
      {text && <p className="mt-2 text-[14px] leading-relaxed text-[#0C1B4A]/65">{text}</p>}
      {status === 'sent' ? (
        <p className="mt-3 text-[15px]" role="status">
          {isFr ? `Merci. Nous vous écrirons au lancement de ${name}.` : `Thank you. We will write to you when ${name} launches.`}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-3 flex flex-col sm:flex-row gap-2.5">
          <label className="sr-only" htmlFor={`interest-${id}`}>
            Email
          </label>
          <input
            id={`interest-${id}`}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isFr ? 'Votre email' : 'Your email'}
            className="flex-1 min-w-0 rounded-full border border-[#0C1B4A]/20 bg-white/70 px-5 py-2.5 text-[15px] placeholder:text-[#0C1B4A]/40 focus:outline-none focus:border-[#0C1B4A]/60"
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="rounded-full border border-[#0C1B4A]/30 px-5 py-2.5 text-[15px] font-medium hover:bg-[#0C1B4A] hover:text-white hover:border-[#0C1B4A] transition-colors disabled:opacity-60"
          >
            {isFr ? 'Prévenez-moi' : 'Keep me posted'}
          </button>
        </form>
      )}
      {status === 'error' && (
        <p className="mt-2 text-[13px] text-[#8C2F45]" role="alert">
          {isFr ? 'L’envoi a échoué. Réessayez, ou écrivez-nous directement.' : 'Sending failed. Try again, or write to us directly.'}
        </p>
      )}
    </div>
  );
}
