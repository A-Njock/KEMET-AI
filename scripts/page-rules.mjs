// The Content-Security-Policy of vercel.json tells the browser what our pages may load. It names each script written
// inside index.html by its fingerprint: when one of them changes, the browser refuses it without a word, so the build
// (seo-pages.mjs) and the tests compare them. Author: A.Njock
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** The rules of vercel.json by name: { 'script-src': ["'self'", ...], ... } */
export function pageRules() {
  const headers = JSON.parse(readFileSync('vercel.json', 'utf8')).headers.flatMap((h) => h.headers);
  const policy = headers.find((h) => h.key === 'Content-Security-Policy').value;
  return Object.fromEntries(policy.split(';').map((rule) => rule.trim().split(/\s+/)).map(([name, ...allowed]) => [name, allowed]));
}

/** The fingerprints of the scripts written in a page. The browser counts every line end as one character. */
export function fingerprints(html) {
  return [...html.replace(/\r\n?/g, '\n').matchAll(/<script\b([^>]*)>([^]*?)<\/script>/g)]
    .filter(([, tag]) => !/\bsrc=|type="application\/ld\+json"/.test(tag))
    .map(([, , code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);
}
