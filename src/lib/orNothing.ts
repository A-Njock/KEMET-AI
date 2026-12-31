/** Fetch a part of the page; when its file is gone (a new version replaced it) or the network drops, give an empty part */
export const orNothing = <T>(load: () => Promise<{ default: T }>): Promise<{ default: T | (() => null) }> =>
  load().catch(() => ({ default: () => null }));
