/// <reference types="vite/client" />

// The datasets of admin/donnees, already written as HTML (scripts/datasets-plugin.ts)
declare module 'virtual:donnees' {
  const html: Record<'fr' | 'en', string>
  export default html
}

interface ImportMetaEnv {
  readonly VITE_RAG_BACKEND_URL?: string
  readonly VITE_GITHUB_TOKEN?: string
  readonly DEV: boolean
  readonly PROD: boolean
  readonly MODE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

