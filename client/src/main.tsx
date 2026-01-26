// Global error overlay - shows any crash on screen
function showCrashBanner(error: string) {
  const existing = document.getElementById("__crash-banner");
  if (existing) existing.remove();

  const banner = document.createElement("div");
  banner.id = "__crash-banner";
  banner.style.cssText = `
    position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 999999;
    background: #8B0000; color: #fff; padding: 24px; overflow: auto;
    font-family: monospace; font-size: 14px; white-space: pre-wrap;
  `;
  banner.textContent = "CRASH DETECTED:\n\n" + error;
  document.body.appendChild(banner);
}

// Catch unhandled errors
window.addEventListener("error", (e) => {
  showCrashBanner(`[window.error] ${e.message}\n\nFile: ${e.filename}\nLine: ${e.lineno}:${e.colno}\n\nStack:\n${e.error?.stack || "N/A"}`);
});

window.addEventListener("unhandledrejection", (e) => {
  const reason = e.reason instanceof Error ? e.reason.stack || e.reason.message : String(e.reason);
  showCrashBanner(`[unhandledrejection]\n\n${reason}`);
});

// Mount app with try/catch
(async () => {
  try {
    const { StrictMode } = await import("react");
    const { createRoot } = await import("react-dom/client");
    const { BrowserRouter } = await import("react-router-dom");
    const { QueryClient, QueryClientProvider } = await import("@tanstack/react-query");
    const { VibeProvider } = await import("./lib/vibe-provider");
    const { default: App } = await import("./App");
    await import("./index.css");

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 1000 * 60 * 5,
          retry: 1,
        },
      },
    });

    const rootEl = document.getElementById("root");
    if (!rootEl) {
      showCrashBanner("Root element #root not found in DOM");
      return;
    }

    createRoot(rootEl).render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <VibeProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </VibeProvider>
        </QueryClientProvider>
      </StrictMode>
    );
  } catch (err) {
    const msg = err instanceof Error ? (err.stack || err.message) : String(err);
    showCrashBanner(`[mount error]\n\n${msg}`);
  }
})();
