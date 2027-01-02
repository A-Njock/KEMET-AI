// Anndal in light or dark. Light is what everyone gets first; the choice is made with the button of the chat header and
// stays on the device. The dark colours apply while <html> carries data-anndal="dark", so only on the Anndal page:
// index.html sets it before the first image, and the chat page keeps it up to date. Author: A.Njock

import { useLayoutEffect, useSyncExternalStore } from 'react';

const KEY = 'anndal.theme';
const followers = new Set<() => void>();

function kept(): boolean {
  try { return localStorage.getItem(KEY) === 'dark'; } catch { return false; }
}
let dark = kept();

function change(to: boolean) {
  dark = to;
  followers.forEach((tell) => tell());
}

export function chooseDark(to: boolean) {
  try { localStorage.setItem(KEY, to ? 'dark' : 'light'); } catch { /* the choice lasts as long as the page */ }
  change(to);
}

function follow(tell: () => void) {
  const elsewhere = (e: StorageEvent) => { if (e.key === KEY || e.key === null) change(kept()); };   // another tab
  followers.add(tell);
  window.addEventListener('storage', elsewhere);
  return () => {
    followers.delete(tell);
    window.removeEventListener('storage', elsewhere);
  };
}

export const useDark = () => useSyncExternalStore(follow, () => dark);

/** For the chat page: the dark colours are there while it is open and leave with it. */
export function useDarkPage() {
  const on = useDark();
  useLayoutEffect(() => {
    const page = document.documentElement;
    if (on) page.dataset.anndal = 'dark';
    else delete page.dataset.anndal;
    return () => { delete page.dataset.anndal; };
  }, [on]);
}
