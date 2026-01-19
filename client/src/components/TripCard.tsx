type Trip = {
  id: string;
  name: string;
  destination: string;
  start_date: string | null;
  nights: number | null;
};

type TripCardProps = {
  trip: Trip;
};

export default function TripCard({ trip }: TripCardProps) {
  const formattedStartDate = trip.start_date
    ? new Date(trip.start_date).toLocaleDateString()
    : "N/A";

  return (
    <li>
      <div>
        <strong>{trip.name}</strong>
      </div>
      <div>Destination: {trip.destination}</div>
      <div>Start date: {formattedStartDate}</div>
      <div>Nights: {trip.nights ?? 0}</div>
    </li>
  );
}
