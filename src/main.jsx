import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection
  const lowCoreCount =
    typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4
  const lowMemory =
    typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2
  if (conn?.saveData || lowCoreCount || lowMemory) {
    document.documentElement.classList.add('is-low-end')
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
