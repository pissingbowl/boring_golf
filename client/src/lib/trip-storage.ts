// Local storage utilities for trips (will be replaced with Supabase later)

export interface LocalTrip {
  id: string;
  name: string;
  location: string;
  month: string;
  startDay: string;
  nights: string;
  crewSize: string;
  lodging: string;
  rounds: string;
  notes: string;
  createdAt: string;
}

const STORAGE_KEY = 'boringGolfTrips';
const SELECTED_TRIP_KEY = 'boringGolfSelectedTrip';

export function getTrips(): LocalTrip[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveTrip(trip: Omit<LocalTrip, 'id' | 'createdAt'>): LocalTrip {
  const trips = getTrips();
  const newTrip: LocalTrip = {
    ...trip,
    id: `trip_${Date.now()}`,
    createdAt: new Date().toISOString().split('T')[0],
  };
  trips.push(newTrip);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
  return newTrip;
}

export function getTrip(id: string): LocalTrip | null {
  const trips = getTrips();
  return trips.find(t => t.id === id) || null;
}
  
export function deleteTrip(id: string): void {
  const trips = getTrips().filter(t => t.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
}

export function setSelectedTrip(id: string): void {
  localStorage.setItem(SELECTED_TRIP_KEY, id);
}

export function getSelectedTripId(): string | null {
  return localStorage.getItem(SELECTED_TRIP_KEY);
}

export function getSelectedTrip(): LocalTrip | null {
  const id = getSelectedTripId();
  if (!id) return null;
  return getTrip(id);
}
