// Local storage utilities for invites and events
// Trip data is now stored in the database via API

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
