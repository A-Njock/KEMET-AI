/// <reference types="vite/client" />

// The woven number of the AI labs page, already written as HTML (scripts/catalogue-plugin.ts)
declare module 'virtual:catalogue' {
  const html: Record<'fr' | 'en', string>
  export default html
  /** Draws the woven number in its section. null while it is not published */
  export const draw: null | ((section: HTMLElement) => () => void)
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

