import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertLeadSchema, insertInteractionSchema } from "@shared/schema";
import session from "express-session";
import { ZodError } from "zod";

declare module 'express-session' {
  export interface SessionData {
    userId: string;
  }
}

interface AuthenticatedRequest extends Request {
  session: session.Session & {
    userId: string;
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { 
      secure: false, // Set to true in production with HTTPS
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Authentication middleware
  const requireAuth = (req: AuthenticatedRequest, res: any, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    next();
  };

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ error: "User already exists" });
      }

      const user = await storage.createUser(userData);
      
      // Create profile
      await storage.createProfile({
        id: user.id,
        fullName: req.body.fullName || "",
      });

      req.session.userId = user.id;
      res.json({ user: { id: user.id, email: user.email } });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Registration error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isValidPassword = await storage.verifyPassword(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      req.session.userId = user.id;
      res.json({ user: { id: user.id, email: user.email } });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Could not log out" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const profile = await storage.getProfile(req.session.userId);
      res.json({ user: profile });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Export leads - must come BEFORE /api/leads/:id route to avoid conflicts
  app.get("/api/leads/export", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { search, stage, source } = req.query;
      const leads = await storage.getLeads(req.session.userId, {
        search: search as string,
        stage: stage as string,
        source: source as string,
      });
      
      // Convert to CSV format
      const csvHeader = "Name,Email,Phone,Source,Stage,Notes,Created At\n";
      const csvRows = leads.map(lead => 
        `"${lead.name}","${lead.email || ''}","${lead.phone || ''}","${lead.source || ''}","${lead.stage}","${lead.notes || ''}","${lead.createdAt}"`
      ).join("\n");
      
      const csv = csvHeader + csvRows;
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="leads.csv"');
      res.send(csv);
    } catch (error) {
      console.error("Export leads error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Lead routes
  app.get("/api/leads", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { search, stage, source } = req.query;
      const leads = await storage.getLeads(req.session.userId, {
        search: search as string,
        stage: stage as string,
        source: source as string,
      });
      res.json(leads);
    } catch (error) {
      console.error("Get leads error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/leads", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const leadData = insertLeadSchema.parse(req.body);
      const lead = await storage.createLead({
        ...leadData,
        userId: req.session.userId,
      });
      res.json(lead);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Create lead error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/leads/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const lead = await storage.getLead(req.params.id, req.session.userId);
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }
      res.json(lead);
    } catch (error) {
      console.error("Get lead error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.put("/api/leads/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const updates = insertLeadSchema.partial().parse(req.body);
      const lead = await storage.updateLead(req.params.id, updates, req.session.userId);
      if (!lead) {
        return res.status(404).json({ error: "Lead not found" });
      }
      res.json(lead);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Update lead error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Interaction routes
  app.get("/api/leads/:leadId/interactions", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const interactions = await storage.getInteractions(req.params.leadId, req.session.userId);
      res.json(interactions);
    } catch (error) {
      console.error("Get interactions error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/leads/:leadId/interactions", requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const interactionData = insertInteractionSchema.parse({
        ...req.body,
        leadId: req.params.leadId,
      });
      const interaction = await storage.createInteraction({
        ...interactionData,
        userId: req.session.userId,
      });
      res.json(interaction);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Create interaction error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });



  const httpServer = createServer(app);
  return httpServer;
}
