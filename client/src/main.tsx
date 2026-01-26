// MINIMAL TEST - simplest possible mount
import { createRoot } from "react-dom/client";
import App from "./App";

// Show if this file even runs
const marker = document.createElement("div");
marker.id = "__main-ran";
marker.style.cssText = "position:fixed;top:30px;left:0;right:0;background:cyan;color:#000;padding:4px;font:12px system-ui;z-index:999998";
marker.textContent = "main.tsx EXECUTED";
document.body.appendChild(marker);

const rootEl = document.getElementById("root");
if (!rootEl) {
  document.body.innerHTML = "<h1 style='color:red'>NO ROOT ELEMENT</h1>";
} else {
  try {
    createRoot(rootEl).render(<App />);
  } catch (e) {
    document.body.innerHTML = `<pre style="color:red;padding:20px">${e}</pre>`;
  }
}
