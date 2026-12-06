import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Self-hosted fonts: no request to Google, works offline.
import '@fontsource-variable/inter'
import '@fontsource-variable/newsreader/opsz.css'
import '@fontsource-variable/newsreader/opsz-italic.css'

import './styles/tokens.css'
import './styles/base.css'
import './styles/motion.css'
import './styles/print.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
