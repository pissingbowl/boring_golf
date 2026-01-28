// Production error logging - MUST be at very top before any imports that might fail
window.addEventListener("error", (e) => {
  console.error("WINDOW_ERROR", e.error || e.message, e);
  // Also show on page for production debugging
  const errDiv = document.createElement("pre");
  errDiv.style.cssText = "position:fixed;top:0;left:0;right:0;background:red;color:white;padding:16px;z-index:99999;font-size:12px;";
  errDiv.textContent = "JS ERROR: " + (e.error?.stack || e.error?.message || e.message || String(e));
  document.body.appendChild(errDiv);
});
window.addEventListener("unhandledrejection", (e) => {
  console.error("UNHANDLED_REJECTION", e.reason, e);
  const errDiv = document.createElement("pre");
  errDiv.style.cssText = "position:fixed;top:0;left:0;right:0;background:orange;color:black;padding:16px;z-index:99999;font-size:12px;";
  errDiv.textContent = "PROMISE REJECTION: " + (e.reason?.stack || e.reason?.message || String(e.reason));
  document.body.appendChild(errDiv);
});

// Mark that JS is executing
console.log("[BOOT] main.tsx executing at", new Date().toISOString());

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

console.log("[BOOT] React imports successful");

// Simple test component - no external dependencies
function TestApp() {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px",
      gap: "16px",
      backgroundColor: "#f0f0f0",
      fontFamily: "system-ui, sans-serif"
    }}>
      <h1 style={{ color: "#1a2f23", margin: 0 }}>Boring Golf</h1>
      <p style={{ color: "#666" }}>React is working! Build: {new Date().toISOString()}</p>
      <a href="/home" style={{ color: "#2563eb" }}>Go to /home</a>
    </div>
  );
}

console.log("[BOOT] TestApp component defined");

const root = document.getElementById("root");
console.log("[BOOT] root element:", root);

if (!root) {
  document.body.innerHTML = "<pre style='padding:16px;font-family:monospace;background:#fee;'>BOOT ERROR: Root element not found</pre>";
} else {
  try {
    console.log("[BOOT] Creating React root...");
    const reactRoot = createRoot(root);
    console.log("[BOOT] Rendering TestApp...");
    reactRoot.render(
      <StrictMode>
        <TestApp />
      </StrictMode>
    );
    console.log("[BOOT] Render called successfully");
  } catch (err) {
    document.body.innerHTML = "<pre style='padding:16px;font-family:monospace;background:#fee;'>BOOT ERROR: " + String(err) + "</pre>";
    console.error("BOOT_CRASH", err);
  }
}
