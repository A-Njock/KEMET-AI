import { useReveal } from '../hooks/useReveal';
import { whatsapp } from '../lib/contact';
import { CARD, PILL } from './SolutionsOffers';

// "Nos Agents IA" (step 04 of Nos Solutions): three packaged agents, one per need of the scene above (Relation client,
// Opérations) plus one card for the sectors they are adapted to, each named after the job it does, before "Comment nous travaillons" and its cost (step 05).
// Grounding: the large firms sell reusable, named agents rather than one-off builds (IBM's asset-based consulting,
// Deloitte's Zora, Accenture's AgenticOps). At GANP's scale each one is set up on the client's own data and tools,
// keeps a human in the loop where it matters, and is quoted per client: no timelines or figures until delivered.
// Same idiom as the offers above: paper, a wine index, a Figtree title with a wine Cormorant italic line, glass cards.

type L = { fr: string; en: string };
type Agent = { name: L; domain: L; line: L; text: L; ask: L };

const AGENTS: Agent[] = [
  {
    name: { fr: 'Agent Accueil', en: 'Welcome Agent' },
    domain: { fr: 'Relation client', en: 'Customer relations' },
    line: { fr: 'Vos clients, à toute heure', en: 'Your customers, at any hour' },
    text: {
      fr: 'Répond aux questions fréquentes de vos clients sur WhatsApp ou votre site, et passe la main à votre équipe si besoin.',
      en: 'Answers your customers’ frequent questions on WhatsApp or your website, and hands over to your team when needed.',
    },
    ask: {
      fr: 'Bonjour, je souhaite parler de l’Agent Accueil pour mon entreprise.',
      en: 'Hello, I would like to talk about the Welcome Agent for my business.',
    },
  },
  {
    name: { fr: 'Agent Relances', en: 'Reminder Agent' },
    domain: { fr: 'Opérations', en: 'Operations' },
    line: { fr: 'Au bon moment', en: 'At the right time' },
    text: {
      fr: 'Rappelle à vos clients les paiements, rendez-vous et renouvellements, par WhatsApp, SMS ou email, dans le ton de votre entreprise.',
      en: 'Reminds your customers of payments, appointments and renewals, by WhatsApp, text or email, in your business’s tone.',
    },
    ask: {
      fr: 'Bonjour, je souhaite parler de l’Agent Relances pour mon entreprise.',
      en: 'Hello, I would like to talk about the Reminder Agent for my business.',
    },
  },
  {
    // Not one agent but the sectors they are adapted to: the large firms present their offer both by service and by
    // industry. Same sectors as the home page's "Secteurs" block.
    name: { fr: 'Agent spécialisé', en: 'Specialist Agent' },
    domain: { fr: 'Secteurs', en: 'Sectors' },
    line: { fr: 'Votre métier, vos règles', en: 'Your trade, your rules' },
    text: {
      fr: 'Nous adaptons nos agents au vocabulaire, aux règles et aux outils de votre secteur : banque, santé, droit, éducation, télécoms…',
      en: 'We adapt our agents to the vocabulary, rules and tools of your sector: banking, health, law, education, telecoms…',
    },
    ask: {
      fr: 'Bonjour, je souhaite parler d’un agent spécialisé pour mon secteur.',
      en: 'Hello, I would like to talk about a specialist agent for my sector.',
    },
  },
];

export default function SolutionsAgents({ isFr }: { isFr: boolean }) {
  const ref = useReveal();
  const lang = isFr ? 'fr' : 'en';

  return (
    <section
      ref={ref}
      id="agents"
      className="scroll-mt-24 bg-[#F4F1EA] text-[#0C1B4A] px-6 sm:px-10 lg:pl-14 lg:pr-40 pt-24 sm:pt-32"
      aria-labelledby="agents-title"
    >
      <div className="max-w-6xl mx-auto">
        {/* Step 04 of the page, after the scene's 01 to 03 */}
        <p className="reveal mb-5 text-[14px] tracking-[0.18em] text-[#8C2F45]" aria-hidden="true">
          04 / 05
        </p>
        <h2 id="agents-title" className="reveal leading-[1.05]">
          <span className="block font-medium tracking-[-0.035em] text-[38px] sm:text-[56px]">{isFr ? 'Nos Agents IA' : 'Our AI agents'}</span>
          <span className="block font-display italic text-[#8C2F45] text-[40px] sm:text-[60px] mt-1">
            {isFr ? 'Prêts pour votre entreprise' : 'Ready for your business'}
          </span>
        </h2>
        <p className="reveal mt-6 text-[16px] leading-relaxed text-[#0C1B4A]/70 max-w-2xl">
          {isFr
            ? 'Chaque agent est mis en place sur vos données et vos outils, puis ajusté avec vos équipes. Vous gardez la main : il vous signale ce qu’il ne sait pas traiter.'
            : 'Each agent is set up on your data and your tools, then adjusted with your teams. You stay in control: it flags what it cannot handle.'}
        </p>

        <div className="mt-12 sm:mt-14 grid md:grid-cols-3 gap-5">
          {AGENTS.map((a) => (
            <article key={a.name.fr} className={`${CARD} p-7 flex flex-col`}>
              {/* The need of the scene above that this agent answers */}
              <p className="text-[13px] tracking-[0.18em] uppercase text-[#8C2F45]">{a.domain[lang]}</p>
              <h3 className="mt-4 text-[22px] font-medium tracking-[-0.025em] leading-tight">{a.name[lang]}</h3>
              <p className="font-display italic text-[#8C2F45] text-[21px] leading-tight">{a.line[lang]}</p>
              <p className="mt-4 text-[15px] leading-relaxed text-[#0C1B4A]/70">{a.text[lang]}</p>
              <div className="mt-auto pt-7 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14px] text-[#0C1B4A]/55">{isFr ? 'Sur devis' : 'On quotation'}</p>
                <a href={whatsapp(a.ask[lang])} target="_blank" rel="noopener noreferrer" className={PILL}>
                  {isFr ? 'En parler' : 'Talk about it'}
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
