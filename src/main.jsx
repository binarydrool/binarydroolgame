import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { failStart } from './engine/startGuard.js'
import { live } from './engine/live.js'
import './styles.css'

// (Run 34) an error React cannot recover from takes its whole tree away: the start guard's note (index.html) shows
// with a Reload button, never a silent black page or an endless ring
createRoot(document.getElementById('root'), {
  onUncaughtError: (err) => {
    console.error(err)
    failStart(live.started ? 'crash' : 'error', err)
  },
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
