// The chat's folding side panel: start a new conversation, go back to an earlier one, erase them.
// We have no accounts, so conversations stay on this device only.
// Author: A.Njock

export interface SavedChat {
  id: string;
  title: string;
  updated: number;
}

interface Props {
  open: boolean;
  chats: SavedChat[];
  currentId: string;
  busy: boolean; // an answer is on its way: we stay in this conversation until it lands
  french: boolean;
  onToggle: () => void;
  onNew: () => void;
  onPick: (id: string) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

const BUTTON =
  'flex items-center justify-center w-10 h-10 rounded-xl border border-[#DDE2EE] bg-white text-[#622504] shadow-card hover:border-[#AC571C] transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

const icon = (d: string) => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={d} />
  </svg>
);

const PANEL_ICON = 'M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM9 4v16';
const NEW_ICON = 'M12 5v14M5 12h14';
const BIN_ICON = 'M6 7h12M10 11v6M14 11v6M8 7l1 12h6l1-12M10 7V5h4v2';

export default function ChatSidebar(props: Props) {
  const { open, chats, currentId, busy, french, onToggle, onNew, onPick, onDelete, onClear } = props;
  const newLabel = french ? 'Nouvelle conversation' : 'New conversation';

  if (!open) {
    return (
      <div className="fixed left-3 top-16 sm:top-20 z-40 flex gap-2">
        <button type="button" className={BUTTON} onClick={onToggle} aria-label={french ? 'Ouvrir le panneau' : 'Open the panel'} aria-expanded={false}>
          {icon(PANEL_ICON)}
        </button>
        <button type="button" className={BUTTON} onClick={onNew} disabled={busy} aria-label={newLabel} title={newLabel}>
          {icon(NEW_ICON)}
        </button>
      </div>
    );
  }

  return (
    <>
      {/* On small screens the panel lies over the chat; a tap outside closes it */}
      <div className="lg:hidden fixed inset-0 z-30 bg-navy/30" onClick={onToggle} aria-hidden="true" />
      <aside
        aria-label={french ? 'Conversations' : 'Conversations'}
        className="fixed left-0 top-16 sm:top-20 bottom-0 z-40 w-64 flex flex-col gap-3 p-3 bg-white border-r border-[#DDE2EE]"
      >
        <div className="flex items-center gap-2">
          <button type="button" className={BUTTON} onClick={onToggle} aria-label={french ? 'Fermer le panneau' : 'Close the panel'} aria-expanded>
            {icon(PANEL_ICON)}
          </button>
          <button
            type="button"
            onClick={onNew}
            disabled={busy}
            className="flex-1 h-10 flex items-center justify-center gap-1.5 rounded-xl bg-[#622504] text-white text-sm font-semibold hover:bg-[#934110] transition-colors disabled:opacity-40"
          >
            {icon(NEW_ICON)}
            {newLabel}
          </button>
        </div>

        <ul className="flex-1 overflow-y-auto space-y-1">
          {chats.map((chat) => (
            <li key={chat.id} className={`group flex items-center rounded-lg ${chat.id === currentId ? 'bg-[#AC571C]/10' : 'hover:bg-ivory'}`}>
              <button
                type="button"
                onClick={() => onPick(chat.id)}
                disabled={busy}
                aria-current={chat.id === currentId}
                className="flex-1 min-w-0 truncate text-left text-sm text-navy px-3 py-2 disabled:cursor-not-allowed"
              >
                {chat.title}
              </button>
              <button
                type="button"
                onClick={() => onDelete(chat.id)}
                disabled={busy}
                aria-label={`${french ? 'Supprimer' : 'Delete'} : ${chat.title}`}
                className="p-2 text-slate/50 hover:text-red-600 lg:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              >
                {icon(BIN_ICON)}
              </button>
            </li>
          ))}
        </ul>

        <p className="text-xs text-slate/70 leading-snug">
          {french ? 'Vos conversations restent sur cet appareil.' : 'Your conversations stay on this device.'}
          {chats.length > 0 && (
            <button type="button" onClick={onClear} disabled={busy} className="block mt-1 underline hover:text-red-600">
              {french ? 'Tout effacer' : 'Erase all'}
            </button>
          )}
        </p>
      </aside>
    </>
  );
}
