import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import Footer from '../components/Footer';
import VisionScene, { visionStyles, type Block } from '../vision/VisionScene';
import { VISION_PALETTE } from '../vision/theme';
import ParticleArt from '../vision/ParticleArt';
import { usePageMeta } from '../lib/seo';

// Notre vision: GANP's own text (about_content) as three points, told across one pinned, scroll-played screen
export default function About() {
  const { t, i18n } = useTranslation();
  usePageMeta('about');
  const paper = VISION_PALETTE === 'paper';
  const isFr = i18n.language.startsWith('fr');
  const [p1 = '', p2 = '', p3 = ''] = t('about_content').split('\n\n').filter((p: string) => p.trim());

  const blocks: [Block, Block, Block] = [
    {
      short: isFr ? 'Confiance' : 'Trust',
      line1: isFr ? 'Une IA de confiance' : 'Trustworthy AI',
      line2: isFr ? 'Au service de vos objectifs' : 'Serving your goals first',
      text: p1,
      cards: [
        {
          title: isFr ? 'Ancrée dans le réel' : 'Rooted in the real world',
          text: isFr
            ? 'Des agents et des outils IA conçus à partir des besoins réels des entreprises.'
            : 'AI agents and tools designed from the real needs of businesses.',
        },
        {
          title: isFr ? 'Vos objectifs d’abord' : 'Your goals first',
          text: isFr ? 'La technologie est là pour servir vos objectifs.' : 'Technology is there to serve your goals.',
        },
      ],
    },
    {
      short: isFr ? 'Démystifier' : 'Demystify',
      line1: isFr ? 'Démystifier l’IA' : 'Demystify AI',
      line2: isFr ? 'La rendre concrète' : 'Make it concrete',
      text: p2,
      cards: [
        {
          title: isFr ? 'Accessible et concrète' : 'Accessible and concrete',
          text: isFr
            ? 'Une IA que chacun peut comprendre, et utiliser au quotidien.'
            : 'AI that anyone can understand, and use every day.',
        },
        {
          title: isFr ? 'De la curiosité aux compétences' : 'From curiosity to skills',
          text: isFr
            ? 'Nous transformons la curiosité en savoir, puis le savoir en compétences opérationnelles.'
            : 'We turn curiosity into knowledge, then knowledge into operational skills.',
        },
      ],
    },
    {
      short: isFr ? 'Former' : 'Train',
      line1: isFr ? 'Former une génération' : 'Train a generation',
      line2: isFr ? 'qui la crée' : 'that builds it',
      text: p3,
      cards: [
        {
          title: isFr ? 'Transmission' : 'Passing it on',
          text: isFr
            ? 'Accompagnement des entreprises, formations et transfert réel d’expertise.'
            : 'Business support, training and a real transfer of expertise.',
        },
        {
          title: isFr ? 'Confiance et transparence' : 'Trust and transparency',
          text: isFr
            ? 'La confiance, la transparence et le développement des compétences sont au cœur de notre travail.'
            : 'Trust, transparency and skill-building are at the heart of our work.',
        },
      ],
      extra: (
        <p className={visionStyles.signature}>
          {t('about_signature_name')}, {t('about_signature_title')}
        </p>
      ),
    },
  ];

  return (
    <div className={`min-h-screen font-sans ${paper ? 'bg-[#F4F1EA]' : 'bg-[#070B1F]'}`}>
      {/* Paper: navy header over the light page; night: light text over the dark one. Both stay transparent. */}
      <Header dark={!paper} overlay />
      <VisionScene
        blocks={blocks}
        markSrc="/ganp-logo.png"
        railLabel={isFr ? 'Les trois points de notre vision' : 'The three points of our vision'}
        art={[<ParticleArt shape="compass" />, <ParticleArt shape="lamp" />]}
      />
      <Footer tone={paper ? 'paper' : 'ink'} />
    </div>
  );
}
