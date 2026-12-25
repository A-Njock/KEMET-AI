// GANP's contact details. They are written in admin/site.ini, the one file to change; every button and icon reads them here.
import { SITE } from './site';

export const WHATSAPP_NUMBER = SITE.fr.whatsapp;
export const EMAIL = SITE.fr.email;
// The form service URL that sends sign-ups to our inbox (e.g. 'https://formspree.io/f/xxxxxxx').
// While empty, a sign-up opens a ready-written email instead.
export const FORM_ENDPOINT = '';

export const WHATSAPP = `https://wa.me/${WHATSAPP_NUMBER}`;
// A WhatsApp link with a message already typed
export const whatsapp = (text: string) => `${WHATSAPP}?text=${encodeURIComponent(text)}`;
