import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import Footer from '../components/Footer';
import VisionScene, { type Block } from '../vision/VisionScene';
import { VISION_PALETTE } from '../vision/theme';
import SolutionsOffers from './SolutionsOffers';
import SolutionsAgents from './SolutionsAgents';
import ParticleArt from '../vision/ParticleArt';
import { usePageMeta } from '../lib/seo';

// Nos Solutions: told in the same pinned, scroll-played scene as Notre Vision, so the two pages read as one site.
// Three points, after the promise "vos clients, vos opérations, vos données"; the 14 services are grouped into them.
// Then "Comment nous travaillons": the five engagement steps (SolutionsOffers).
export default function Solutions() {
  const { i18n } = useTranslation();
  usePageMeta('solutions');
  const paper = VISION_PALETTE === 'paper';
  const isFr = i18n.language.startsWith('fr');

  // The header stays transparent over the scene (as on Notre Vision), and turns solid as soon as the section after
  // it (Nos Agents IA) comes on screen, which is when the scene starts to scroll away: nothing slides under the logo
  const [pastScene, setPastScene] = useState(false);
  useEffect(() => {
    const check = () => setPastScene((document.getElementById('agents')?.getBoundingClientRect().top ?? Infinity) < window.innerHeight);
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  const blocks: [Block, Block, Block] = [
    {
      short: isFr ? 'Relation client' : 'Customer relations',
      line1: isFr ? 'Parler à vos clients' : 'Talk to your customers',
      line2: isFr ? 'Dans leur langue' : 'In their language',
      text: isFr
        ? 'Des assistants qui répondent sur WhatsApp, votre site ou au téléphone, analysent les retours de vos clients et personnalisent vos offres. Et des contenus rédigés et traduits dans le ton de votre marque.'
        : 'Assistants that answer on WhatsApp, your website or by phone, read your customers’ feedback and tailor your offers. And content written and translated in your brand’s voice.',
      cards: [
        {
          // Not "AI agents and chatbots": the Welcome Agent in step 04 already offers that
          title: isFr ? 'Analyse des avis clients' : 'Customer feedback analysis',
          text: isFr
            ? 'Ce que disent vos clients, trié par sujet et par humeur, pour savoir quoi améliorer.'
            : 'What your customers say, sorted by topic and mood, so you know what to improve.',
        },
        {
          title: isFr ? 'Contenu et traduction' : 'Content and translation',
          text: isFr
            ? 'Textes, emails et campagnes, en français, en anglais et dans les langues locales.'
            : 'Copy, emails and campaigns, in French, English and local languages.',
        },
      ],
    },
    {
      short: isFr ? 'Opérations' : 'Operations',
      line1: isFr ? 'Alléger vos opérations' : 'Lighten your operations',
      line2: isFr ? 'Moins de saisie' : 'Less typing',
      text: isFr
        ? 'Nous automatisons le travail répétitif : lecture des documents, saisie et synchronisation des données, validations, suivi des stocks. Vos équipes gardent leur temps pour ce qui compte.'
        : 'We automate the repetitive work: reading documents, entering and syncing data, approvals, stock tracking. Your teams keep their time for what matters.',
      cards: [
        {
          title: isFr ? 'Documents' : 'Documents',
          text: isFr
            ? 'Factures, contrats et formulaires lus, extraits et classés automatiquement.'
            : 'Invoices, contracts and forms read, extracted and filed automatically.',
        },
        {
          title: isFr ? 'Flux de travail' : 'Workflows',
          text: isFr
            ? 'Vos outils reliés entre eux, les validations automatisées.'
            : 'Your tools connected, approvals automated.',
        },
      ],
    },
    {
      short: isFr ? 'Décisions' : 'Decisions',
      line1: isFr ? 'Faire parler vos données' : 'Make your data talk',
      line2: isFr ? 'Pour décider plus vite' : 'To decide faster',
      text: isFr
        ? 'Posez vos questions en langage courant, obtenez rapports et prévisions, repérez les anomalies avant qu’elles ne coûtent. Et si votre besoin n’est pas ici, nous le construisons.'
        : 'Ask questions in plain language, get reports and forecasts, spot anomalies before they cost you. And if your need is not here, we build it.',
      cards: [
        {
          title: isFr ? 'Rapports en langage courant' : 'Plain-language reports',
          text: isFr ? 'Une question, et la réponse arrive en tableau ou en phrase.' : 'Ask a question, get the answer as a table or a sentence.',
        },
        {
          title: isFr ? 'Prévoir et surveiller' : 'Forecast and watch',
          text: isFr
            ? 'Ventes, stocks, fraude : voir venir plutôt que constater.'
            : 'Sales, stock, fraud: see it coming instead of finding out afterwards.',
        },
      ],
      extra: (
        <a
          href="#offres"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#0C1B4A]/30 text-[#0C1B4A] text-[15px] font-medium hover:bg-[#0C1B4A] hover:text-white hover:border-[#0C1B4A] transition-colors"
        >
          {isFr ? 'Commencer par un diagnostic' : 'Start with a diagnostic'}
        </a>
      ),
    },
  ];

  return (
    <div className={`min-h-screen font-sans ${paper ? 'bg-[#F4F1EA]' : 'bg-[#070B1F]'}`}>
      <Header dark={!paper} overlay={!pastScene} />
      {/* Step 04 is the "Comment nous travaillons" section below: counted in the labels, linked from the rail */}
      <VisionScene
        backdrop="dots"
        blocks={blocks}
        total={5}
        railLinks={[
          { short: isFr ? 'Agents IA' : 'AI agents', href: '#agents' },
          { short: isFr ? 'Coût' : 'Cost', href: '#offres' },
        ]}
        markSrc="/ganp-logo.png"
        art={[<ParticleArt shape="cube" />, <ParticleArt shape="pages" />]}
        railLabel={isFr ? 'Nos solutions, nos agents IA, notre méthode et son coût' : 'Our solutions, our AI agents, our method and its cost'}
      />
      <SolutionsAgents isFr={isFr} />
      <SolutionsOffers isFr={isFr} />
      <Footer tone={paper ? 'paper' : 'ink'} />
    </div>
  );
}
