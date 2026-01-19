import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import TripCard from "../components/TripCard";

type Trip = {
  id: string;
  name: string;
  destination: string;
  start_date: string | null;
  nights: number | null;
};

export default function MyTripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadTrips = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/trips`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as Trip[];
        if (isMounted) {
          setTrips(data);
          setError(null);
        }
      } catch (fetchError: unknown) {
        if (isMounted) {
          const message =
            fetchError instanceof Error
              ? fetchError.message
              : "Failed to load trips";
          setError(message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadTrips();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div style={{ padding: 40 }}>
      <h1>My Trips</h1>
      <p>
        <Link to="/create-trip">+ Create trip</Link>
      </p>
      {loading ? (
        <div>
          {["skeleton-1", "skeleton-2", "skeleton-3"].map((key) => (
            <div
              key={key}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                padding: 12,
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  height: 18,
                  width: "40%",
                  background: "#e5e7eb",
                  borderRadius: 6,
                  marginBottom: 10,
                }}
              />
              <div
                style={{
                  height: 14,
                  width: "60%",
                  background: "#e5e7eb",
                  borderRadius: 6,
                  marginBottom: 8,
                }}
              />
              <div
                style={{
                  height: 14,
                  width: "45%",
                  background: "#e5e7eb",
                  borderRadius: 6,
                  marginBottom: 8,
                }}
              />
              <div
                style={{
                  height: 14,
                  width: "30%",
                  background: "#e5e7eb",
                  borderRadius: 6,
                }}
              />
            </div>
          ))}
        </div>
      ) : null}
      {error ? <p>Error: {error}</p> : null}
      {!loading && !error && trips.length === 0 ? (
        <p>No trips found.</p>
      ) : null}
      {!loading && !error && trips.length > 0 ? (
        <ul>
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
