export type SiteSettings = Record<'contact' | 'lieu' | 'prix' | 'anndal' | 'site', Record<string, string>>;
export type SiteLang = 'fr' | 'en';
export function readSettings(text: string): SiteSettings;
export function price(amount: string, currency: string, lang: SiteLang): string;
export function siteValues(settings: SiteSettings, lang: SiteLang): Record<string, string>;
export function escapeHtml(text: string): string;
export function fill(text: string, values: Record<string, string>, escape?: (value: string) => string): string;
