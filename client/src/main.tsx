// Static imports at top - no dynamic import / await
import { createRoot } from "react-dom/client";

// Boot banner - runs synchronously
const bootEl = document.createElement("div");
bootEl.id = "__boot";
bootEl.style.cssText =
  "position:fixed;top:0;left:0;right:0;z-index:999999;" +
  "background:yellow;color:black;font:14px/1.4 system-ui;padding:8px;" +
  "border-bottom:2px solid #000;white-space:pre-wrap";
bootEl.textContent = "JS EXECUTED";
document.body.prepend(bootEl);

const showError = (label: string, err: any) => {
  const msg = (err && (err.stack || err.message)) ? (err.stack || err.message) : String(err);
  bootEl.textContent = `${label}\n${msg}`;
  bootEl.style.background = "#ff5252";
  bootEl.style.color = "#fff";
};

window.addEventListener("error", (e: any) => showError("WINDOW ERROR", e?.error || e?.message || e));
window.addEventListener("unhandledrejection", (e: any) => showError("UNHANDLED REJECTION", e?.reason || e));

try {
  const el = document.getElementById("root");

  if (!el) {
    document.body.innerHTML = "<h1 style='color:red'>ROOT NOT FOUND</h1>";
  } else {
    el.innerHTML = "<h1 style='color:green'>REACT MOUNT START</h1>";

    createRoot(el).render(
      <div style={{ padding: 40, fontSize: 24 }}>
        REACT RENDERED SUCCESSFULLY
      </div>
    );
  }
} catch (e) {
  showError("BOOT CRASH", e);
  throw e;
}
