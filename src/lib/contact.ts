// GANP's contact details: the ONE place to change them. Every button and icon on the site reads from here.
//
// TO FILL IN:
// - WHATSAPP_NUMBER: the Cameroon WhatsApp number, digits only with the country code (e.g. '2376XXXXXXXX').
//   The current number stays live until it is replaced.
// - EMAIL: the contact email (e.g. 'contact@ganp.cm'). While empty, no email link is shown anywhere.
// - FORM_ENDPOINT: the form service URL that sends sign-ups to your inbox (e.g. 'https://formspree.io/f/xxxxxxx').
//   While empty, the Formations interest form falls back to WhatsApp with the details pre-typed.
export const WHATSAPP_NUMBER = '8618017112310';
export const EMAIL = 'ganp@proton.me';
export const FORM_ENDPOINT = '';

export const WHATSAPP = `https://wa.me/${WHATSAPP_NUMBER}`;
// A WhatsApp link with a message already typed
export const whatsapp = (text: string) => `${WHATSAPP}?text=${encodeURIComponent(text)}`;
