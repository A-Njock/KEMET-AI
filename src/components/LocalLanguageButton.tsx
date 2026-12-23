// Answers in a local language are announced here before they exist: the list shows what is coming and nothing
// can be chosen yet. Author: A.Njock

import { useState } from 'react';

const LANGUAGES = ['Duala', 'Ewondo', 'Fulfulde'];

export default function LocalLanguageButton({ isFr }: { isFr: boolean }) {
  const [open, setOpen] = useState(false);
  const soon = isFr ? 'bientôt' : 'soon';
  const chip = 'rounded-full bg-[#EBA01C]/20 px-1.5 py-px text-[11px] font-semibold text-[#622504]';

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
        className="text-sm text-[#80604B] hover:text-[#622504]"
      >
        {isFr ? 'Langues locales, bientôt' : 'Local languages, soon'}
      </button>

      {/* opens upward: during a conversation the question box sits at the bottom of the window */}
      {open && (
        <ul className="absolute bottom-full left-0 z-40 mb-2 w-56 rounded-xl border border-[#EAD9C6] bg-white p-1 text-[13px] shadow-card">
          <li className="flex items-center justify-between rounded-lg bg-[#F7E6CD] px-3 py-1.5 font-semibold text-[#622504]">
            {isFr ? 'Par défaut' : 'Default'}
            <span aria-hidden="true">✓</span>
          </li>
          {LANGUAGES.map((name) => (
            <li key={name} aria-disabled="true" className="flex cursor-not-allowed items-center justify-between px-3 py-1.5 text-[#80604B]">
              {name}
              <span className={chip}>{soon}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
