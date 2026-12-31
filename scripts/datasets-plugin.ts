// Puts the datasets of admin/donnees into the site when it is built, under the name "virtual:donnees". Only the published ones
// go online, texts and recordings alike; on our own computer (npm run dev) the page also previews the others.
// Author: A.Njock
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { datasetsHtml, readDataset, SAMPLE_FILE, SHEET_FILE, stopMessage, type Dataset } from '../src/lib/datasets.ts';

export const FOLDER = 'admin/donnees';
const NAME = 'virtual:donnees', ID = `\0${NAME}`;

export function openDatasets(root: string): Dataset[] {
  if (!existsSync(root)) return [];
  const folders = readdirSync(root, { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name);
  return folders.sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })).map((folder) => {
    const others = readdirSync(join(root, folder));
    const text = (name: string) => (others.includes(name) ? readFileSync(join(root, folder, name), 'utf8') : undefined);
    return readDataset({ folder, sheet: text(SHEET_FILE), sample: text(SAMPLE_FILE), audio: others.filter((f) => /\.(mp3|m4a|wav)$/i.test(f)), others });
  });
}

/** The module the page imports: its text in both languages. Vite gives the address of each recording the text plays, and only of those. */
export function datasetsModule(datasets: Dataset[], preview: boolean): string {
  const text = JSON.stringify({ fr: datasetsHtml(datasets, 'fr', preview), en: datasetsHtml(datasets, 'en', preview) });
  const files = [...new Set(text.match(/<[^<>/"\\ ]+\/[^<>/"\\ ]+>/g))];
  const imports = files.map((f, i) => `import a${i} from ${JSON.stringify(`/${FOLDER}/${f.slice(1, -1).split('/').map(decodeURIComponent).join('/')}?url`)};\n`).join('');
  return `${imports}export default ${files.reduce((t, f, i) => t.replaceAll(f, `" + a${i} + "`), text)};`;
}

export function datasetsPlugin(): Plugin {
  let preview = false;
  const open = () => {
    const datasets = openDatasets(FOLDER), stop = stopMessage(datasets);
    if (stop && !preview) throw new Error(stop);
    return datasets;
  };
  return {
    name: 'datasets',
    configResolved: (config) => { preview = config.command === 'serve' && !config.isProduction; },
    buildStart: () => { open(); },
    resolveId: (id) => (id === NAME ? ID : undefined),
    load: (id) => (id === ID ? datasetsModule(open(), preview) : undefined),
    // a change in the folder shows at once on our own computer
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
