import { useReveal } from '../hooks/useReveal';
import { whatsapp } from '../lib/contact';

// "Comment nous travaillons": GANP's five engagement steps, after the Nos Solutions scene.
// Same idiom as Notre Vision: paper, a wine index, a Figtree title with a wine Cormorant italic line, soft glass cards.
// The two entry offers (diagnostic, bootcamp) are fixed-price; the other three are quoted.

type L = { fr: string; en: string };
type Offer = { title: L; line: L; text: L; price?: L; cta?: L; ask?: L };

const OFFERS: Offer[] = [
  {
    title: { fr: 'Diagnostic IA', en: 'AI diagnostic' },
    line: { fr: 'Savoir où l’IA paie', en: 'Know where AI pays off' },
    text: {
      fr: 'Deux semaines d’entretiens et d’analyse de vos données. Vous recevez un rapport écrit : vos projets classés par priorité, les gains estimés et une revue des risques (données personnelles selon la loi n° 2024/017, contrôle humain).',
      en: 'Two weeks of interviews and a look at your data. You receive a written report: your projects ranked by priority, estimated gains and a risk review (personal data under law no. 2024/017, human oversight).',
    },
    price: { fr: 'à partir de 500\u00a0000\u00a0FCFA', en: 'from 500,000\u00a0FCFA' },
    cta: { fr: 'Réserver un diagnostic', en: 'Book a diagnostic' },
    ask: {
      fr: 'Bonjour, je souhaite réserver un diagnostic IA, avec la revue des risques, pour mon entreprise.',
      en: 'Hello, I would like to book an AI diagnostic, with the risk review, for my business.',
    },
  },
  {
    title: { fr: 'Bootcamp', en: 'Bootcamp' },
    line: { fr: 'Un prototype en trois jours', en: 'A prototype in three days' },
    text: {
      fr: 'Trois jours chez vous ou chez nous, avec votre équipe, sur vos données. Vous repartez avec un prototype qui fonctionne. Un ingénieur GANP peut ensuite vous accompagner jusqu’à la mise en service.',
      en: 'Three days at your premises or ours, with your team, on your data. You leave with a working prototype. A GANP engineer can then stay with you until it goes live.',
    },
    price: { fr: 'à partir de 750\u00a0000\u00a0FCFA', en: 'from 750,000\u00a0FCFA' },
    cta: { fr: 'Réserver un bootcamp', en: 'Book a bootcamp' },
    ask: {
      fr: 'Bonjour, je souhaite réserver un bootcamp IA de trois jours pour mon équipe.',
      en: 'Hello, I would like to book a three-day AI bootcamp for my team.',
    },
  },
  {
    title: { fr: 'Conformité et suivi', en: 'Compliance and support' },
    line: { fr: 'Dans la durée', en: 'For the long run' },
    text: {
      fr: 'Audit de vos outils IA au regard de la loi n° 2024/017 sur les données personnelles, avec un juriste partenaire. Puis hébergement, suivi et améliorations.',
      en: 'An audit of your AI tools under Cameroon’s personal data law no. 2024/017, with a partner lawyer. Then hosting, monitoring and improvements.',
    },
  },
];

export const CARD = 'reveal rounded-[22px] border border-white/70 bg-white/60 shadow-[0_18px_50px_-28px_rgba(12,27,74,0.28)] backdrop-blur';
export const PILL =
  'inline-flex items-center px-6 py-3 rounded-full border border-[#0C1B4A]/30 text-[#0C1B4A] text-[15px] font-medium hover:bg-[#0C1B4A] hover:text-white hover:border-[#0C1B4A] transition-colors';

export default function SolutionsOffers({ isFr }: { isFr: boolean }) {
  const ref = useReveal();
  const lang = isFr ? 'fr' : 'en';
  const index = (i: number) => `0${i + 1} / 0${OFFERS.length}`;

  return (
    <section
      ref={ref}
      id="offres"
      className="scroll-mt-24 bg-[#F4F1EA] text-[#0C1B4A] px-6 sm:px-10 lg:pl-14 lg:pr-40 py-24 sm:py-32"
      aria-labelledby="offres-title"
    >
      <div className="max-w-6xl mx-auto">
        {/* Step 05 of the page, after the scene's 01 to 03 and Nos Agents IA (04) */}
        <p className="reveal mb-5 text-[14px] tracking-[0.18em] text-[#8C2F45]" aria-hidden="true">
          05 / 05
        </p>
        <h2 id="offres-title" className="reveal leading-[1.05]">
          <span className="block font-medium tracking-[-0.035em] text-[38px] sm:text-[56px]">
            {isFr ? 'Comment nous travaillons' : 'How we work'}
          </span>
          <span className="block font-display italic text-[#8C2F45] text-[40px] sm:text-[60px] mt-1">
            {isFr ? 'Par étapes, à votre rythme' : 'Step by step, at your pace'}
          </span>
        </h2>

        {/* The two entry offers, with their fixed prices */}
        <div className="mt-14 sm:mt-20 grid md:grid-cols-2 gap-5">
          {OFFERS.slice(0, 2).map((o, i) => (
            <article key={o.title.fr} className={`${CARD} p-7 sm:p-10 flex flex-col`}>
              <p className="text-[13px] tracking-[0.18em] text-[#8C2F45]">{index(i)}</p>
              <h3 className="mt-4 text-[28px] sm:text-[32px] font-medium tracking-[-0.03em] leading-tight">{o.title[lang]}</h3>
              <p className="font-display italic text-[#8C2F45] text-[24px] sm:text-[26px] leading-tight">{o.line[lang]}</p>
              <p className="mt-5 text-[16px] leading-relaxed text-[#0C1B4A]/70 max-w-md">{o.text[lang]}</p>
              <div className="mt-auto pt-8 flex flex-wrap items-center justify-between gap-4">
                <p className="text-[17px] font-medium">{o.price![lang]}</p>
                <a href={whatsapp(o.ask![lang])} target="_blank" rel="noopener noreferrer" className={PILL}>
                  {o.cta![lang]}
                </a>
              </div>
            </article>
          ))}
        </div>

        {/* What follows, quoted per project: one card across the row */}
        <div className="mt-5 grid gap-5">
          {OFFERS.slice(2).map((o, k) => (
            <article key={o.title.fr} className={`${CARD} p-7 flex flex-col`}>
              <p className="text-[13px] tracking-[0.18em] text-[#8C2F45]">{index(k + 2)}</p>
              <h3 className="mt-4 text-[22px] font-medium tracking-[-0.025em] leading-tight">{o.title[lang]}</h3>
              <p className="font-display italic text-[#8C2F45] text-[21px] leading-tight">{o.line[lang]}</p>
              <p className="mt-4 text-[15px] leading-relaxed text-[#0C1B4A]/70 max-w-2xl">{o.text[lang]}</p>
              <p className="mt-auto pt-6 text-[14px] text-[#0C1B4A]/55">{isFr ? 'Sur devis' : 'On quotation'}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
