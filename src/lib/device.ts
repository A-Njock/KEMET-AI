// Small choices kept on the reader's device. A browser may refuse storage (strict settings, a private window): reading it
// then throws, and the whole page stayed blank. The choice then lasts as long as the page. Author: A.Njock

export function remembered(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function remember(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* refused or full */ }
}
