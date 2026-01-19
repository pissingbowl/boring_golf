import type { Express } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import postgres from "postgres";
import { db } from "./db";
import { trips } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import * as services from "./services";
import { registerAuthRoutes } from "./auth";
import { registerAdminRoutes } from "./admin";
import { requireAuth } from "./middleware/auth";

import { 
  tripMembers, computeRiskSummary,
  mockItinerary, mockTasks, mockShipments,
  mockTournaments, mockTeams, mockRounds, mockScores,
  mockIssues, mockAnnouncements, mockExpenses,
  computeLeaderboard, computeExpenseSummary,
  mockBags, mockTravelItems,
  getGamesByTrip, createGame, updateGame, deleteGame,
  getLedgerEntriesByTrip, getLedgerBalances, getLedgerSummary,
  getSettlementsByTrip, createSettlement, getPaymentMethods,
  getGroupsByGame, getGroupsByTrip, updateGroup, validateGameReadiness,
  inviteMember, updateMember, removeMember, changeMemberRole,
  // Itinerary Builder
  getBuilderBlocksByTrip, createBuilderBlock, updateBuilderBlock,
  deleteBuilderBlock, reorderBuilderBlocks, moveBlockToDay
} from "./mocks";
import {
  getActiveRound, getCourseData, updatePlayerScore, advanceRound, goToHole, endRound
} from "./mocks/rounds";
import {
  mockPgaTourCards,
  mockTourScheduleCards,
  mockGolfNewsCards,
  mockHistoryCards,
  mockCourseSpotlightCards
} from "./mocks/live-feed";

const settlementSchema = z.object({
  fromMemberId: z.string().min(1, "Payer member ID is required"),
  toMemberId: z.string().min(1, "Recipient member ID is required"),
  amount: z.number().positive("Amount must be positive"),
  method: z.string().min(1, "Payment method is required"),
  note: z.string().optional(),
  status: z.enum(['pending', 'completed']).default('completed'),
  completedAt: z.string().optional(),
});

const sqlClient = postgres(process.env.DATABASE_URL!, { prepare: false });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // ============================================
  // AUTHENTICATION (Supabase Bearer Token Auth)
  // Routes use requireAuth middleware from ./middleware/auth
  // ============================================
  registerAuthRoutes(app);
  
  // ============================================
  // ADMIN ROUTES (Separate Auth)
  // ============================================
  registerAdminRoutes(app);
  
  // ============================================
  // MOCK API ROUTES
  // These return mock data for UI development
  // Will be swapped to Supabase later
  // ============================================

  // === CURRENT USER ===
  app.get("/api/me", requireAuth, async (req, res) => {
    try {
      const user = req.user;
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // === TRIPS ===

  app.get("/api/db-check", async (_req, res) => {
    try {
      const [row] = await sqlClient`select now() as now, current_database() as db`;
      res.json(row);
    } catch (error) {
      const err = error as { message?: string; stack?: string; code?: string };
      console.error("[api/db-check] ERROR", err);
      console.error("[api/db-check] message:", err?.message);
      console.error("[api/db-check] code:", err?.code);
      console.error("[api/db-check] stack:", err?.stack);
      res.status(500).json({ error: "DB check failed" });
    }
  });
  
  // Get all trips for the current user
  app.get("/api/my-trips", requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const trips = await services.getUserTrips(userId);
      res.json(trips);
    } catch (error) {
      console.error("Failed to fetch user trips:", error);
      res.status(500).json({ error: "Failed to fetch trips" });
    }
  });

  // Create a new trip (no auth)
  app.post("/api/trips", async (req, res) => {
    try {
      const tripSchema = z.object({
        name: z.string().min(1, "Trip name is required"),
        destination: z.string().min(1, "Destination is required"),
        start_date: z.string().optional(),
        startDate: z.string().optional(),
        nights: z.number().int().min(1).max(10),
      });

      const parsed = tripSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const start_date = parsed.data.start_date ?? parsed.data.startDate ?? null;
      if (!start_date) {
        return res.status(400).json({ error: "Start date is required" });
      }

      const [trip] = await sqlClient`
        INSERT INTO public.trips (name, destination, start_date, nights)
        VALUES (${parsed.data.name}, ${parsed.data.destination}, ${start_date}, ${parsed.data.nights})
        RETURNING id, name, destination, start_date, nights, created_at
      `;

      res.status(201).json(trip);
    } catch (error) {
      const err = error as { message?: string; stack?: string; code?: string };
      console.error("[api/trips] error:", err);
      console.error("[api/trips] message:", err?.message);
      console.error("[api/trips] code:", err?.code);
      console.error("[api/trips] stack:", err?.stack);
      res.status(500).json({ error: "Failed to create trip" });
    }
  });

  // List trips (no auth)
  app.get("/api/trips", async (_req, res) => {
    try {
      const allTrips = await sqlClient`
        SELECT id, name, destination, start_date, nights, created_at
        FROM public.trips
        ORDER BY created_at DESC
      `;
      res.json(allTrips);
    } catch (error) {
      const err = error as { message?: string; stack?: string; code?: string };
      console.error("[api/trips] error:", err);
      console.error("[api/trips] message:", err?.message);
      console.error("[api/trips] code:", err?.code);
      console.error("[api/trips] stack:", err?.stack);
      res.status(500).json({ error: "Failed to fetch trips" });
    }
  });

  // Get a single trip (no auth)
  app.get("/api/trips/:id", async (req, res) => {
    try {
      const [trip] = await db.select().from(trips).where(eq(trips.id, req.params.id));
      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      res.json(trip);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trip" });
    }
  });

  app.patch("/api/trips/:id", requireAuth, async (req, res) => {
    try {
      const updateSchema = z.object({
        name: z.string().min(1).optional(),
        location: z.string().min(1).optional(),
        startDate: z.string().transform(s => new Date(s)).optional(),
        endDate: z.string().transform(s => new Date(s)).optional(),
        theme: z.string().optional(),
        tier: z.enum(['ghost', 'onsite', 'signature']).optional(),
        budget: z.number().optional(),
      });

      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      const updatedTrip = await services.updateTrip(req.params.id, parsed.data);
      if (!updatedTrip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      res.json(updatedTrip);
    } catch (error) {
      console.error("Failed to update trip:", error);
      res.status(500).json({ error: "Failed to update trip" });
    }
  });

  app.get("/api/trips/:id/full", requireAuth, async (req, res) => {
    try {
      const tripWithDetails = await services.getTripWithDetails(req.params.id);
      if (!tripWithDetails) {
        return res.status(404).json({ error: "Trip not found" });
      }
      res.json(tripWithDetails);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trip data" });
    }
  });

  // === GRAVITY WELL (Guest Experience Core) ===
  
  app.get("/api/trips/:id/gravity", async (req, res) => {
    try {
      const userId = req.query.userId as string || 'user-001';
      const gravityState = await services.getTripGravityState(req.params.id, userId);
      if (!gravityState) {
        return res.status(404).json({ error: "Trip not found" });
      }
      res.json(gravityState);
    } catch (error) {
      res.status(500).json({ error: "Failed to compute gravity state" });
    }
  });

  // === RISK SUMMARY ===
  
  app.get("/api/trips/:id/risk", async (req, res) => {
    try {
      const riskSummary = await services.getTripRiskSummary(req.params.id);
      res.json(riskSummary);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch risk summary" });
    }
  });

  // === MEMBERS ===
  
  app.get("/api/trips/:tripId/members", requireAuth, async (req, res) => {
    try {
      const members = tripMembers.filter(m => m.tripId === req.params.tripId);
      res.json(members);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch members" });
    }
  });

  // Invite a new member
  const inviteMemberSchema = z.object({
    email: z.string().email("Valid email is required"),
    name: z.string().optional(),
    role: z.enum(['guest', 'captain']).default('guest'),
  });

  app.post("/api/trips/:tripId/members/invite", requireAuth, async (req, res) => {
    try {
      const parsed = inviteMemberSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid invite data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const { email, name, role } = parsed.data;
      const member = inviteMember(req.params.tripId, email, name, role);
      res.status(201).json(member);
    } catch (error) {
      res.status(500).json({ error: "Failed to invite member" });
    }
  });

  // Update member details
  const updateMemberSchema = z.object({
    roomAssignment: z.string().optional(),
    role: z.enum(['guest', 'captain', 'vip']).optional(),
    rsvpStatus: z.enum(['pending', 'confirmed', 'declined']).optional(),
  });

  app.patch("/api/trips/:tripId/members/:memberId", async (req, res) => {
    try {
      const parsed = updateMemberSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid update data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const member = updateMember(req.params.memberId, parsed.data);
      if (!member) {
        return res.status(404).json({ error: "Member not found" });
      }
      res.json(member);
    } catch (error) {
      res.status(500).json({ error: "Failed to update member" });
    }
  });

  // Remove member from trip
  app.delete("/api/trips/:tripId/members/:memberId", async (req, res) => {
    try {
      const deleted = removeMember(req.params.memberId);
      if (!deleted) {
        return res.status(404).json({ error: "Member not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to remove member" });
    }
  });

  // Change member role (promote/demote captain)
  const changeRoleSchema = z.object({
    role: z.enum(['guest', 'captain', 'vip']),
  });

  app.patch("/api/trips/:tripId/members/:memberId/role", async (req, res) => {
    try {
      const parsed = changeRoleSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid role data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const member = changeMemberRole(req.params.memberId, parsed.data.role);
      if (!member) {
        return res.status(404).json({ error: "Member not found" });
      }
      res.json(member);
    } catch (error) {
      res.status(500).json({ error: "Failed to change member role" });
    }
  });

  // === ITINERARY BLOCKS ===
  
  app.get("/api/trips/:tripId/blocks", async (req, res) => {
    try {
      const blocks = await services.getTripItinerary(req.params.tripId);
      res.json(blocks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch blocks" });
    }
  });

  // === TASKS ===
  
  app.get("/api/trips/:tripId/tasks", async (req, res) => {
    try {
      const tasks = mockTasks.filter(t => t.tripId === req.params.tripId);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  // === SHIPMENTS ===
  
  app.get("/api/trips/:tripId/shipments", async (req, res) => {
    try {
      const shipments = mockShipments.filter(s => s.tripId === req.params.tripId);
      res.json(shipments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch shipments" });
    }
  });

  // === BAGS & TRAVEL ===
  
  app.get("/api/trips/:tripId/bags", async (req, res) => {
    try {
      const memberIds = tripMembers.filter(m => m.tripId === req.params.tripId).map(m => m.id);
      const bags = mockBags.filter(b => memberIds.includes(b.tripMemberId));
      res.json(bags);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bags" });
    }
  });

  app.get("/api/trips/:tripId/travel", async (req, res) => {
    try {
      const memberIds = tripMembers.filter(m => m.tripId === req.params.tripId).map(m => m.id);
      const travel = mockTravelItems.filter(t => memberIds.includes(t.tripMemberId));
      res.json(travel);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch travel items" });
    }
  });

  // === TOURNAMENTS ===
  
  app.get("/api/trips/:tripId/tournaments", async (req, res) => {
    try {
      const tournaments = mockTournaments.filter(t => t.tripId === req.params.tripId);
      res.json(tournaments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tournaments" });
    }
  });

  app.get("/api/tournaments/:tournamentId/leaderboard", async (req, res) => {
    try {
      const leaderboard = computeLeaderboard(req.params.tournamentId);
      res.json(leaderboard);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  // === TEAMS ===
  
  app.get("/api/tournaments/:tournamentId/teams", async (req, res) => {
    try {
      const teams = mockTeams.filter(t => t.tournamentId === req.params.tournamentId);
      res.json(teams);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch teams" });
    }
  });

  // === ROUNDS ===
  
  app.get("/api/tournaments/:tournamentId/rounds", async (req, res) => {
    try {
      const rounds = mockRounds.filter(r => r.tournamentId === req.params.tournamentId);
      res.json(rounds);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch rounds" });
    }
  });

  // === SCORES ===
  
  app.get("/api/rounds/:roundId/scores", async (req, res) => {
    try {
      const scores = mockScores.filter(s => s.roundId === req.params.roundId);
      res.json(scores);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch scores" });
    }
  });

  // === EXPENSES ===
  
  app.get("/api/trips/:tripId/expenses", async (req, res) => {
    try {
      const expenses = await services.getTripExpenses(req.params.tripId);
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch expenses" });
    }
  });

  app.get("/api/trips/:tripId/expenses/summary", async (req, res) => {
    try {
      const summary = await services.getTripExpenseSummary(req.params.tripId);
      res.json(summary);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch expense summary" });
    }
  });

  // === ISSUES ===
  
  app.get("/api/trips/:tripId/issues", async (req, res) => {
    try {
      const issues = mockIssues.filter(i => i.tripId === req.params.tripId);
      res.json(issues);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch issues" });
    }
  });

  // === ANNOUNCEMENTS ===
  
  app.get("/api/trips/:tripId/announcements", async (req, res) => {
    try {
      const announcements = mockAnnouncements.filter(a => a.tripId === req.params.tripId);
      res.json(announcements);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch announcements" });
    }
  });

  // === GAMES (Tournament Designer) ===
  
  app.get("/api/trips/:tripId/games", async (req, res) => {
    try {
      const games = getGamesByTrip(req.params.tripId);
      res.json(games);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch games" });
    }
  });

  app.post("/api/trips/:tripId/games", async (req, res) => {
    try {
      const game = createGame(req.params.tripId, req.body);
      res.status(201).json(game);
    } catch (error) {
      res.status(500).json({ error: "Failed to create game" });
    }
  });

  app.patch("/api/games/:gameId", async (req, res) => {
    try {
      const game = updateGame(req.params.gameId, req.body);
      if (!game) {
        return res.status(404).json({ error: "Game not found" });
      }
      res.json(game);
    } catch (error) {
      res.status(500).json({ error: "Failed to update game" });
    }
  });

  app.delete("/api/games/:gameId", async (req, res) => {
    try {
      const deleted = deleteGame(req.params.gameId);
      if (!deleted) {
        return res.status(404).json({ error: "Game not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete game" });
    }
  });

  // === GAME READINESS (Group Validation) ===
  
  app.get("/api/games/:gameId/readiness", async (req, res) => {
    try {
      const readiness = validateGameReadiness(req.params.gameId);
      res.json(readiness);
    } catch (error) {
      res.status(500).json({ error: "Failed to validate game readiness" });
    }
  });

  app.get("/api/games/:gameId/groups", async (req, res) => {
    try {
      const groups = getGroupsByGame(req.params.gameId);
      res.json(groups);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch groups" });
    }
  });

  // Get all groups for a trip
  app.get("/api/trips/:tripId/groups", async (req, res) => {
    try {
      const groups = getGroupsByTrip(req.params.tripId);
      res.json(groups);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch groups" });
    }
  });

  // Update a group (scorekeeper assignment, customization)
  const groupUpdateSchema = z.object({
    scorekeeperId: z.string().optional(),
    displayName: z.string().max(50).optional(),
    iconType: z.enum(['emoji', 'lucide', 'custom']).optional(),
    iconValue: z.string().max(100).optional(),
  });

  app.patch("/api/groups/:groupId", async (req, res) => {
    try {
      const parsed = groupUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid group update data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }

      const { scorekeeperId, displayName, iconType, iconValue } = parsed.data;
      const updates: Record<string, unknown> = {};
      
      if (scorekeeperId !== undefined) updates.scorekeeperId = scorekeeperId;
      if (displayName !== undefined) updates.displayName = displayName;
      if (iconType !== undefined) updates.iconType = iconType;
      if (iconValue !== undefined) updates.iconValue = iconValue;
      
      const group = updateGroup(req.params.groupId, updates);
      if (!group) {
        return res.status(404).json({ error: "Group not found" });
      }
      res.json(group);
    } catch (error) {
      res.status(500).json({ error: "Failed to update group" });
    }
  });

  // === LEDGER & PAYMENTS ===
  
  app.get("/api/trips/:tripId/ledger", async (req, res) => {
    try {
      const summary = getLedgerSummary(req.params.tripId);
      res.json(summary);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch ledger" });
    }
  });

  app.get("/api/trips/:tripId/ledger/entries", async (req, res) => {
    try {
      const entries = getLedgerEntriesByTrip(req.params.tripId);
      res.json(entries);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch ledger entries" });
    }
  });

  app.get("/api/trips/:tripId/ledger/balances", async (req, res) => {
    try {
      const balances = getLedgerBalances(req.params.tripId);
      res.json(balances);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch balances" });
    }
  });

  app.get("/api/trips/:tripId/ledger/settlements", async (req, res) => {
    try {
      const settlements = getSettlementsByTrip(req.params.tripId);
      res.json(settlements);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch settlements" });
    }
  });

  app.post("/api/trips/:tripId/ledger/settlements", async (req, res) => {
    try {
      const parsed = settlementSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid settlement data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const settlement = createSettlement({
        tripId: req.params.tripId,
        ...parsed.data,
      });
      res.status(201).json(settlement);
    } catch (error) {
      res.status(500).json({ error: "Failed to create settlement" });
    }
  });

  app.get("/api/payment-methods", async (req, res) => {
    try {
      const methods = getPaymentMethods();
      res.json(methods);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch payment methods" });
    }
  });

  // ============================================
  // LIVE FEED ROUTES
  // ============================================

  app.get("/api/live/pga-tour", async (req, res) => {
    try {
      const cards = mockPgaTourCards.map((card, i) => ({
        ...card,
        id: `pga-tour-${i}`
      }));
      res.json(cards);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch PGA Tour data" });
    }
  });

  app.get("/api/live/tour-schedule", async (req, res) => {
    try {
      const cards = mockTourScheduleCards.map((card, i) => ({
        ...card,
        id: `tour-schedule-${i}`
      }));
      res.json(cards);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tour schedule" });
    }
  });

  app.get("/api/live/news", async (req, res) => {
    try {
      const cards = mockGolfNewsCards.map((card, i) => ({
        ...card,
        id: `golf-news-${i}`
      }));
      res.json(cards);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch golf news" });
    }
  });

  app.get("/api/live/history", async (req, res) => {
    try {
      const cards = mockHistoryCards.map((card, i) => ({
        ...card,
        id: `history-${i}`
      }));
      res.json(cards);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch history" });
    }
  });

  app.get("/api/live/courses", async (req, res) => {
    try {
      const cards = mockCourseSpotlightCards.map((card, i) => ({
        ...card,
        id: `course-spotlight-${i}`
      }));
      res.json(cards);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch course spotlights" });
    }
  });

  app.get("/api/live/all", async (req, res) => {
    try {
      const allCards = [
        ...mockPgaTourCards.map((card, i) => ({ ...card, id: `pga-tour-${i}` })),
        ...mockTourScheduleCards.map((card, i) => ({ ...card, id: `tour-schedule-${i}` })),
        ...mockGolfNewsCards.map((card, i) => ({ ...card, id: `golf-news-${i}` })),
        ...mockHistoryCards.map((card, i) => ({ ...card, id: `history-${i}` })),
        ...mockCourseSpotlightCards.map((card, i) => ({ ...card, id: `course-spotlight-${i}` })),
      ];
      res.json(allCards);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch live feed data" });
    }
  });

  // ============================================
  // CADDIE MODE ROUTES
  // ============================================

  app.get("/api/rounds/active", async (req, res) => {
    try {
      const tripId = req.query.tripId as string;
      if (!tripId) {
        return res.status(400).json({ error: "tripId is required" });
      }
      const round = getActiveRound(tripId);
      res.json(round);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch active round" });
    }
  });

  app.get("/api/courses/:courseId/holes", async (req, res) => {
    try {
      const courseData = getCourseData(req.params.courseId);
      if (!courseData) {
        return res.status(404).json({ error: "Course not found" });
      }
      res.json(courseData);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch course data" });
    }
  });

  const scoreUpdateSchema = z.object({
    playerId: z.string().min(1),
    holeIndex: z.number().min(0).max(17),
    score: z.number().min(1).max(15),
  });

  app.patch("/api/rounds/:roundId/scores", async (req, res) => {
    try {
      const parsed = scoreUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid score data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const { playerId, holeIndex, score } = parsed.data;
      const success = updatePlayerScore(req.params.roundId, playerId, holeIndex, score);
      if (!success) {
        return res.status(404).json({ error: "Round or player not found" });
      }
      const round = getActiveRound("trip-001");
      res.json(round);
    } catch (error) {
      res.status(500).json({ error: "Failed to update score" });
    }
  });

  const advanceSchema = z.object({
    direction: z.enum(['next', 'prev']),
  });

  app.post("/api/rounds/:roundId/advance", async (req, res) => {
    try {
      const parsed = advanceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid direction" });
      }
      const success = advanceRound(req.params.roundId, parsed.data.direction);
      if (!success) {
        return res.status(400).json({ error: "Cannot advance in that direction" });
      }
      const round = getActiveRound("trip-001");
      res.json(round);
    } catch (error) {
      res.status(500).json({ error: "Failed to advance round" });
    }
  });

  const goToHoleSchema = z.object({
    holeNumber: z.number().min(1).max(18),
  });

  app.post("/api/rounds/:roundId/go-to-hole", async (req, res) => {
    try {
      const parsed = goToHoleSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid hole number" });
      }
      const success = goToHole(req.params.roundId, parsed.data.holeNumber);
      if (!success) {
        return res.status(400).json({ error: "Cannot go to that hole" });
      }
      const round = getActiveRound("trip-001");
      res.json(round);
    } catch (error) {
      res.status(500).json({ error: "Failed to go to hole" });
    }
  });

  app.post("/api/rounds/:roundId/end", async (req, res) => {
    try {
      const success = endRound(req.params.roundId);
      if (!success) {
        return res.status(404).json({ error: "Round not found" });
      }
      res.json({ success: true, message: "Round ended" });
    } catch (error) {
      res.status(500).json({ error: "Failed to end round" });
    }
  });

  // ============================================
  // ITINERARY BUILDER (Drag & Drop)
  // ============================================

  // Get all builder blocks for a trip
  app.get("/api/trips/:tripId/itinerary/builder", async (req, res) => {
    try {
      const blocks = getBuilderBlocksByTrip(req.params.tripId);
      res.json(blocks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch itinerary blocks" });
    }
  });

  // Create a new builder block
  const createBlockSchema = z.object({
    dayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
    sortOrder: z.number().int().min(0),
    blockType: z.string(),
    category: z.enum(['meal', 'golf', 'transport', 'lodging', 'activity', 'logistics']),
    title: z.string().min(1),
    startTime: z.string().optional(),
    duration: z.number().optional(),
    location: z.string().optional(),
    notes: z.string().optional(),
    confirmationNumber: z.string().optional(),
    status: z.enum(['open', 'soft', 'locked']).default('open'),
  });

  app.post("/api/trips/:tripId/itinerary/builder", async (req, res) => {
    try {
      const parsed = createBlockSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid block data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const block = createBuilderBlock(req.params.tripId, parsed.data as any);
      res.status(201).json(block);
    } catch (error) {
      res.status(500).json({ error: "Failed to create block" });
    }
  });

  // Update a builder block
  const updateBlockSchema = z.object({
    dayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    sortOrder: z.number().int().min(0).optional(),
    title: z.string().optional(),
    startTime: z.string().optional(),
    duration: z.number().optional(),
    location: z.string().optional(),
    notes: z.string().optional(),
    confirmationNumber: z.string().optional(),
    status: z.enum(['open', 'soft', 'locked']).optional(),
  });

  app.patch("/api/itinerary/builder/:blockId", async (req, res) => {
    try {
      const parsed = updateBlockSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid update data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const block = updateBuilderBlock(req.params.blockId, parsed.data);
      if (!block) {
        return res.status(404).json({ error: "Block not found" });
      }
      res.json(block);
    } catch (error) {
      res.status(500).json({ error: "Failed to update block" });
    }
  });

  // Delete a builder block
  app.delete("/api/itinerary/builder/:blockId", async (req, res) => {
    try {
      const deleted = deleteBuilderBlock(req.params.blockId);
      if (!deleted) {
        return res.status(404).json({ error: "Block not found" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete block" });
    }
  });

  // Reorder blocks within a day (or move to different day)
  const reorderBlocksSchema = z.object({
    dayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
    blockIds: z.array(z.string()),
  });

  app.post("/api/trips/:tripId/itinerary/builder/reorder", async (req, res) => {
    try {
      const parsed = reorderBlocksSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid reorder data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const blocks = reorderBuilderBlocks(
        req.params.tripId, 
        parsed.data.dayDate, 
        parsed.data.blockIds
      );
      res.json(blocks);
    } catch (error) {
      res.status(500).json({ error: "Failed to reorder blocks" });
    }
  });

  // Move a single block to a day at a specific position
  const moveBlockSchema = z.object({
    newDayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
    newSortOrder: z.number().int().min(0),
  });

  app.post("/api/itinerary/builder/:blockId/move", async (req, res) => {
    try {
      const parsed = moveBlockSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "Invalid move data", 
          details: parsed.error.flatten().fieldErrors 
        });
      }
      const block = moveBlockToDay(
        req.params.blockId,
        parsed.data.newDayDate,
        parsed.data.newSortOrder
      );
      if (!block) {
        return res.status(404).json({ error: "Block not found" });
      }
      res.json(block);
    } catch (error) {
      res.status(500).json({ error: "Failed to move block" });
    }
  });

  return httpServer;
}
