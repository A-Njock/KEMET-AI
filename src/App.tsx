import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import NewLookPage from './newlook/NewLookPage';
import Chatbot from './pages/Chatbot';
import ScrollToTop from './components/ScrollToTop';

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        {/* The new look: five pages (the tools are further down). The earlier site is kept in git (tag v-before-new-look): check that tag out to bring it back */}
        <Route path="/" element={<NewLookPage key="home" name="home" />} />
        <Route path="/ai-labs" element={<NewLookPage key="ai-labs" name="ai-labs" />} />
        <Route path="/businesses" element={<NewLookPage key="businesses" name="businesses" />} />
        <Route path="/training" element={<NewLookPage key="training" name="training" />} />
        {/* Links to the earlier pages land on their new home */}
        <Route path="/solutions" element={<Navigate to="/businesses" replace />} />
        <Route path="/ai-engineering" element={<Navigate to="/ai-labs" replace />} />
        <Route path="/donnees-ia" element={<Navigate to="/ai-labs" replace />} />
        <Route path="/formations" element={<Navigate to="/training" replace />} />
        <Route path="/outils" element={<NewLookPage key="tools" name="tools" />} />
        {/* The old "coming soon" marketplace pages are archived (archive/src/pages): their links land on the home page */}
        <Route path="/immobilier" element={<Navigate to="/" replace />} />
        <Route path="/achat-vente" element={<Navigate to="/" replace />} />
        <Route path="/chatbot" element={<Chatbot />} />
        <Route path="/about" element={<Navigate to="/#about" replace />} />
        {/* "Pourquoi nous ?" is hidden until there are real client stories; the page is kept in archive/src/pages/WhyUs.tsx */}
        <Route path="/pourquoi-nous" element={<Navigate to="/businesses" replace />} />
        {/* An address we do not know, mistyped or very old */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

