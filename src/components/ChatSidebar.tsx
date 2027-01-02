// The chat's folding side panel: start a new conversation, go back to an earlier one, erase them.
// It floats clear of the header, in the site's glass, with Anndal's brown and amber.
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
  tucked?: boolean; // out of the way while an answer is read on a small screen
  onToggle: () => void;
  onNew: () => void;
  onPick: (id: string) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  unkept: boolean; // the conversation on screen is not written on the device
  onKeep: (keep: boolean) => void;
}

const GLASS = 'bg-ann-card/70 backdrop-blur-xl border border-ann-brown/10 shadow-[0_18px_40px_-24px_rgb(var(--c-shadow)/0.35)]';
const ROUND =
  'flex items-center justify-center w-9 h-9 rounded-full glass-amber-soft disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ann-wood/50';

const icon = (d: string, size = 'w-[18px] h-[18px]') => (
  <svg className={size} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={d} />
  </svg>
);

const PANEL_ICON = 'M4 7a3 3 0 013-3h10a3 3 0 013 3v10a3 3 0 01-3 3H7a3 3 0 01-3-3V7zM9.5 4v16';
const NEW_ICON = 'M12 6v12M6 12h12';
const BIN_ICON = 'M5 7h14M10 11v5M14 11v5M7.5 7l.8 11a2 2 0 002 1.8h3.4a2 2 0 002-1.8l.8-11M9.5 7V5.5a1 1 0 011-1h3a1 1 0 011 1V7';

// Earlier conversations read best by when they happened
function byAge(chats: SavedChat[], french: boolean) {
  const midnight = new Date().setHours(0, 0, 0, 0);
  const day = 24 * 60 * 60 * 1000;
  const groups = [
    { label: french ? 'Aujourd’hui' : 'Today', from: midnight },
    { label: french ? 'Hier' : 'Yesterday', from: midnight - day },
    { label: french ? '7 derniers jours' : 'Last 7 days', from: midnight - 7 * day },
    { label: french ? 'Plus ancien' : 'Older', from: 0 },
  ];
  let above = Infinity;
  return groups
    .map(({ label, from }) => {
      const items = chats.filter((c) => c.updated >= from && c.updated < above);
      above = from;
      return { label, items };
    })
    .filter((g) => g.items.length > 0);
}

export default function ChatSidebar(props: Props) {
  const { open, chats, currentId, busy, french, tucked, onToggle, onNew, onPick, onDelete, onClear, unkept, onKeep } = props;
  const newLabel = french ? 'Nouvelle conversation' : 'New conversation';

  if (!open) {
    return (
      // A small capsule: across the page on a phone, standing at the left edge on a wide screen
      <div className={`fixed left-3 lg:left-5 top-[4.5rem] sm:top-28 z-40 flex lg:flex-col gap-1 p-1 rounded-full transition-[opacity,transform,visibility] duration-200 motion-reduce:transition-none ${tucked ? 'max-lg:invisible max-lg:opacity-0 max-lg:-translate-y-3' : ''} ${GLASS}`}>
        <button type="button" className={ROUND} onClick={onToggle} aria-label={french ? 'Ouvrir le panneau' : 'Open the panel'} aria-expanded={false}>
          {icon(PANEL_ICON)}
        </button>
        <button type="button" className={ROUND} onClick={onNew} disabled={busy} aria-label={newLabel} title={newLabel}>
          {icon(NEW_ICON)}
        </button>
      </div>
    );
  }

  return (
    <>
      {/* On small screens the panel lies over the whole chat; a tap outside closes it */}
      <div className="lg:hidden fixed inset-0 z-[55] bg-ann-veil/25 backdrop-blur-[2px]" onClick={onToggle} aria-hidden="true" />
      <aside
        aria-label="Conversations"
        className={`fixed left-2 top-2 bottom-2 lg:left-5 lg:top-[max(25%,7rem)] lg:bottom-5 z-[60] lg:z-40 w-[17rem] flex flex-col rounded-3xl overflow-hidden animate-fade-in ${GLASS} max-lg:bg-ann-sheet`}
      >
        <div className="flex items-center justify-between pl-5 pr-3 pt-4 pb-2">
          <p className="font-display text-xl font-semibold text-ann-brown">Conversations</p>
          <button type="button" className={ROUND} onClick={onToggle} aria-label={french ? 'Fermer le panneau' : 'Close the panel'} aria-expanded>
            {icon(PANEL_ICON)}
          </button>
        </div>

        <div className="px-3 pb-2">
          <button
            type="button"
            onClick={onNew}
            disabled={busy}
            className="group w-full flex items-center gap-3 pl-1 pr-4 py-1 rounded-full glass-amber-soft text-sm font-semibold disabled:opacity-40"
          >
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-ann-card/90 text-ann-wood transition-transform group-hover:rotate-90">
              {icon(NEW_ICON, 'w-4 h-4')}
            </span>
            {newLabel}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-3 pb-3">
          {chats.length === 0 && (
            <p className="px-2 pt-6 text-center text-sm text-ann-soft leading-relaxed">
              {french ? 'Vos questions apparaîtront ici.' : 'Your questions will appear here.'}
            </p>
          )}
          {byAge(chats, french).map((group) => (
            <section key={group.label} className="mt-3">
              <h3 className="px-3 mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-ann-wood">{group.label}</h3>
              <ul>
                {group.items.map((chat) => {
                  const on = chat.id === currentId;
                  return (
                    <li key={chat.id} className={`group relative flex items-center rounded-xl transition-colors ${on ? 'bg-ann-amber/12' : 'hover:bg-ann-brown/[0.05]'}`}>
                      {on && <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-ann-wood" />}
                      <button
                        type="button"
                        onClick={() => onPick(chat.id)}
                        disabled={busy}
                        aria-current={on}
                        title={chat.title}
                        className={`flex-1 min-w-0 truncate text-left text-sm pl-3 pr-1 py-2.5 disabled:cursor-not-allowed ${on ? 'text-ann-deep font-medium' : 'text-ann-ink/80'}`}
                      >
                        {chat.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(chat.id)}
                        disabled={busy}
                        aria-label={`${french ? 'Supprimer' : 'Delete'} : ${chat.title}`}
                        className="p-2 text-ann-soft/70 hover:text-red-700 dark:hover:text-red-300 transition-opacity lg:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        {icon(BIN_ICON, 'w-4 h-4')}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={unkept}
          onClick={() => onKeep(unkept)}
          className="flex items-center justify-between gap-3 min-h-11 px-5 py-2 border-t border-ann-brown/10 text-left text-[13px] leading-snug text-ann-ink/80 hover:text-ann-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ann-wood/50"
        >
          <span>
            {french ? 'Ne pas garder cette conversation' : 'Don’t keep this conversation'}
            {unkept && <span className="block text-[11px] text-ann-soft">{french ? 'Elle n’est pas écrite sur cet appareil' : 'It is not written on this device'}</span>}
          </span>
          <span aria-hidden="true" className={`shrink-0 flex w-8 h-[18px] p-[2px] rounded-full border transition-colors ${unkept ? 'justify-end bg-ann-wood border-ann-wood' : 'border-ann-soft'}`}>
            <span className={`w-3 h-3 rounded-full ${unkept ? 'bg-ann-card' : 'bg-ann-soft'}`} />
          </span>
        </button>
        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-ann-brown/10 text-[11px] text-ann-soft">
          <span>{french ? 'Liste gardée sur cet appareil' : 'List kept on this device'}</span>
          {chats.length > 0 && (
            <button type="button" onClick={onClear} disabled={busy} className="hover:text-red-700 dark:hover:text-red-300 underline underline-offset-2">
              {french ? 'Tout effacer' : 'Erase all'}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
