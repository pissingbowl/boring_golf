// Production error logging - MUST be at very top before any imports that might fail
window.addEventListener("error", (e) => {
  console.error("WINDOW_ERROR", e.error || e.message, e);
});
window.addEventListener("unhandledrejection", (e) => {
  console.error("UNHANDLED_REJECTION", e.reason, e);
});

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { VibeProvider } from "@/lib/vibe-provider";
import "./index.css";

// Pages
import HomePage from "@/pages/HomePage";
import LandingPage from "@/pages/LandingPage";
import CreateTripPage from "@/pages/CreateTripPage";
import EditTripPage from "@/pages/EditTripPage";
import MyTripsPage from "@/pages/MyTripsPage";
import TripDetailPage from "@/pages/TripDetailPage";
import JoinTripPage from "@/pages/JoinTripPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

const root = document.getElementById("root");

if (!root) {
  document.body.innerHTML = "<pre style='padding:16px;font-family:monospace'>BOOT ERROR: Root element not found</pre>";
} else {
  try {
    createRoot(root).render(
      <StrictMode>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <VibeProvider>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/home" element={<HomePage />} />
                <Route path="/create-trip" element={<CreateTripPage />} />
                <Route path="/trip-designer" element={<CreateTripPage />} />
                <Route path="/edit-trip/:id" element={<EditTripPage />} />
                <Route path="/my-trips" element={<MyTripsPage />} />
                <Route path="/trip/:id" element={<TripDetailPage />} />
                <Route path="/join" element={<JoinTripPage />} />
                <Route path="/join/:code" element={<JoinTripPage />} />
              </Routes>
            </VibeProvider>
          </BrowserRouter>
        </QueryClientProvider>
      </StrictMode>
    );
  } catch (err) {
    document.body.innerHTML = "<pre style='padding:16px;font-family:monospace'>BOOT ERROR: " + String(err) + "</pre>";
    console.error("BOOT_CRASH", err);
  }
}
