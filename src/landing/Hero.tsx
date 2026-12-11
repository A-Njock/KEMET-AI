import { forwardRef } from "react";
import { SplitTitle } from "./SplitTitle";
import { ToolCards } from "./ToolCards";
import styles from "./Hero.module.css";

type Props = { isFr: boolean };

// The first screen's copy, fixed over the scene. Home fades it out and lifts it as the page scrolls.
export const Hero = forwardRef<HTMLElement, Props>(function Hero({ isFr }, ref) {
  const title = isFr ? "L'IA qui parle votre langue" : "AI that speaks your language";
  const subtitle = isFr
    ? "Nous concevons l'IA, la déployons dans votre entreprise et formons vos équipes."
    : "We build AI, deploy it in your business and train your teams.";
  return (
    <section ref={ref} className={styles.root} aria-label="GANP">
      <div className={styles.bottom}>
        <div className={styles.title}>
          <SplitTitle key={title} as="h1" className={styles.h1} text={title} />
          <p className={styles.sub} data-reveal="">
            {subtitle}
          </p>
        </div>
        <div className={styles.copy}>
          <div className={styles.actions}>
          </div>
        </div>
      </div>

      <div className={styles.app} data-reveal="">
        <ToolCards isFr={isFr} />
      </div>
    </section>
  );
});
