import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

// A page opened from a link starts at its top (or at the section its #anchor names), as on a normal website.
// Back and Forward (a "POP") keep the browser's own behaviour: you return where you were.
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();

  useLayoutEffect(() => {
    if (type === 'POP') return;
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        el.scrollIntoView({ behavior: 'instant' as ScrollBehavior });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash, type]);

  return null;
}
