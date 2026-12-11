import { forwardRef, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { whatsapp } from "../lib/contact";
import { MiniFooter } from "./MiniFooter";
import { SplitTitle } from "./SplitTitle";
import { ToolCards } from "./ToolCards";
import { TOOLS, isExternal } from "./tools";
import styles from "./Features.module.css";

type Item = { label: string; href?: string };
type Box = { title: string; items: Item[]; cta: { label: string; href: string } };

// A path stays in the site; a full URL (WhatsApp, a tool's own site) opens in a new tab
function To({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return isExternal(href) ? (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : (
    <Link className={className} to={href}>
      {children}
    </Link>
  );
}

// The last screen, fixed over the cube. Home shows it near the end of the scroll and sets data-inview to play its
// reveal. Nothing here may get an opacity, transform or filter on a shared ancestor of the cards: it would stop their
// glass from blurring the canvas.
// Three boxes: the sectors GANP serves (linked where a tool or page exists), the expert data work that AI model builders
// subcontract, offered from Africa, and what a client gains.
export const Features = forwardRef<HTMLElement>(function Features(_, ref) {
  const { i18n } = useTranslation();
  const isFr = i18n.language.startsWith("fr");
  const cardio = TOOLS.find((x) => x.id === "diwasa")!;
  const cardioHref =
    cardio.href ?? whatsapp(isFr ? `Bonjour, je souhaite demander l’accès à ${cardio.name}.` : `Hello, I would like to request access to ${cardio.name}.`);

  const boxes: Box[] = isFr
    ? [
        {
          title: "Secteurs",
          items: [
            { label: "Banque" },
            { label: "Droit", href: "/chatbot" },
            { label: "Éducation", href: "/formations" },
            { label: "Santé", href: cardioHref },
            { label: "Télécommunications" },
            { label: "Et bien d'autres" },
          ],
          cta: { label: "Voir nos produits →", href: "/outils" },
        },
        {
          title: "Ingénierie et données IA",
          items: [
            { label: "Assistants et agents (RAG)" },
            { label: "Évaluation des modèles" },
            { label: "Ajustement des modèles" },
            { label: "Données et voix en langues africaines" },
            { label: "Déploiement et suivi" },
          ],
          cta: {
            label: "Découvrir →",
            href: "/ai-engineering",
          },
        },
        {
          title: "Ce que vous y gagnez",
          items: [
            { label: "Un meilleur engagement client" },
            { label: "Les tâches répétitives automatisées" },
            { label: "Des résultats mesurés avant le lancement" },
            { label: "Des équipes autonomes après notre départ" },
            { label: "Des coûts d'inférence réduits par distillation" },
          ],
          cta: { label: "Nos solutions →", href: "/solutions" },
        },
      ]
    : [
        {
          title: "Sectors we serve",
          items: [
            { label: "Banking" },
            { label: "Law", href: "/chatbot" },
            { label: "Education", href: "/formations" },
            { label: "Health", href: cardioHref },
            { label: "Telecommunications" },
            { label: "And many more" },
          ],
          cta: { label: "See our products →", href: "/outils" },
        },
        {
          title: "AI engineering and data",
          items: [
            { label: "Assistants and agents (RAG)" },
            { label: "Model evaluation" },
            { label: "Fine-tuning" },
            { label: "Data and voice in African languages" },
            { label: "Deployment and monitoring" },
          ],
          cta: {
            label: "Learn more →",
            href: "/ai-engineering",
          },
        },
        {
          title: "What you gain",
          items: [
            { label: "Better customer engagement" },
            { label: "Repetitive tasks automated" },
            { label: "Results measured before launch" },
            { label: "Teams that run it without us" },
            { label: "Lower inference costs through distillation" },
          ],
          cta: { label: "Our solutions →", href: "/solutions" },
        },
      ];

  const heading = isFr ? "Solutions IA sur mesure" : "Tailored AI Solutions";
  return (
    <section ref={ref} className={styles.root} id="platform" aria-label={heading}>
      <div className={styles.head}>
        <SplitTitle key={heading} as="h2" className={styles.h2} text={heading} />
        <div className={styles.tools}>
          <ToolCards isFr={isFr} />
        </div>
      </div>
      <ol className={styles.cards}>
        {boxes.map((b, i) => (
          <li key={b.title} className={styles.card} style={{ "--k": i } as CSSProperties}>
            <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
            <div className={styles.text}>
              <h3 className={styles.title}>{b.title}</h3>
              <ul className={styles.list}>
                {b.items.map((it) => (
                  <li key={it.label}>
                    {it.href ? (
                      <To href={it.href} className={styles.itemLink}>
                        {it.label}
                      </To>
                    ) : (
                      it.label
                    )}
                  </li>
                ))}
              </ul>
              <To href={b.cta.href} className={styles.arrow}>
                {b.cta.label}
              </To>
            </div>
          </li>
        ))}
      </ol>
      <MiniFooter />
    </section>
  );
});
