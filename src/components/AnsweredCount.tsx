// The one line on Anndal's start screen that says how many questions it has already answered.
// The number climbs once, gently, from zero to its true total; it is the same figure for everyone and
// holds nothing about any visitor. Author: A.Njock
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

// The count-up eases out, so it slows as it nears the real number instead of stopping dead.
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const DURATION = 1500;   // ms for the whole climb

/** Shows "Anndal a déjà répondu à N questions." with N counting up. Renders nothing until the total is real. */
export function AnsweredCount({ total }: { total: number }) {
  const { t, i18n } = useTranslation();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (total <= 0) return;
    // People who ask for less motion see the final number at once, with no animation.
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (still) { setShown(total); return; }
    let raf = 0;
    let begin: number | null = null;
    const step = (now: number) => {
      if (begin === null) begin = now;
      const part = Math.min(1, (now - begin) / DURATION);
      setShown(Math.round(easeOut(part) * total));
      if (part < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [total]);

  if (total <= 0) return null;   // a brain with no count yet shows no line, never "0 questions"

  // The number carries its language's own grouping: a thin space in French, a comma in English.
  const locale = i18n.language.startsWith('en') ? 'en' : 'fr-FR';
  const figure = new Intl.NumberFormat(locale).format(shown);
  // The sentence lives in the locale files with a {n} marker, so the number can be set apart and styled.
  const [before, after] = t('chatbot_count').split('{n}');

  return (
    <p className="anndal-count" aria-label={t('chatbot_count').replace('{n}', new Intl.NumberFormat(locale).format(total))}>
      {before}<b>{figure}</b>{after}
    </p>
  );
}
