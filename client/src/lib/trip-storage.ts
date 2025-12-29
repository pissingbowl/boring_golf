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

// Helper to compute dates string from trip data
export function getTripDates(trip: LocalTrip): string {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIndex = parseInt(trip.month) - 1;
  const startDay = parseInt(trip.startDay);
  const nights = parseInt(trip.nights);
  const endDay = startDay + nights;
  return `${monthNames[monthIndex]} ${startDay}-${endDay}, 2025`;
}

// Extended trip interface with computed fields
export function getTripWithDates(trip: LocalTrip): LocalTrip & { dates: string } {
  return {
    ...trip,
    dates: getTripDates(trip),
  };
}

// Invite types and storage
export interface Invite {
  id: string;
  tripId: string;
  email: string;
  name?: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  handicap?: string;
  shirtSize?: string;
}

const INVITES_KEY = 'boringGolfInvites';

export function getInvites(tripId: string): Invite[] {
  try {
    const data = localStorage.getItem(INVITES_KEY);
    const allInvites: Invite[] = data ? JSON.parse(data) : [];
    return allInvites.filter(i => i.tripId === tripId);
  } catch {
    return [];
  }
}

export function getAllInvites(): Invite[] {
  try {
    const data = localStorage.getItem(INVITES_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addInvite(tripId: string, email: string): Invite {
  const allInvites = getAllInvites();
  const newInvite: Invite = {
    id: `invite_${Date.now()}`,
    tripId,
    email,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  allInvites.push(newInvite);
  localStorage.setItem(INVITES_KEY, JSON.stringify(allInvites));
  return newInvite;
}

export function acceptInvite(tripId: string, email: string, name: string, handicap?: string, shirtSize?: string): void {
  const allInvites = getAllInvites();
  
  // Find existing invite or create new one
  const existingIndex = allInvites.findIndex(i => i.tripId === tripId && i.email.toLowerCase() === email.toLowerCase());
  
  if (existingIndex >= 0) {
    allInvites[existingIndex] = {
      ...allInvites[existingIndex],
      name,
      status: 'accepted',
      handicap,
      shirtSize,
    };
  } else {
    // Create new invite as accepted
    allInvites.push({
      id: `invite_${Date.now()}`,
      tripId,
      email,
      name,
      status: 'accepted',
      createdAt: new Date().toISOString(),
      handicap,
      shirtSize,
    });
  }
  
  localStorage.setItem(INVITES_KEY, JSON.stringify(allInvites));
}

// Itinerary event types
export interface ItineraryEvent {
  id: string;
  tripId: string;
  type: 'round' | 'meal' | 'activity' | 'travel' | 'free';
  name: string;
  date: string;
  startTime: string;
  endTime?: string;
  location?: string;
  details?: {
    course?: string;
    players?: string[];
    venue?: string;
    carrier?: string;
    from?: string;
    to?: string;
    description?: string;
    reservations?: string;
  };
}

const EVENTS_KEY = 'boringGolfEvents';

export function getEvents(tripId: string): ItineraryEvent[] {
  try {
    const data = localStorage.getItem(EVENTS_KEY);
    const allEvents: ItineraryEvent[] = data ? JSON.parse(data) : [];
    return allEvents.filter(e => e.tripId === tripId);
  } catch {
    return [];
  }
}

export function addEvent(tripId: string, event: Omit<ItineraryEvent, 'id' | 'tripId'>): ItineraryEvent {
  try {
    const data = localStorage.getItem(EVENTS_KEY);
    const allEvents: ItineraryEvent[] = data ? JSON.parse(data) : [];
    const newEvent: ItineraryEvent = {
      ...event,
      id: `event_${Date.now()}`,
      tripId,
    };
    allEvents.push(newEvent);
    localStorage.setItem(EVENTS_KEY, JSON.stringify(allEvents));
    return newEvent;
  } catch {
    throw new Error('Failed to save event');
  }
}

export function deleteEvent(eventId: string): void {
  try {
    const data = localStorage.getItem(EVENTS_KEY);
    const allEvents: ItineraryEvent[] = data ? JSON.parse(data) : [];
    const filtered = allEvents.filter(e => e.id !== eventId);
    localStorage.setItem(EVENTS_KEY, JSON.stringify(filtered));
  } catch {
    throw new Error('Failed to delete event');
  }
}
