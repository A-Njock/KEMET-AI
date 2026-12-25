import { SITE } from '../lib/site';
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import styles from "./MiniFooter.module.css";
import { EMAIL, WHATSAPP } from "../lib/contact";

// A slim footer strip along the bottom of the final screen (inside Features, so it shows and reveals with it).
// The rest of the site keeps the full Footer (src/components/Footer.tsx).
export function MiniFooter() {
  const { t } = useTranslation();
  const links = [
    { to: "/solutions", label: t("nav_solutions") },
    { to: "/ai-engineering", label: t("nav_data") },
    { to: "/outils", label: t("nav_tools") },
    { to: "/formations", label: t("nav_trainings") },
    { to: "/about", label: t("nav_about") },
  ];
  return (
    <footer className={styles.root}>
      <p className={styles.copy}>© {new Date().getFullYear()} GANP · {SITE.fr.city}, {SITE.fr.country}</p>
      <nav className={styles.links} aria-label="Footer">
        {links.map((l) => (
          <Link key={l.to} to={l.to}>
            {l.label}
          </Link>
        ))}
      </nav>
      <div className={styles.social}>
        <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
          </svg>
        </a>
        {EMAIL && (
          <a href={`mailto:${EMAIL}`} aria-label="Email">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M2 4h20a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 2v.5l10 6.25L22 6.5V6H2zm20 2.86-9.47 5.92a1 1 0 0 1-1.06 0L2 8.86V18h20V8.86z" />
            </svg>
          </a>
        )}
      </div>
    </footer>
  );
}
