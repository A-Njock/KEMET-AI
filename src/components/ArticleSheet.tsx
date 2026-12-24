// The article behind a number such as [2], in a panel that rises from the bottom of a phone or a tablet and stands
// beside the answer on a computer. It is a native dialog: Escape and the browser close it, and the reader comes back
// to the same line. Author: A.Njock

import { useEffect, useRef } from 'react';
import { Reference, type Source } from './SourceList';

export default function ArticleSheet({ source, position, french, onClose }: {
  source: Source; position: number; french: boolean; onClose: () => void;
}) {
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = sheet.current;
    if (!dialog || dialog.open) return;
    // the room on the left of the answer, for the width of the panel on a computer (Chatbot.css)
    dialog.style.setProperty('--beside', `${(dialog.parentElement?.getBoundingClientRect().left ?? 0) - 12}px`);
    dialog.showModal();
  }, []);

  return (
    <dialog
      ref={sheet}
      className="sheet"
      aria-label={source.article}
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}   // a tap beside the panel
    >
      <div className="sheet-body">
        <button type="button" className="sheet-close" onClick={() => sheet.current?.close()} aria-label={french ? 'Fermer' : 'Close'}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <Reference source={source} position={position} french={french} always />
      </div>
    </dialog>
  );
}
