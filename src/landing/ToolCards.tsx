import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { TOOLS, isExternal, type Tool } from "./tools";
import styles from "./ToolCards.module.css";
import { LANDING_THEME } from "./theme";

// The two glass cards at the top right of the hero, one per GANP tool (tools.ts).
// Mouse: hovering a card shows a preview of the tool's page, leaving hides it, a click opens the tool.
// Touch: the first tap shows the preview (with an "Open" button), a second tap opens the tool.
// Keyboard: Tab onto a card shows its preview, Enter opens the tool, Escape closes the preview.
export function ToolCards({ isFr }: { isFr: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef(0);
  const hoverable = useRef(
    typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  ).current;
  // Whether the last input was the keyboard: focus from Tab shows the preview, focus from a click or tap doesn't
  const keyboard = useRef(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Tab" && (keyboard.current = true);
    const onPointer = () => (keyboard.current = false);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  // A tap outside the cards and the preview, or Escape, closes it
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const show = (id: string) => {
    window.clearTimeout(closeTimer.current);
    setOpen(id);
  };
  const hideSoon = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(null), 80);
  };

  const current = TOOLS.find((t) => t.id === open) ?? null;

  return (
    <div ref={rootRef} className={styles.root}>
      <div className={styles.cards}>
        {TOOLS.map((tool) => {
          const handlers = {
            onPointerEnter: (e: { pointerType: string }) => e.pointerType === "mouse" && show(tool.id),
            onPointerLeave: (e: { pointerType: string }) => e.pointerType === "mouse" && hideSoon(),
            onFocus: () => keyboard.current && show(tool.id),
            onBlur: (e: { relatedTarget: EventTarget | null }) => {
              if (!rootRef.current?.contains(e.relatedTarget as Node)) setOpen((o) => (o === tool.id ? null : o));
            },
            // Touch: the first tap only opens the preview
            onClick: (e: MouseEvent) => {
              if (!tool.href || (!hoverable && open !== tool.id)) {
                e.preventDefault();
                setOpen((o) => (o === tool.id && !tool.href ? null : tool.id));
              }
            },
            "aria-expanded": open === tool.id,
            "aria-controls": `tool-preview-${tool.id}`,
            className: styles.card,
            "data-open": open === tool.id,
          };
          const body = <CardBody tool={tool} />;
          if (!tool.href)
            return (
              <button key={tool.id} type="button" {...handlers}>
                {body}
              </button>
            );
          if (isExternal(tool.href))
            return (
              <a key={tool.id} href={tool.href} target="_blank" rel="noopener noreferrer" {...handlers}>
                {body}
              </a>
            );
          return (
            <Link key={tool.id} to={tool.href} {...handlers}>
              {body}
            </Link>
          );
        })}
      </div>

      {current && <Preview key={current.id} tool={current} isFr={isFr} />}
    </div>
  );
}

function Logo({ tool }: { tool: Tool }) {
  return tool.logo ? (
    <img
      className={styles.logo}
      src={LANDING_THEME === "light" ? (tool.logoLight ?? tool.logo) : tool.logo}
      alt={tool.name}
      style={tool.logoScale ? { transform: `scale(${Math.min(tool.logoScale, 1.15)})` } : undefined} // capped: the frame here is fixed
    />
  ) : (
    <span className={styles.logoPlaceholder} aria-hidden="true">
      {tool.initials}
    </span>
  );
}

function CardBody({ tool }: { tool: Tool }) {
  return (
    <>
      <Logo tool={tool} />
      {/* The logo carries the name; only the placeholder needs it written */}
      {!tool.logo && <span className={styles.name}>{tool.name}</span>}
    </>
  );
}

function Preview({ tool, isFr }: { tool: Tool; isFr: boolean }) {
  const soon = isFr ? "Bientôt disponible" : "Coming soon";
  const openLabel = isFr ? "Ouvrir →" : "Open →";
  let action: ReactNode = <span className={styles.soon}>{soon}</span>;
  if (tool.href)
    action = isExternal(tool.href) ? (
      <a className={styles.open} href={tool.href} target="_blank" rel="noopener noreferrer">
        {openLabel}
      </a>
    ) : (
      <Link className={styles.open} to={tool.href}>
        {openLabel}
      </Link>
    );

  return (
    <div id={`tool-preview-${tool.id}`} className={styles.preview} role="dialog" aria-label={tool.name}>
      <div className={styles.shot}>
        {tool.preview ? (
          <img src={tool.preview} alt={isFr ? `Aperçu de ${tool.name}` : `${tool.name} preview`} />
        ) : (
          <div className={styles.placeholder}>
            <Logo tool={tool} />
            <span>{soon}</span>
          </div>
        )}
      </div>
      <div className={styles.info}>
        <div className={styles.infoText}>
          <p className={styles.previewName} style={tool.font ? { fontFamily: tool.font, fontWeight: 700 } : undefined}>
            {tool.name}
          </p>
          <p className={styles.tagline}>
            {isFr ? tool.tagline.fr : tool.tagline.en} <span>by Ganp.AI</span>
          </p>
          <p className={styles.blurb}>{isFr ? tool.blurb.fr : tool.blurb.en}</p>
        </div>
        {action}
      </div>
    </div>
  );
}
