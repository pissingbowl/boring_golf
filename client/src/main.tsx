// Boot banner - runs before anything else
(() => {
  const el = document.createElement("div");
  el.id = "__boot";
  el.style.cssText =
    "position:fixed;top:0;left:0;right:0;z-index:999999;" +
    "background:yellow;color:black;font:14px/1.4 system-ui;padding:8px;" +
    "border-bottom:2px solid #000;white-space:pre-wrap";
  el.textContent = "JS EXECUTED";
  document.body.prepend(el);

  const show = (label: string, err: any) => {
    const msg =
      (err && (err.stack || err.message)) ? (err.stack || err.message) : String(err);
    el.textContent = `${label}\n${msg}`;
    el.style.background = "#ff5252";
    el.style.color = "#fff";
  };

  window.addEventListener("error", (e: any) => show("WINDOW ERROR", e?.error || e?.message || e));
  window.addEventListener("unhandledrejection", (e: any) => show("UNHANDLED REJECTION", e?.reason || e));

  (window as any).__bootShow = show;
})();

// Use async IIFE to avoid top-level await
(async () => {
  try {
    const React = await import("react");
    const { createRoot } = await import("react-dom/client");

    const el = document.getElementById("root");

    if (!el) {
      document.body.innerHTML =
        "<h1 style='color:red'>ROOT NOT FOUND</h1>";
    } else {
      el.innerHTML = "<h1 style='color:green'>REACT MOUNT START</h1>";

      createRoot(el).render(
        <div style={{ padding: 40, fontSize: 24 }}>
          REACT RENDERED SUCCESSFULLY
        </div>
      );
    }
  } catch (e) {
    (window as any).__bootShow?.("BOOT CRASH", e);
    throw e;
  }
})();
