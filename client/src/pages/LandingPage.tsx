import { useNavigate } from "react-router-dom";

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      backgroundColor: "#f5f3ef",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif"
    }}>
      {/* Nav */}
      <nav style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "16px 24px",
        borderBottom: "1px solid rgba(26, 47, 35, 0.1)"
      }}>
        <div style={{ fontSize: "20px", fontWeight: 600, color: "#1a2f23" }}>
          <span style={{ fontWeight: 700 }}>boring</span> golf<span style={{ color: "#c9a227" }}>.</span>
        </div>
        <div style={{ display: "flex", gap: "12px" }}>
          <button
            onClick={() => navigate("/my-trips")}
            style={{
              padding: "8px 16px",
              border: "1px solid #1a2f23",
              borderRadius: "6px",
              backgroundColor: "transparent",
              color: "#1a2f23",
              fontSize: "14px",
              fontWeight: 500,
              cursor: "pointer"
            }}
          >
            My Trips
          </button>
          <button
            onClick={() => navigate("/create-trip")}
            style={{
              padding: "8px 16px",
              border: "none",
              borderRadius: "6px",
              backgroundColor: "#1a2f23",
              color: "white",
              fontSize: "14px",
              fontWeight: 500,
              cursor: "pointer"
            }}
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <main style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 24px",
        textAlign: "center"
      }}>
        <h1 style={{
          fontSize: "clamp(32px, 5vw, 56px)",
          fontWeight: 600,
          color: "#1a2f23",
          marginBottom: "16px",
          lineHeight: 1.2
        }}>
          Golf trips so smooth they're <em style={{ fontStyle: "italic" }}>boring</em>
        </h1>

        <p style={{
          fontSize: "18px",
          color: "#666",
          marginBottom: "32px",
          maxWidth: "500px"
        }}>
          The logistics operating system for golf trips. Built for the guy who always ends up planning.
        </p>

        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", justifyContent: "center" }}>
          <button
            onClick={() => navigate("/create-trip")}
            style={{
              padding: "14px 28px",
              border: "none",
              borderRadius: "8px",
              backgroundColor: "#1a2f23",
              color: "white",
              fontSize: "16px",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Plan your first trip
          </button>
          <button
            onClick={() => navigate("/join")}
            style={{
              padding: "14px 28px",
              border: "2px solid #1a2f23",
              borderRadius: "8px",
              backgroundColor: "transparent",
              color: "#1a2f23",
              fontSize: "16px",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Join a trip
          </button>
        </div>

        {/* Features */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
          gap: "24px",
          marginTop: "64px",
          maxWidth: "900px",
          width: "100%"
        }}>
          {[
            { title: "Tee Times", desc: "Coordinate bookings across multiple courses" },
            { title: "Crew Management", desc: "Track RSVPs, flights, and arrivals" },
            { title: "Split Costs", desc: "Fair expense tracking with auto-settlement" },
            { title: "Live Updates", desc: "Real-time leaderboard and trip feed" }
          ].map((feature, i) => (
            <div key={i} style={{
              padding: "24px",
              backgroundColor: "white",
              borderRadius: "12px",
              border: "1px solid rgba(26, 47, 35, 0.1)",
              textAlign: "left"
            }}>
              <h3 style={{ fontSize: "18px", fontWeight: 600, color: "#1a2f23", marginBottom: "8px" }}>
                {feature.title}
              </h3>
              <p style={{ fontSize: "14px", color: "#666", margin: 0 }}>
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer style={{
        padding: "24px",
        textAlign: "center",
        borderTop: "1px solid rgba(26, 47, 35, 0.1)",
        fontSize: "14px",
        color: "#666"
      }}>
        2025 Boring Golf. Made with care in Chicago.
      </footer>
    </div>
  );
}
