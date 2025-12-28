import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertTripSchema, insertGuestSchema, insertItineraryBlockSchema, 
  insertTaskSchema, insertShipmentSchema, insertTournamentSchema,
  insertTeamSchema, insertRoundSchema, insertScoreSchema,
  insertMerchOrderSchema, insertIssueSchema, insertAnnouncementSchema
} from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === TRIPS ===
  
  // Get all trips
  app.get("/api/trips", async (req, res) => {
    try {
      const trips = await storage.getTrips();
      res.json(trips);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trips" });
    }
  });

  // Get single trip with full data
  app.get("/api/trips/:id/full", async (req, res) => {
    try {
      const trip = await storage.getTrip(req.params.id);
      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      const [guests, tasks, shipments, blocks] = await Promise.all([
        storage.getGuestsByTrip(trip.id),
        storage.getTasksByTrip(trip.id),
        storage.getShipmentsByTrip(trip.id),
        storage.getBlocksByTrip(trip.id)
      ]);
      res.json({ trip, guests, tasks, shipments, blocks });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch trip data" });
    }
  });

  // Create trip
  app.post("/api/trips", async (req, res) => {
    try {
      const parsed = insertTripSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const trip = await storage.createTrip(parsed.data);
      res.status(201).json(trip);
    } catch (error) {
      res.status(500).json({ error: "Failed to create trip" });
    }
  });

  // Update trip
  app.patch("/api/trips/:id", async (req, res) => {
    try {
      const trip = await storage.updateTrip(req.params.id, req.body);
      if (!trip) {
        return res.status(404).json({ error: "Trip not found" });
      }
      res.json(trip);
    } catch (error) {
      res.status(500).json({ error: "Failed to update trip" });
    }
  });

  // === GUESTS ===
  
  app.get("/api/trips/:tripId/guests", async (req, res) => {
    try {
      const guests = await storage.getGuestsByTrip(req.params.tripId);
      res.json(guests);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch guests" });
    }
  });

  app.post("/api/trips/:tripId/guests", async (req, res) => {
    try {
      const parsed = insertGuestSchema.safeParse({ ...req.body, tripId: req.params.tripId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const guest = await storage.createGuest(parsed.data);
      res.status(201).json(guest);
    } catch (error) {
      res.status(500).json({ error: "Failed to create guest" });
    }
  });

  app.patch("/api/guests/:id", async (req, res) => {
    try {
      const guest = await storage.updateGuest(req.params.id, req.body);
      if (!guest) {
        return res.status(404).json({ error: "Guest not found" });
      }
      res.json(guest);
    } catch (error) {
      res.status(500).json({ error: "Failed to update guest" });
    }
  });

  // === ITINERARY BLOCKS ===
  
  app.get("/api/trips/:tripId/blocks", async (req, res) => {
    try {
      const blocks = await storage.getBlocksByTrip(req.params.tripId);
      res.json(blocks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch blocks" });
    }
  });

  app.post("/api/trips/:tripId/blocks", async (req, res) => {
    try {
      const parsed = insertItineraryBlockSchema.safeParse({ ...req.body, tripId: req.params.tripId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const block = await storage.createBlock(parsed.data);
      res.status(201).json(block);
    } catch (error) {
      res.status(500).json({ error: "Failed to create block" });
    }
  });

  app.patch("/api/blocks/:id", async (req, res) => {
    try {
      const block = await storage.updateBlock(req.params.id, req.body);
      if (!block) {
        return res.status(404).json({ error: "Block not found" });
      }
      res.json(block);
    } catch (error) {
      res.status(500).json({ error: "Failed to update block" });
    }
  });

  app.delete("/api/blocks/:id", async (req, res) => {
    try {
      await storage.deleteBlock(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete block" });
    }
  });

  // === TASKS ===
  
  app.get("/api/trips/:tripId/tasks", async (req, res) => {
    try {
      const tasks = await storage.getTasksByTrip(req.params.tripId);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  app.post("/api/trips/:tripId/tasks", async (req, res) => {
    try {
      const parsed = insertTaskSchema.safeParse({ ...req.body, tripId: req.params.tripId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const task = await storage.createTask(parsed.data);
      res.status(201).json(task);
    } catch (error) {
      res.status(500).json({ error: "Failed to create task" });
    }
  });

  app.patch("/api/tasks/:id", async (req, res) => {
    try {
      const task = await storage.updateTask(req.params.id, req.body);
      if (!task) {
        return res.status(404).json({ error: "Task not found" });
      }
      res.json(task);
    } catch (error) {
      res.status(500).json({ error: "Failed to update task" });
    }
  });

  app.delete("/api/tasks/:id", async (req, res) => {
    try {
      await storage.deleteTask(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete task" });
    }
  });

  // === SHIPMENTS ===
  
  app.get("/api/trips/:tripId/shipments", async (req, res) => {
    try {
      const shipments = await storage.getShipmentsByTrip(req.params.tripId);
      res.json(shipments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch shipments" });
    }
  });

  app.post("/api/trips/:tripId/shipments", async (req, res) => {
    try {
      const parsed = insertShipmentSchema.safeParse({ ...req.body, tripId: req.params.tripId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const shipment = await storage.createShipment(parsed.data);
      res.status(201).json(shipment);
    } catch (error) {
      res.status(500).json({ error: "Failed to create shipment" });
    }
  });

  app.patch("/api/shipments/:id", async (req, res) => {
    try {
      const shipment = await storage.updateShipment(req.params.id, req.body);
      if (!shipment) {
        return res.status(404).json({ error: "Shipment not found" });
      }
      res.json(shipment);
    } catch (error) {
      res.status(500).json({ error: "Failed to update shipment" });
    }
  });

  // === TOURNAMENTS ===
  
  app.get("/api/trips/:tripId/tournaments", async (req, res) => {
    try {
      const tournaments = await storage.getTournamentsByTrip(req.params.tripId);
      res.json(tournaments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tournaments" });
    }
  });

  app.post("/api/trips/:tripId/tournaments", async (req, res) => {
    try {
      const parsed = insertTournamentSchema.safeParse({ ...req.body, tripId: req.params.tripId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const tournament = await storage.createTournament(parsed.data);
      res.status(201).json(tournament);
    } catch (error) {
      res.status(500).json({ error: "Failed to create tournament" });
    }
  });

  app.patch("/api/tournaments/:id", async (req, res) => {
    try {
      const tournament = await storage.updateTournament(req.params.id, req.body);
      if (!tournament) {
        return res.status(404).json({ error: "Tournament not found" });
      }
      res.json(tournament);
    } catch (error) {
      res.status(500).json({ error: "Failed to update tournament" });
    }
  });

  // === TEAMS ===
  
  app.get("/api/trips/:tripId/teams", async (req, res) => {
    try {
      const teams = await storage.getTeamsByTrip(req.params.tripId);
      res.json(teams);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch teams" });
    }
  });

  app.post("/api/tournaments/:tournamentId/teams", async (req, res) => {
    try {
      const parsed = insertTeamSchema.safeParse({ ...req.body, tournamentId: req.params.tournamentId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const team = await storage.createTeam(parsed.data);
      res.status(201).json(team);
    } catch (error) {
      res.status(500).json({ error: "Failed to create team" });
    }
  });

  // === ROUNDS ===
  
  app.get("/api/trips/:tripId/rounds", async (req, res) => {
    try {
      const rounds = await storage.getRoundsByTrip(req.params.tripId);
      res.json(rounds);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch rounds" });
    }
  });

  app.post("/api/tournaments/:tournamentId/rounds", async (req, res) => {
    try {
      const parsed = insertRoundSchema.safeParse({ ...req.body, tournamentId: req.params.tournamentId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const round = await storage.createRound(parsed.data);
      res.status(201).json(round);
    } catch (error) {
      res.status(500).json({ error: "Failed to create round" });
    }
  });

  // === SCORES ===
  
  app.get("/api/trips/:tripId/scores", async (req, res) => {
    try {
      const scores = await storage.getScoresByTrip(req.params.tripId);
      res.json(scores);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch scores" });
    }
  });

  app.post("/api/rounds/:roundId/scores", async (req, res) => {
    try {
      const parsed = insertScoreSchema.safeParse({ ...req.body, roundId: req.params.roundId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const score = await storage.createScore(parsed.data);
      res.status(201).json(score);
    } catch (error) {
      res.status(500).json({ error: "Failed to create score" });
    }
  });

  app.patch("/api/scores/:id", async (req, res) => {
    try {
      const score = await storage.updateScore(req.params.id, req.body);
      if (!score) {
        return res.status(404).json({ error: "Score not found" });
      }
      res.json(score);
    } catch (error) {
      res.status(500).json({ error: "Failed to update score" });
    }
  });

  // === MERCH ORDERS ===
  
  app.get("/api/trips/:tripId/merch", async (req, res) => {
    try {
      const merchOrders = await storage.getMerchOrdersByTrip(req.params.tripId);
      res.json(merchOrders);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch merch orders" });
    }
  });

  app.get("/api/trips/:tripId/guest-merch", async (req, res) => {
    try {
      const guestMerch = await storage.getGuestMerchByTrip(req.params.tripId);
      res.json(guestMerch);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch guest merch" });
    }
  });

  app.post("/api/trips/:tripId/merch", async (req, res) => {
    try {
      const parsed = insertMerchOrderSchema.safeParse({ ...req.body, tripId: req.params.tripId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const order = await storage.createMerchOrder(parsed.data);
      res.status(201).json(order);
    } catch (error) {
      res.status(500).json({ error: "Failed to create merch order" });
    }
  });

  app.patch("/api/merch/:id", async (req, res) => {
    try {
      const order = await storage.updateMerchOrder(req.params.id, req.body);
      if (!order) {
        return res.status(404).json({ error: "Merch order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ error: "Failed to update merch order" });
    }
  });

  // === ISSUES ===
  
  app.get("/api/trips/:tripId/issues", async (req, res) => {
    try {
      const issues = await storage.getIssuesByTrip(req.params.tripId);
      res.json(issues);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch issues" });
    }
  });

  app.post("/api/trips/:tripId/issues", async (req, res) => {
    try {
      const parsed = insertIssueSchema.safeParse({ ...req.body, tripId: req.params.tripId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const issue = await storage.createIssue(parsed.data);
      res.status(201).json(issue);
    } catch (error) {
      res.status(500).json({ error: "Failed to create issue" });
    }
  });

  app.patch("/api/issues/:id", async (req, res) => {
    try {
      const issue = await storage.updateIssue(req.params.id, req.body);
      if (!issue) {
        return res.status(404).json({ error: "Issue not found" });
      }
      res.json(issue);
    } catch (error) {
      res.status(500).json({ error: "Failed to update issue" });
    }
  });

  // === ANNOUNCEMENTS ===
  
  app.get("/api/trips/:tripId/announcements", async (req, res) => {
    try {
      const announcements = await storage.getAnnouncementsByTrip(req.params.tripId);
      res.json(announcements);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch announcements" });
    }
  });

  app.post("/api/trips/:tripId/announcements", async (req, res) => {
    try {
      const parsed = insertAnnouncementSchema.safeParse({ ...req.body, tripId: req.params.tripId });
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.message });
      }
      const announcement = await storage.createAnnouncement(parsed.data);
      res.status(201).json(announcement);
    } catch (error) {
      res.status(500).json({ error: "Failed to create announcement" });
    }
  });

  return httpServer;
}
