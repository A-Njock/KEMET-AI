import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { WHATSAPP } from '../lib/contact';

// "Why us?" — holding page. It will become the story of one solution, from a real problem to the AI solution,
// its impact and the vision ahead, once that content is ready. The landing hero's second button links here.
export default function WhyUs() {
  const { i18n } = useTranslation();
  const isFr = i18n.language.startsWith('fr');

  return (
    <div className="min-h-screen bg-ivory font-sans flex flex-col">
      <Header />
      <main className="flex-1 flex items-center">
        <section className="max-w-3xl mx-auto px-6 lg:px-8 pt-32 pb-24 text-center">
          <h1 className="font-display text-5xl md:text-6xl font-semibold text-navy mb-6">
            {isFr ? 'Pourquoi nous ?' : 'Why us?'}
          </h1>
          <p className="text-lg md:text-xl text-slate leading-relaxed mb-10">
            {isFr
              ? "Comment nous passons d'un problème réel à une solution d'IA : bientôt en ligne."
              : 'How we go from a real problem to an AI solution: coming soon.'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/solutions" className="btn-primary">
              {isFr ? 'Découvrir nos solutions' : 'Explore our solutions'}
            </Link>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="btn-secondary">
              {isFr ? 'Contactez-nous' : 'Contact us'}
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
