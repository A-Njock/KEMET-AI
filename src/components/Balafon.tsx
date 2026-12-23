// Anndal's balafon as a menu: each bar is a subject of law, and the chosen bar lights up and sounds.
// The bars and their colours come from the logo; the styles are in pages/Chatbot.css.
// Author: A.Njock

export interface Subject {
  name: string;
  questions: string[];
}

export const SUBJECTS: { fr: Subject[]; en: Subject[] } = {
  fr: [
    { name: 'Travail', questions: ['Quels sont mes droits en cas de licenciement ?', 'Mon contrat de travail doit-il être écrit ?'] },
    { name: 'Famille', questions: ['Comment demander un acte de naissance perdu ?', 'Qui hérite s’il n’y a pas de testament ?'] },
    { name: 'Société', questions: ['Comment créer une SARL au Cameroun ?', 'Quels impôts pour une petite entreprise ?'] },
    { name: 'Terrain', questions: ['Comment obtenir un titre foncier ?', 'Peut-on vendre un terrain sans titre foncier ?'] },
    { name: 'Pénal', questions: ['Un policier a-t-il le droit de me frapper ?', 'Que prévoit le code pénal pour le vol ?'] },
  ],
  en: [
    { name: 'Work', questions: ['What are my rights if I am dismissed?', 'Must my work contract be in writing?'] },
    { name: 'Family', questions: ['How do I replace a lost birth certificate?', 'Who inherits when there is no will?'] },
    { name: 'Business', questions: ['How do I create a company in Cameroon?', 'What taxes does a small business pay?'] },
    { name: 'Land', questions: ['How do I obtain a land title?', 'Can land be sold without a land title?'] },
    { name: 'Crime', questions: ['Is a police officer allowed to hit me?', 'What does the penal code say about theft?'] },
  ],
};

export default function Balafon({ subjects, chosen, label, onChoose }: {
  subjects: Subject[]; chosen: number | null; label: string; onChoose: (index: number) => void;
}) {
  return (
    <div className="balafon" role="group" aria-label={label}>
      {subjects.map(({ name }, i) => (
        <button
          key={name}
          type="button"
          className="balafon-bar"
          style={{ '--step': i } as React.CSSProperties}
          aria-pressed={chosen === i}
          onClick={() => onChoose(i)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
