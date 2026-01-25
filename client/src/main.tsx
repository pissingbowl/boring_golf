// BOOT MARKER - BEFORE ANY IMPORTS (must be at top, no imports above)
document.body.style.background = "#111";
document.body.insertAdjacentHTML(
  "afterbegin",
  "<div id='__boot' style='position:fixed;top:0;left:0;right:0;z-index:999999;background:#ff0;color:#000;padding:12px;font:16px/1.2 system-ui'>BOOT JS EXECUTED</div>"
);

// Wrap everything in try/catch to catch import errors
(async () => {
  try {
    const { createRoot } = await import('react-dom/client');
    const { default: App } = await import('./App');

    const el = document.getElementById("root");
    if (!el) {
      document.body.insertAdjacentHTML(
        "afterbegin",
        "<pre style='position:fixed;top:40px;left:0;right:0;z-index:999998;background:#900;color:#fff;padding:16px'>NO ROOT ELEMENT</pre>"
      );
      return;
    }

    createRoot(el).render(<App />);
  } catch (e) {
    const msg = (e && (e as any).stack) ? (e as any).stack : String(e);
    document.body.insertAdjacentHTML(
      "afterbegin",
      `<pre style="white-space:pre-wrap;position:fixed;top:0;left:0;right:0;bottom:0;z-index:999999;background:#300;color:#fff;padding:16px;overflow:auto">BOOT CRASH:\n${msg}</pre>`
    );
    throw e;
  }
})();
