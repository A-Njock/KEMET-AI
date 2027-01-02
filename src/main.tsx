import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import './i18n.ts'

// A device short of memory can take a drawing away: its canvas then turns into a grey veil over the page. We hide it until it is back
for (const [name, seen] of [['webglcontextlost', 'hidden'], ['webglcontextrestored', '']] as const)
  window.addEventListener(name, (e) => { if (e.target instanceof HTMLCanvasElement) e.target.style.visibility = seen; }, true);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

