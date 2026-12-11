// GANP's tools: the glass cards of the landing page (ToolCards.tsx) and the cards of the /outils page (Outils.tsx).
//
// To update a tool, edit its entry here:
// - logo:    the full logo, name included (the card shows only the logo): put the file in public/tools/ and set
//            e.g. "/tools/diwasa-logo.svg". null shows a gradient placeholder with the initials and the name.
// - href:    where a click goes. A path ("/chatbot") stays in the site; a full URL ("https://…") opens in a new tab.
//            null = not available yet: the card only shows its preview, with "Coming soon".
// - preview: a screenshot of the tool's page, about 1440 × 900, in public/tools/. Replace the file when the page
//            changes (same name, nothing else to edit). null shows a "Coming soon" panel instead.

export type Tool = {
  id: string;
  name: string;
  initials: string; // placeholder logo
  logo: string | null;
  logoScale?: number; // enlarges a logo whose drawing is narrow, so it looks as big as the others
  logoLight?: string; // the logo's version for light backgrounds (light landing theme), if it differs
  font?: string; // the name's typeface, when the brand has one
  href: string | null;
  status: "live" | "soon"; // "live": open to everyone; "soon": in preparation, with an email list on /outils
  preview: string | null;
  tagline: { fr: string; en: string }; // shown in the preview, followed by "by Ganp.AI"
  blurb: { fr: string; en: string };
  etymology?: { fr: string; en: string }; // what the name means, shown on /outils
  // /outils spotlight (optional)
  benefits?: { fr: string[]; en: string[] };
  sample?: { q: { fr: string; en: string }; a: { fr: string; en: string }; source: { fr: string; en: string } }; // example
  screen?: "light" | "dark"; // background of the mock app screen on /outils (the logo's version decides)
  // A paid tier in preparation, shown on /outils as "Bientôt" with an email list (demand is measured before it is built)
  upcoming?: { name: string; text: { fr: string; en: string } };
};

export const TOOLS: Tool[] = [
  {
    id: "anndal",
    name: "Anndal",
    initials: "A",
    logo: "/tools/anndal-logo.svg",
    href: "/chatbot",
    status: "live",
    preview: "/tools/anndal-preview.jpg",
    tagline: { fr: "La connaissance, c'est le pouvoir", en: "Knowledge is power" },
    etymology: {
      fr: "Anndal est un mot fulfulde, une langue locale du Cameroun ; il signifie « savoir » (ou « connaissance »).",
      en: "Anndal is Fulfulde, a local language of Cameroon; it means \"knowledge\".",
    },
    blurb: {
      fr: "Le droit camerounais, expliqué simplement.",
      en: "Cameroonian law, explained simply.",
    },
    benefits: {
      fr: [
        "Des réponses fondées sur les textes de loi camerounais",
        "Chaque réponse cite les articles utilisés",
        "Gratuit, en français et en anglais",
      ],
      en: [
        "Answers grounded in Cameroonian legal texts",
        "Every answer cites the articles it relies on",
        "Free, in French and English",
      ],
    },
    // Example shown on /outils. Replace it with a real Anndal answer (question, short answer, cited source).
    sample: {
      q: { fr: "Quels sont mes droits si je suis licencié ?", en: "What are my rights if I am dismissed?" },
      a: {
        fr: "Le Code du travail prévoit notamment un préavis et, selon votre ancienneté, une indemnité de licenciement…",
        en: "The Labour Code provides, among other things, for a notice period and, depending on seniority, severance pay…",
      },
      source: { fr: "Code du travail, loi n° 92/007", en: "Labour Code, Law No. 92/007" },
    },
    upcoming: {
      name: "Anndal Pro",
      text: {
        fr: "Pour les cabinets et les entreprises : le droit OHADA et la fiscalité en plus du droit camerounais, vos recherches sauvegardées et l’export de vos réponses.",
        en: "For firms and businesses: OHADA business law and tax on top of Cameroonian law, your searches saved and your answers exported.",
      },
    },
    screen: "light",
  },
  {
    id: "diwasa",
    name: "Diwasa", // formerly CARDIOMÉTÉO
    initials: "D",
    logo: "/tools/diwasa-logo.svg",
    logoLight: "/tools/diwasa-logo-light.svg",
    logoScale: 1.3, // a square mark: matched to Anndal's wide logo
    // A working research prototype, not deployed yet and not yet reviewed by a clinician. The preview is a real French result from it.
    href: null,
    status: "soon",
    preview: "/tools/diwasa-preview.jpg",
    etymology: {
      fr: "Diwasa est un mot douala, une langue locale du Cameroun ; il signifie « jumeau ».",
      en: "Diwasa is Duala, a local language of Cameroon; it means \"twin\".",
    },
    tagline: { fr: "La météo santé", en: "Your health forecast" },
    blurb: {
      fr: "Repérer tôt les signes d'alerte de santé pour agir à temps.",
      en: "Spot health warning signs early, to act in time.",
    },
    benefits: {
      fr: [
        "Décrivez ce que vous ressentez, avec vos mots",
        "Quelques questions courtes",
        "Une consigne claire : appeler les secours ou voir un médecin",
      ],
      en: [
        "Describe what you feel, in your own words",
        "A few short questions",
        "Clear advice: call emergency services or see a doctor",
      ],
    },
    // Example shown on /outils: the prototype's real advice for these symptoms
    sample: {
      q: {
        fr: "Depuis 30 minutes mon visage tombe à gauche et mon bras gauche est faible.",
        en: "For 30 minutes my face has been drooping on the left and my left arm is weak.",
      },
      a: {
        fr: "Appelez les secours maintenant. Notez l'heure du début des symptômes.",
        en: "Get emergency help now. Note the time the symptoms started.",
      },
      source: { fr: "Urgence", en: "Emergency" },
    },
    screen: "light",
  },
];

export const isExternal = (href: string) => /^https?:\/\//.test(href);
