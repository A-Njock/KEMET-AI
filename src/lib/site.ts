// The owner's settings (admin/site.ini) as the pages use them, in both languages. Author: A.Njock
import raw from '../../admin/site.ini?raw';
import { readSettings, siteValues } from './siteSettings.mjs';

const settings = readSettings(raw);
export const SITE = { fr: siteValues(settings, 'fr'), en: siteValues(settings, 'en') };
