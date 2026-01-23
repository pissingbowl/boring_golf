import { createRoot } from 'react-dom/client'

// MINIMAL TEST - no providers, no app, just raw React
createRoot(document.getElementById('root')!).render(
  <div style={{ background: 'red', color: 'white', padding: '50px', fontSize: '32px' }}>
    MINIMAL TEST - If you see this, React works
  </div>
)
