import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";

type FormState = {
  name: string;
  destination: string;
  startDate: string;
  nights: string;
};

type Trip = {
  id: string;
  name: string;
  destination: string;
  start_date: string | null;
  nights: number | null;
};

export default function EditTripPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [formState, setFormState] = useState<FormState>({
    name: "",
    destination: "",
    startDate: "",
    nights: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadTrip = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/api/trips/${id}`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with ${response.status}`);
        }
        const data = (await response.json()) as Trip;
        if (isMounted) {
          const startDateFormatted = data.start_date
            ? new Date(data.start_date).toISOString().split("T")[0]
            : "";
          setFormState({
            name: data.name,
            destination: data.destination,
            startDate: startDateFormatted,
            nights: data.nights?.toString() ?? "",
          });
          setError(null);
        }
      } catch (fetchError: unknown) {
        if (isMounted) {
          const message =
            fetchError instanceof Error
              ? fetchError.message
              : "Failed to load trip";
          setError(message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadTrip();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setFormState((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const payload = {
      name: formState.name,
      destination: formState.destination,
      start_date: formState.startDate,
      nights: formState.nights ? Number(formState.nights) : null,
    };

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/trips/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Request failed with ${response.status}`);
      }

      navigate(`/trips/${id}`);
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Failed to update trip";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ padding: 40 }}>
      <p>
        <Link to={`/trips/${id}`}>← Back to trip</Link>
      </p>
      <h1>Edit Trip</h1>
      {loading ? <p>Loading...</p> : null}
      {!loading ? (
        <form onSubmit={handleSubmit}>
          <div>
            <label>
              Name
              <input
                name="name"
                value={formState.name}
                onChange={handleChange}
                required
              />
            </label>
          </div>
          <div>
            <label>
              Destination
              <input
                name="destination"
                value={formState.destination}
                onChange={handleChange}
                required
              />
            </label>
          </div>
          <div>
            <label>
              Start Date
              <input
                type="date"
                name="startDate"
                value={formState.startDate}
                onChange={handleChange}
                required
              />
            </label>
          </div>
          <div>
            <label>
              Nights
              <select
                name="nights"
                value={formState.nights}
                onChange={handleChange}
                required
              >
                <option value="">Select nights</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="6">6</option>
                <option value="7">7</option>
                <option value="10">10</option>
                <option value="14">14</option>
              </select>
            </label>
          </div>
          {error ? <p>Error: {error}</p> : null}
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Update Trip"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
