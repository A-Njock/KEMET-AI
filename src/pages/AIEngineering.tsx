import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useReveal } from '../hooks/useReveal';
import { usePageMeta } from '../lib/seo';
import { EMAIL, whatsapp } from '../lib/contact';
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

// The border-top three-column block used for principles and commitments
function Points({ items, lang }: { items: { title: L; text: L }[]; lang: 'fr' | 'en' }) {
  return (
    <div className="mt-10 grid md:grid-cols-3 gap-8">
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

  const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent(isFr ? 'Ingénierie IA, projet pilote' : 'AI Engineering, pilot project')}`;
  const ask = isFr
    ? 'Bonjour, je souhaite cadrer un projet pilote d’ingénierie IA ou de données avec GANP.'
    : 'Hello, I would like to scope an AI engineering or data pilot with GANP.';

  const sectionTitle = 'block font-medium tracking-[-0.035em] text-[30px] sm:text-[42px]';
  const sectionLine = 'block font-display italic text-[#8C2F45] text-[30px] sm:text-[44px] mt-1';
  const indexLabel = 'reveal mb-5 text-[14px] tracking-[0.18em] text-[#8C2F45]';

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
              {isFr ? 'Du prototype à la production' : 'From prototype to production'}
            </span>
            <span className="block font-display italic text-[#8C2F45] text-[36px] sm:text-[50px] lg:text-[60px] 2xl:text-[68px] mt-1">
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

          {/* 01: engineering */}
          <section id="engineering" className="scroll-mt-28 mt-24 sm:mt-32" aria-labelledby="engineering-title">
            <p className={indexLabel} aria-hidden="true">01 / 02</p>
            <h2 id="engineering-title" className="reveal leading-[1.05]">
              <span className={sectionTitle}>{isFr ? 'Ce que nous construisons' : 'What we build'}</span>
              <span className={sectionLine}>{isFr ? 'De l’idée au système en service' : 'From idea to a system in service'}</span>
            </h2>
            <ServiceGrid items={ENGINEERING} lang={lang} />
            <Points items={PRINCIPLES} lang={lang} />
            <p className="reveal mt-8 text-[14px] text-[#0C1B4A]/60">
              {isFr ? 'Pilote cadré · Projet sur devis · Renfort mensuel' : 'Scoped pilot · Quoted project · Monthly support'}
            </p>
          </section>

          {/* 02: data for companies that build models */}
          <section id="data" className="scroll-mt-28 mt-24 sm:mt-32" aria-labelledby="data-title">
            <p className={indexLabel} aria-hidden="true">02 / 02</p>
            <h2 id="data-title" className="reveal leading-[1.05]">
              <span className={sectionTitle}>{isFr ? 'Données IA' : 'AI Data'}</span>
              <span className={sectionLine}>{isFr ? 'Les langues africaines, prêtes pour l’IA' : 'African languages, ready for AI'}</span>
            </h2>
            <p className="reveal mt-6 text-[15px] sm:text-[16px] leading-relaxed text-[#0C1B4A]/70 max-w-2xl">
              {isFr
                ? 'Pour les entreprises qui construisent des modèles d’IA. Nos annotateurs, linguistes et spécialistes (juristes, médecins) travaillent en français, en anglais et dans les principales langues du Cameroun.'
                : 'For companies that build AI models. Our annotators, linguists and specialists (lawyers, doctors) work in French, English and the main languages of Cameroon.'}
            </p>
            <ul className="reveal mt-6 flex flex-wrap gap-2" aria-label={isFr ? 'Langues' : 'Languages'}>
              {LANGUAGES.map((l) => (
                <li key={l.fr} className="px-4 py-1.5 rounded-full border border-[#0C1B4A]/20 bg-white/50 text-[14px] text-[#0C1B4A]/80">
                  {l[lang]}
                </li>
              ))}
            </ul>
            <ServiceGrid items={DATA} lang={lang} />
            <Points items={COMMITMENTS} lang={lang} />
          </section>

          {/* Start small */}
          <div className={`${CARD} mt-24 sm:mt-32 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8`}>
            <div>
              <h2 className="leading-[1.05]">
                <span className="block font-medium tracking-[-0.035em] text-[28px] sm:text-[38px]">
                  {isFr ? 'Commencez par une tâche' : 'Start with one task'}
                </span>
                <span className="block font-display italic text-[#8C2F45] text-[26px] sm:text-[34px] mt-1">
                  {isFr ? 'Un pilote cadré' : 'A scoped pilot'}
                </span>
              </h2>
              <p className="mt-5 text-[15px] sm:text-[16px] leading-relaxed text-[#0C1B4A]/70 max-w-xl">
                {isFr
                  ? 'Envoyez-nous une tâche et quelques exemples réels, ou un premier lot de données. Nous testons, puis vous remettons un rapport écrit : ce qui marche, ce qui échoue, ce que coûterait la suite. Sur devis.'
                  : 'Send us one task and a few real examples, or a first batch of data. We test, then send you a written report: what works, what fails, what the next step would cost. Quoted per project.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a href={mailto} className={`${PILL} !bg-[#0C1B4A] !text-white !border-[#0C1B4A] hover:!bg-[#0C1B4A]/90`}>
                {isFr ? 'Cadrer un pilote' : 'Scope a pilot'}
              </a>
              <a href={whatsapp(ask)} target="_blank" rel="noopener noreferrer" className={PILL}>
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </main>

      <Footer tone="paper" />
    </div>
  );
}
