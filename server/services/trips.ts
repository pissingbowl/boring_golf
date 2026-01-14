// ============================================
// TRIP SERVICE
// Real database queries using Drizzle ORM
// ============================================

import type { 
  Trip as DomainTrip, 
  TripWithDetails, 
  TripMember as DomainTripMember, 
  RiskSummary,
  GravityWellState,
  ItineraryBlock
} from '@shared/domain';
import { computeGravityState } from '@shared/gravity';
import { db } from '../db';
import { trips, tripMembers, Trip, TripMember, InsertTrip } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { 
  getTripWithDetails as getMockTripWithDetails,
  computeRiskSummary,
  tripMembers as mockTripMembers
} from '../mocks';
import { getItineraryByTripId } from '../mocks/itinerary';

/**
 * Get all trips for a user (from real database)
 */
export async function getUserTrips(userId: string): Promise<DomainTrip[]> {
  console.log('[trips.ts] getUserTrips called for userId:', userId);
  
  // Get all trip memberships for this user
  const memberships = await db
    .select()
    .from(tripMembers)
    .where(eq(tripMembers.userId, userId));
  
  console.log('[trips.ts] Found memberships:', memberships.length);
  
  if (memberships.length === 0) {
    return [];
  }
  
  // Get all trips the user is a member of
  const tripIds = memberships.map(m => m.tripId);
  const userTrips: Trip[] = [];
  
  for (const tripId of tripIds) {
    const [trip] = await db.select().from(trips).where(eq(trips.id, tripId));
    if (trip) {
      userTrips.push(trip);
    }
  }
  
  // Convert to domain type
  return userTrips.map(t => ({
    id: t.id,
    name: t.name,
    theme: t.theme || undefined,
    location: t.location,
    startDate: t.startDate,
    endDate: t.endDate,
    tier: t.tier as 'ghost' | 'onsite' | 'signature' || 'onsite',
    budget: t.budget || undefined,
    status: t.status as 'draft' | 'planning' | 'confirmed' | 'active' | 'completed' | 'cancelled' || 'draft',
    inviteCode: t.inviteCode || '',
    heroImageUrl: undefined,
    createdAt: t.createdAt || new Date(),
  }));
}

/**
 * Get a single trip by ID (from real database)
 */
export async function getTrip(tripId: string): Promise<DomainTrip | null> {
  const [trip] = await db.select().from(trips).where(eq(trips.id, tripId));
  
  if (!trip) return null;
  
  return {
    id: trip.id,
    name: trip.name,
    theme: trip.theme || undefined,
    location: trip.location,
    startDate: trip.startDate,
    endDate: trip.endDate,
    tier: trip.tier as 'ghost' | 'onsite' | 'signature' || 'onsite',
    budget: trip.budget || undefined,
    status: trip.status as 'draft' | 'planning' | 'confirmed' | 'active' | 'completed' | 'cancelled' || 'draft',
    inviteCode: trip.inviteCode || '',
    heroImageUrl: undefined,
    createdAt: trip.createdAt || new Date(),
  };
}

/**
 * Get trip with all related details (members, itinerary, risk summary)
 * Still uses some mock data for itinerary until those are wired up
 */
export async function getTripWithDetails(tripId: string): Promise<TripWithDetails | null> {
  const trip = await getTrip(tripId);
  if (!trip) return null;
  
  const members = await getTripMembers(tripId);
  
  return {
    ...trip,
    members,
    itinerary: [], // Will be populated when itinerary is wired up
    riskSummary: await getTripRiskSummary(tripId),
  };
}

/**
 * Get the active trip for a user (most relevant trip)
 */
export async function getActiveTrip(userId: string): Promise<DomainTrip | null> {
  const userTrips = await getUserTrips(userId);
  
  if (userTrips.length === 0) return null;
  
  const now = new Date();
  
  // Find active trip or upcoming trip closest to now
  const active = userTrips.find(t => t.status === 'active');
  if (active) return active;
  
  // Then find closest upcoming confirmed trip
  const upcoming = userTrips
    .filter(t => t.status === 'confirmed' && t.startDate > now)
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  
  return upcoming[0] || userTrips[0] || null;
}

/**
 * Get trip members (from real database)
 */
export async function getTripMembers(tripId: string): Promise<DomainTripMember[]> {
  const members = await db
    .select()
    .from(tripMembers)
    .where(eq(tripMembers.tripId, tripId));
  
  // Convert to domain type with required fields
  return members.map(m => ({
    id: m.id,
    tripId: m.tripId,
    userId: m.userId,
    profile: {
      id: m.userId,
      email: '',
      name: 'Member',
      surveyCompleted: false,
      preferences: {},
      createdAt: new Date(),
    },
    role: (m.role === 'owner' ? 'captain' : 'guest') as 'captain' | 'guest' | 'vip',
    rsvpStatus: 'confirmed' as 'pending' | 'confirmed' | 'declined',
    travelItems: [],
    bags: [],
  }));
}

/**
 * Get a specific trip member
 */
export async function getTripMember(tripId: string, userId: string): Promise<DomainTripMember | null> {
  const [member] = await db
    .select()
    .from(tripMembers)
    .where(and(eq(tripMembers.tripId, tripId), eq(tripMembers.userId, userId)));
  
  if (!member) return null;
  
  return {
    id: member.id,
    tripId: member.tripId,
    userId: member.userId,
    profile: {
      id: member.userId,
      email: '',
      name: 'Member',
      surveyCompleted: false,
      preferences: {},
      createdAt: new Date(),
    },
    role: (member.role === 'owner' ? 'captain' : 'guest') as 'captain' | 'guest' | 'vip',
    rsvpStatus: 'confirmed' as 'pending' | 'confirmed' | 'declined',
    travelItems: [],
    bags: [],
  };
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
  // Still uses mock for now until issues/tasks are wired up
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
 * Get trip by invite code (from real database)
 */
export async function getTripByInviteCode(inviteCode: string): Promise<DomainTrip | null> {
  const [trip] = await db.select().from(trips).where(eq(trips.inviteCode, inviteCode));
  
  if (!trip) return null;
  
  return {
    id: trip.id,
    name: trip.name,
    theme: trip.theme || undefined,
    location: trip.location,
    startDate: trip.startDate,
    endDate: trip.endDate,
    tier: trip.tier as 'ghost' | 'onsite' | 'signature' || 'onsite',
    budget: trip.budget || undefined,
    status: trip.status as 'draft' | 'planning' | 'confirmed' | 'active' | 'completed' | 'cancelled' || 'draft',
    inviteCode: trip.inviteCode || '',
    heroImageUrl: undefined,
    createdAt: trip.createdAt || new Date(),
  };
}

/**
 * Create a new trip and add the creator as owner
 */
export async function createTrip(
  tripData: {
    name: string;
    location: string;
    startDate: Date;
    endDate: Date;
    theme?: string;
    tier?: 'ghost' | 'onsite' | 'signature';
    budget?: number;
  },
  creatorUserId: string
): Promise<DomainTrip> {
  // Insert the trip
  const [newTrip] = await db
    .insert(trips)
    .values({
      name: tripData.name,
      location: tripData.location,
      startDate: tripData.startDate,
      endDate: tripData.endDate,
      theme: tripData.theme,
      tier: tripData.tier || 'onsite',
      budget: tripData.budget,
      status: 'draft',
    })
    .returning();
  
  // Add the creator as the trip owner
  await db.insert(tripMembers).values({
    tripId: newTrip.id,
    userId: creatorUserId,
    role: 'owner',
  });
  
  return {
    id: newTrip.id,
    name: newTrip.name,
    theme: newTrip.theme || undefined,
    location: newTrip.location,
    startDate: newTrip.startDate,
    endDate: newTrip.endDate,
    tier: newTrip.tier as 'ghost' | 'onsite' | 'signature' || 'onsite',
    budget: newTrip.budget || undefined,
    status: newTrip.status as 'draft' | 'planning' | 'confirmed' | 'active' | 'completed' | 'cancelled' || 'draft',
    inviteCode: newTrip.inviteCode || '',
    heroImageUrl: undefined,
    createdAt: newTrip.createdAt || new Date(),
  };
}

/**
 * Update a trip
 */
export async function updateTrip(tripId: string, updates: Partial<DomainTrip>): Promise<DomainTrip | null> {
  const [updated] = await db
    .update(trips)
    .set({
      name: updates.name,
      theme: updates.theme,
      location: updates.location,
      startDate: updates.startDate,
      endDate: updates.endDate,
      tier: updates.tier,
      budget: updates.budget,
      status: updates.status,
    })
    .where(eq(trips.id, tripId))
    .returning();
  
  if (!updated) return null;
  
  return {
    id: updated.id,
    name: updated.name,
    theme: updated.theme || undefined,
    location: updated.location,
    startDate: updated.startDate,
    endDate: updated.endDate,
    tier: updated.tier as 'ghost' | 'onsite' | 'signature' || 'onsite',
    budget: updated.budget || undefined,
    status: updated.status as 'draft' | 'planning' | 'confirmed' | 'active' | 'completed' | 'cancelled' || 'draft',
    inviteCode: updated.inviteCode || '',
    heroImageUrl: undefined,
    createdAt: updated.createdAt || new Date(),
  };
}
