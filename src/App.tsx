import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Solutions from './pages/Solutions';
import Outils from './pages/Outils';
import Formations from './pages/Formations';
import AIEngineering from './pages/AIEngineering';
import Immobilier from './pages/Immobilier';
import AchatVente from './pages/AchatVente';
import Chatbot from './pages/Chatbot';
import About from './pages/About';
import ScrollToTop from './components/ScrollToTop';

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/solutions" element={<Solutions />} />
        <Route path="/ai-engineering" element={<AIEngineering />} />
        {/* The AI Data page is now part 02 of AI Engineering: links already shared still land on it */}
        <Route path="/donnees-ia" element={<Navigate to="/ai-engineering#data" replace />} />
        <Route path="/outils" element={<Outils />} />
        <Route path="/formations" element={<Formations />} />
        <Route path="/immobilier" element={<Immobilier />} />
        <Route path="/achat-vente" element={<AchatVente />} />
        <Route path="/chatbot" element={<Chatbot />} />
        <Route path="/about" element={<About />} />
        {/* "Pourquoi nous ?" is hidden until there are real client stories; the page stays in pages/WhyUs.tsx */}
        <Route path="/pourquoi-nous" element={<Navigate to="/solutions" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

