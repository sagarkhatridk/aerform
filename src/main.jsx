import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import './styles/index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* useTransitions={false}: location updates commit at once instead of inside React.startTransition.
        With transitions, input arriving in the frames after a navigation (a click, a key) was rendered
        against the previous page: on the product page a Studio change made just after switching
        edition went to the old edition and was then reset (docs/phase6-0/correction-report.md). */}
    <BrowserRouter basename={import.meta.env.BASE_URL} useTransitions={false}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
