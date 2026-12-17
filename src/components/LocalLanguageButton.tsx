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
      className="relative"
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
    >
      <button
        type="button"
        // Safari gives a clicked button no focus, and the list closes on the loss of focus
        onClick={(e) => { e.currentTarget.focus(); setOpen(!open); }}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#DDE2EE] bg-[#F6F7FB] px-3 py-[5px] text-[13px] text-slate/70 transition-colors hover:text-[#622504]"
      >
        {isFr ? 'Réponse en langue locale' : 'Local language answer'}
        <span className={chip}>{soon}</span>
      </button>

      {/* opens upward: the question box sits at the bottom of the window */}
      {open && (
        <ul className="absolute bottom-full left-0 z-40 mb-2 w-56 rounded-xl border border-[#DDE2EE] bg-white p-1 text-[13px] shadow-card">
          <li className="flex items-center justify-between rounded-lg bg-royal/10 px-3 py-1.5 font-semibold text-[#622504]">
            {isFr ? 'Par défaut' : 'Default'}
            <span aria-hidden="true">✓</span>
          </li>
          {LANGUAGES.map((name) => (
            <li key={name} aria-disabled="true" className="flex cursor-not-allowed items-center justify-between px-3 py-1.5 text-slate/60">
              {name}
              <span className={chip}>{soon}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
