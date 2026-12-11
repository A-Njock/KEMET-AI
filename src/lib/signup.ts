import { EMAIL, FORM_ENDPOINT, whatsapp } from './contact';

// One way to send an "I'm interested" sign-up from any form on the site (training courses, Anndal Pro, ...).
// With FORM_ENDPOINT set (a form service that emails GANP), it posts the fields and resolves true when accepted.
// Without it, it opens a ready-written email to EMAIL (or, with no email either, a WhatsApp message) and resolves true:
// the visitor sends it themselves.
export type Interest = {
  subject: string; // the email subject, e.g. "Intérêt pour une formation"
  text: string; // the readable message, used for the email / WhatsApp fallback
  fields: Record<string, string>; // what the form service records
};

export async function sendInterest({ subject, text, fields }: Interest): Promise<boolean> {
  if (!FORM_ENDPOINT) {
    const href = EMAIL
      ? `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`
      : whatsapp(text);
    window.open(href, EMAIL ? '_self' : '_blank', 'noopener');
    return true;
  }
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...fields, _subject: subject }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
