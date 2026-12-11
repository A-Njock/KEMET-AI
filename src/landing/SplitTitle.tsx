import { useEffect, useRef, type CSSProperties, type ElementType } from "react";

type Props = {
  as: ElementType;
  text: string;
  className?: string;
};

// A headline split into one inline-block span per character (inside a no-wrap span per word) for the letter reveal.
// Each character carries its index in --i; screen readers get the plain text. Inline-block spans lose the font's
// kerning, so once the font has loaded each pair's kerning is measured in a canvas and put back as a margin.
export function SplitTitle({ as: Tag, text, className }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const cs = getComputedStyle(el);
    const font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
    let live = true;
    document.fonts.load(font).then(() => {
      const ctx = document.createElement("canvas").getContext("2d");
      if (!live || !ctx) return;
      ctx.font = font;
      ctx.fontKerning = "normal";
      const w = (s: string) => ctx.measureText(s).width;
      el.querySelectorAll("[data-word]").forEach((word) => {
        const chars = [...word.querySelectorAll<HTMLElement>("[data-char]")];
        chars.forEach((span, i) => {
          if (!i) return;
          const a = chars[i - 1].textContent!;
          const b = span.textContent!;
          const kern = w(a + b) - w(a) - w(b);
          span.style.marginLeft = Math.abs(kern) > 0.01 ? `${kern / 100}em` : "";
        });
      });
    });
    return () => {
      live = false;
    };
  }, [text]);

  let i = 0;
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((word, w) => (
        <span key={w} aria-hidden="true">
          <span data-word="">
            {[...word].map((ch) => (
              <span key={i} data-char="" style={{ "--i": i++ } as CSSProperties}>
                {ch}
              </span>
            ))}
          </span>
          {w < words.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
