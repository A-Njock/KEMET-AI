import { useEffect, useRef } from 'react';

// Elements with .reveal inside the returned ref fade and rise into view once (index.css);
// with reduced motion they show at once. Elements added later (a layout that switches on resize, zoom or
// rotation, such as the pinned steps on Ingénierie IA) are picked up too, so they never stay invisible.
export function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = reduced
      ? null
      : new IntersectionObserver(
          (entries) =>
            entries.forEach((e) => {
              if (e.isIntersecting) {
                e.target.classList.add('visible');
                io!.unobserve(e.target);
              }
            }),
          { threshold: 0.15 },
        );
    const watch = (scope: ParentNode) =>
      scope.querySelectorAll<HTMLElement>('.reveal:not(.visible)').forEach((el) => (io ? io.observe(el) : el.classList.add('visible')));
    watch(root);
    const mo = new MutationObserver((records) => {
      for (const r of records)
        r.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.matches('.reveal:not(.visible)')) (io ? io.observe(n) : n.classList.add('visible'));
          watch(n);
        });
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io?.disconnect();
    };
  }, []);
  return ref;
}
