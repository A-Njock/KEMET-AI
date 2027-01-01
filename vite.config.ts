import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { escapeHtml, fill, readSettings, siteValues } from './src/lib/siteSettings.mjs'
import { cataloguePlugin } from './scripts/catalogue-plugin'

// The owner's settings: read before anything is built, so a mistake stops the build and leaves the site online as it was
const settings = () => siteValues(readSettings(readFileSync('admin/site.ini', 'utf8')), 'fr')

export default defineConfig({
  plugins: [react(), cataloguePlugin(), {
    name: 'site-settings',
    buildStart: () => { settings() },
    transformIndexHtml: { order: 'pre', handler: (html) => fill(html, settings(), escapeHtml) },
  }],
})
