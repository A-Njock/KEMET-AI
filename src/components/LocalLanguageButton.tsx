// Answers in a local language are announced here before they exist: the list shows what is coming and nothing
// can be chosen yet. Author: A.Njock

import { useState } from 'react';

const LANGUAGES = ['Duala', 'Ewondo', 'Fulfulde'];

export default function LocalLanguageButton({ isFr }: { isFr: boolean }) {
  const [open, setOpen] = useState(false);
  const soon = isFr ? 'bientôt' : 'soon';
  const chip = 'rounded-full bg-ann-amber/20 px-1.5 py-px text-[11px] font-semibold text-ann-brown';

  return (
    <div
      className="relative hidden sm:block"   // a phone has no room for what is not ready yet
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
    >
      <button
        type="button"
        // Safari gives a clicked button no focus, and the list closes on the loss of focus
        onClick={(e) => { e.currentTarget.focus(); setOpen(!open); }}
        aria-expanded={open}
        className="text-sm text-ann-soft hover:text-ann-brown"
      >
        {isFr ? 'Langues Locales' : 'Local Languages'}
      </button>

      {/* opens upward: during a conversation the question box sits at the bottom of the window */}
      {open && (
        <ul className="absolute bottom-full left-0 z-40 mb-2 w-56 rounded-xl border border-ann-line bg-ann-card p-1 text-[13px] shadow-card">
          <li className="flex items-center justify-between rounded-lg bg-ann-pale px-3 py-1.5 font-semibold text-ann-brown">
            {isFr ? 'Par défaut' : 'Default'}
            <span aria-hidden="true">✓</span>
          </li>
          {LANGUAGES.map((name) => (
            <li key={name} aria-disabled="true" className="flex cursor-not-allowed items-center justify-between px-3 py-1.5 text-ann-soft">
              {name}
              <span className={chip}>{soon}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
