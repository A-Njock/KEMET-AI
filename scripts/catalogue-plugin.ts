// Puts the woven number of the AI labs page (admin/donnees/catalogue.ini) into the site when it is built, under the name
// "virtual:catalogue". Visitors receive it, and the code that draws it, only when it is published; our own computer
// (npm run dev) also previews it before that.
// Author: A.Njock
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { CATALOGUE_FILE, catalogueHtml, catalogueStop, readCatalogue, type Catalogue } from '../src/lib/catalogue.ts';

export const FOLDER = 'admin/donnees';
const NAME = 'virtual:catalogue', ID = `\0${NAME}`;

export function openCatalogue(root: string): Catalogue | null {
  const file = join(root, CATALOGUE_FILE);
  return existsSync(file) ? readCatalogue(readFileSync(file, 'utf8')) : null;
}

/** The module the page imports: its text in both languages, and what draws it. */
export function catalogueModule(catalogue: Catalogue | null, preview: boolean): string {
  const text = { fr: catalogueHtml(catalogue, 'fr', preview), en: catalogueHtml(catalogue, 'en', preview) };
  return `${text.fr ? "export { drawCatalogue as draw } from '/src/newlook/woven.ts';" : 'export const draw = null;'}\nexport default ${JSON.stringify(text)};`;
}

export function cataloguePlugin(): Plugin {
  let preview = false;
  const open = () => {
    const catalogue = openCatalogue(FOLDER), stop = catalogueStop(catalogue);
    if (stop && !preview) throw new Error(stop);
    return catalogue;
  };
  return {
    name: 'catalogue',
    configResolved: (config) => { preview = config.command === 'serve' && !config.isProduction; },
    buildStart: () => { open(); },
    resolveId: (id) => (id === NAME ? ID : undefined),
    load: (id) => (id === ID ? catalogueModule(open(), preview) : undefined),
    // a change in the file shows at once on our own computer
    configureServer: (server) => {
      server.watcher.on('all', (_, file) => {
        if (!file.replace(/\\/g, '/').includes(`/${FOLDER}/`)) return;
        const page = server.moduleGraph.getModuleById(ID);
        if (page) server.moduleGraph.invalidateModule(page);
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
