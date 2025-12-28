// ============================================
// TRIP SERVICE
// Data access functions that can be swapped to Supabase
// ============================================

import type { 
  Trip, 
  TripWithDetails, 
  TripMember, 
  RiskSummary,
  GravityWellState,
  ItineraryBlock
} from '@shared/domain';
import { computeGravityState } from '@shared/gravity';
import { 
  activeTrip, 
  allTrips, 
  tripMembers, 
  getTripWithDetails as getMockTripWithDetails,
  computeRiskSummary 
} from '../mocks';
import { getItineraryByTripId } from '../mocks/itinerary';

/**
 * Get all trips for a user
 */
export async function getUserTrips(userId: string): Promise<Trip[]> {
  // TODO: Replace with Supabase query filtering by user membership
  // For now, return all trips where user is a member
  const userMemberships = tripMembers.filter(m => m.userId === userId);
  const tripIds = userMemberships.map(m => m.tripId);
  return allTrips.filter(t => tripIds.includes(t.id));
}

/**
 * Get a single trip by ID
 */
export async function getTrip(tripId: string): Promise<Trip | null> {
  // TODO: Replace with Supabase query
  return allTrips.find(t => t.id === tripId) || null;
}

/**
 * Get trip with all related details (members, itinerary, risk summary)
 */
export async function getTripWithDetails(tripId: string): Promise<TripWithDetails | null> {
  // TODO: Replace with Supabase query with joins
  return getMockTripWithDetails(tripId) || null;
}

/**
 * Get the active trip for a user (most relevant trip)
 */
export async function getActiveTrip(userId: string): Promise<Trip | null> {
  const trips = await getUserTrips(userId);
  
  // Find active trip or upcoming trip closest to now
  const now = new Date();
  
  // First check for active trips
  const active = trips.find(t => t.status === 'active');
  if (active) return active;
  
  // Then find closest upcoming confirmed trip
  const upcoming = trips
    .filter(t => t.status === 'confirmed' && t.startDate > now)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  
  return upcoming[0] || trips[0] || null;
}

/**
 * Get trip members
 */
export async function getTripMembers(tripId: string): Promise<TripMember[]> {
  // TODO: Replace with Supabase query
  return tripMembers.filter(m => m.tripId === tripId);
}

/**
 * Get a specific trip member
 */
export async function getTripMember(tripId: string, userId: string): Promise<TripMember | null> {
  const members = await getTripMembers(tripId);
  return members.find(m => m.userId === userId) || null;
}

/**
 * Get the member ID for a user in a trip
 */
export async function getMemberIdForUser(tripId: string, userId: string): Promise<string | null> {
  const member = await getTripMember(tripId, userId);
  return member?.id || null;
}

/**
 * Get trip risk summary
 */
export async function getTripRiskSummary(tripId: string): Promise<RiskSummary> {
  // TODO: Replace with Supabase aggregation query
  return computeRiskSummary(tripId);
}

/**
 * Get Gravity Well state for a user in a trip
 * This is the core guest experience - what's happening NOW/NEXT/LATER
 */
export async function getTripGravityState(
  tripId: string, 
  userId: string,
  currentTime?: Date
): Promise<GravityWellState | null> {
  const trip = await getTrip(tripId);
  if (!trip) return null;
  
  const memberId = await getMemberIdForUser(tripId, userId);
  const itinerary = getItineraryByTripId(tripId);
  
  // Convert Date strings back to Date objects if needed (for mock data)
  const normalizedItinerary: ItineraryBlock[] = itinerary.map(block => ({
    ...block,
    startTime: new Date(block.startTime),
    endTime: new Date(block.endTime),
  }));
  
  // Use the pure computeGravityState function
  return computeGravityState(
    normalizedItinerary,
    currentTime || new Date(),
    undefined, // timezone
    undefined, // visibility rules (use defaults)
    {
      tripStartDate: new Date(trip.startDate),
      tripEndDate: new Date(trip.endDate),
      userId: memberId || undefined,
    }
  );
}

/**
 * Get trip by invite code
 */
export async function getTripByInviteCode(inviteCode: string): Promise<Trip | null> {
  // TODO: Replace with Supabase query
  return allTrips.find(t => t.inviteCode === inviteCode) || null;
}

/**
 * Create a new trip
 */
export async function createTrip(tripData: Omit<Trip, 'id' | 'createdAt' | 'inviteCode'>): Promise<Trip> {
  // TODO: Replace with Supabase insert
  const newTrip: Trip = {
    ...tripData,
    id: `trip-${Date.now()}`,
    inviteCode: generateInviteCode(),
    createdAt: new Date(),
  };
  
  // In mock mode, not persisted
  return newTrip;
}

/**
 * Update a trip
 */
export async function updateTrip(tripId: string, updates: Partial<Trip>): Promise<Trip | null> {
  // TODO: Replace with Supabase update
  const trip = await getTrip(tripId);
  if (!trip) return null;
  
  return { ...trip, ...updates };
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
