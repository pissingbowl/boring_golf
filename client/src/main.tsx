import { createRoot } from "react-dom/client";

// Absolute bare minimum - no providers, no routing, no CSS
const root = document.getElementById("root");

if (root) {
  createRoot(root).render(
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "#f5f3ef",
      fontFamily: "system-ui"
    }}>
      <div style={{ textAlign: "center" }}>
        <h1 style={{ fontSize: "48px", color: "#1a2f23", margin: 0 }}>Boring Golf</h1>
        <p style={{ color: "#666", marginTop: "16px" }}>App is running</p>
        <div style={{ marginTop: "24px", display: "flex", gap: "12px", justifyContent: "center" }}>
          <a href="/create-trip" style={{ padding: "12px 24px", background: "#1a2f23", color: "white", textDecoration: "none", borderRadius: "8px" }}>Create Trip</a>
          <a href="/my-trips" style={{ padding: "12px 24px", background: "#3d5a47", color: "white", textDecoration: "none", borderRadius: "8px" }}>My Trips</a>
        </div>
      </div>
    </div>
  );
} else {
  document.body.innerHTML = "<h1>No root element</h1>";
}
