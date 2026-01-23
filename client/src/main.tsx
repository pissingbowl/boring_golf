import { createRoot } from 'react-dom/client'
import App from './App'

// BOOT MARKER
console.log("BOOT: main.tsx reached");
(window as any).__BOOT = { at: new Date().toISOString() };

const el = document.getElementById("root");
console.log("ROOT EL", el);

if (!el) {
  document.body.innerHTML = "<pre style='padding:40px;font-size:24px;color:red'>NO ROOT ELEMENT FOUND</pre>";
} else {
  createRoot(el).render(<App />);
}
