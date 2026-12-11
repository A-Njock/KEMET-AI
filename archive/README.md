# Archive

Files the live site no longer uses, kept in case they are needed again. Nothing here is built or deployed
(the build only reads `src/` and `public/`). Archived on 11 December 2026.

- `src/pages/`
  - `HomeClassic.tsx`: the previous landing page.
  - `WhyUs.tsx`: "Pourquoi nous ?", hidden until there are real client stories.
  - `Immobilier.tsx`, `AchatVente.tsx`: old "coming soon" marketplace pages. Their addresses now redirect to the home page.
  - `outilsTheme.ts`: an earlier Produits theme.
- `src/components/`: components only those pages used (AIWorkflow, AnimatedBackground, ChatDemo, ConnectionsCounter, LanguageToggle, AnimateIn, Card, Counter, Gallery).
- `public/tools/`: the CARDIOMÉTÉO logos and preview, replaced by Diwasa.
- `public/`: unused images (hero-africa.png, ganp-logo.svg, favicon.svg).
- `notes/`: old project notes from the first version of the site.

To bring a page back, move it to its old folder under `src/` and restore its imports (they point to `src/` paths).
