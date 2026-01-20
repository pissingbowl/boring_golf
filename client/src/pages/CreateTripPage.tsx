import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

type FormState = {
  name: string;
  destination: string;
  startDate: string;
  nights: string;
};

type Template = "custom" | "pinehurst" | "bandon" | "scottsdale" | "staycation";

type TemplateData = {
  destination: string;
  nights: string;
  rounds?: Array<{ course: string; date_offset: number }>;
  itinerary?: Array<{ title: string; description: string; day: number }>;
};

const TEMPLATES: Record<Template, TemplateData | null> = {
  custom: null,
  pinehurst: {
    destination: "Pinehurst, NC",
    nights: "3",
    rounds: [
      { course: "Pinehurst No. 2", date_offset: 0 },
      { course: "Pinehurst No. 4", date_offset: 1 },
      { course: "Pinehurst No. 8", date_offset: 2 },
    ],
    itinerary: [
      { title: "Arrival & Check-in", description: "Check into Pinehurst Resort", day: 0 },
      { title: "Welcome Dinner", description: "Dinner at The Deuce", day: 0 },
      { title: "Breakfast Buffet", description: "Morning meal before round", day: 1 },
      { title: "Departure", description: "Checkout and head home", day: 3 },
    ],
  },
  bandon: {
    destination: "Bandon, OR",
    nights: "4",
    rounds: [
      { course: "Bandon Dunes", date_offset: 0 },
      { course: "Pacific Dunes", date_offset: 1 },
      { course: "Old Macdonald", date_offset: 2 },
      { course: "Bandon Trails", date_offset: 3 },
    ],
    itinerary: [
      { title: "Arrival", description: "Check into Bandon Dunes Resort", day: 0 },
      { title: "Sunset at Punchbowl", description: "Practice facility round", day: 0 },
      { title: "Breakfast at Gallery", description: "Start the day right", day: 1 },
      { title: "Farewell Dinner", description: "Final night celebration", day: 3 },
    ],
  },
  scottsdale: {
    destination: "Scottsdale, AZ",
    nights: "3",
    rounds: [
      { course: "TPC Scottsdale", date_offset: 0 },
      { course: "Troon North", date_offset: 1 },
    ],
    itinerary: [
      { title: "Airport Pickup", description: "Arrive at PHX", day: 0 },
      { title: "Pool Party", description: "Resort pool hangout", day: 1 },
      { title: "Old Town Nightlife", description: "Scottsdale bars & clubs", day: 2 },
    ],
  },
  staycation: {
    destination: "Local",
    nights: "2",
    rounds: [
      { course: "Municipal Course", date_offset: 0 },
      { course: "Country Club", date_offset: 1 },
    ],
    itinerary: [
      { title: "Friday Evening Arrival", description: "Meetup at course", day: 0 },
      { title: "Saturday Cookout", description: "BBQ after round", day: 1 },
    ],
  },
};

export default function CreateTripPage() {
  const [template, setTemplate] = useState<Template>("custom");
  const [formState, setFormState] = useState<FormState>({
    name: "",
    destination: "",
    startDate: "",
    nights: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const templateData = TEMPLATES[template];
    if (templateData) {
      setFormState((current) => ({
        ...current,
        destination: templateData.destination,
        nights: templateData.nights,
      }));
    }
  }, [template]);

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

      const tripData = await response.json();
      const storedName = localStorage.getItem("memberName");

      if (storedName && tripData.id) {
        try {
          const memberResponse = await fetch(
            `${import.meta.env.VITE_API_URL}/api/trips/${tripData.id}/members`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ name: storedName }),
            }
          );

          if (memberResponse.ok) {
            const memberData = await memberResponse.json();
            localStorage.setItem("tripMemberId", memberData.id);
            localStorage.setItem("tripId", tripData.id);
          }
        } catch (memberError) {
          // Continue even if adding member fails
        }
      }

      const templateData = TEMPLATES[template];
      if (templateData && tripData.id) {
        if (templateData.rounds) {
          for (const round of templateData.rounds) {
            try {
              const roundDate = new Date(formState.startDate);
              roundDate.setDate(roundDate.getDate() + round.date_offset);
              await fetch(
                `${import.meta.env.VITE_API_URL}/api/trips/${tripData.id}/rounds`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    course: round.course,
                    date: roundDate.toISOString().split("T")[0],
                  }),
                }
              );
            } catch (roundError) {
              // Continue even if seeding round fails
            }
          }
        }

        if (templateData.itinerary) {
          for (const item of templateData.itinerary) {
            try {
              await fetch(
                `${import.meta.env.VITE_API_URL}/api/trips/${tripData.id}/itinerary`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title: item.title,
                    description: item.description,
                    day: item.day,
                  }),
                }
              );
            } catch (itineraryError) {
              // Continue even if seeding itinerary fails
            }
          }
        }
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
      <p>
        <Link to="/my-trips">← Back to trips</Link>
      </p>
      <h1>Create Trip</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label>
            Template (optional)
            <select
              value={template}
              onChange={(e) => setTemplate(e.target.value as Template)}
            >
              <option value="custom">Custom</option>
              <option value="pinehurst">Pinehurst Weekend</option>
              <option value="bandon">Bandon Dunes Long Weekend</option>
              <option value="scottsdale">Scottsdale Bachelor</option>
              <option value="staycation">Local Staycation</option>
            </select>
          </label>
        </div>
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
          {isSubmitting ? "Saving..." : "Create Trip"}
        </button>
      </form>
    </div>
  );
}
