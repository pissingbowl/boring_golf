import { useState } from "react";
import { useNavigate } from "react-router-dom";

type FormState = {
  name: string;
  destination: string;
  startDate: string;
  nights: string;
};

export default function CreateTripPage() {
  const [formState, setFormState] = useState<FormState>({
    name: "",
    destination: "",
    startDate: "",
    nights: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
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

    console.log("POST /api/trips payload", payload);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/trips`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Request failed with ${response.status}`);
      }

      navigate("/my-trips");
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Failed to create trip";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ padding: 40 }}>
      <h1>Create Trip</h1>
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
            <input
              type="number"
              name="nights"
              value={formState.nights}
              onChange={handleChange}
              min={0}
            />
          </label>
        </div>
        {error ? <p>Error: {error}</p> : null}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Create Trip"}
        </button>
      </form>
    </div>
  );
}
