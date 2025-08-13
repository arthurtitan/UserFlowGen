import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { users, profiles, leads, interactions, imports } from "@shared/schema";
import type { User, Profile, Lead, Interaction, Import, InsertUser, InsertProfile, InsertLead, InsertInteraction, InsertImport } from "@shared/schema";
import { eq, and, or, ilike, desc } from "drizzle-orm";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";

const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString);
const db = drizzle(client);

export interface IStorage {
  // User methods
  createUser(user: InsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  verifyPassword(password: string, hash: string): Promise<boolean>;
  
  // Profile methods
  createProfile(profile: InsertProfile & { id: string }): Promise<Profile>;
  getProfile(userId: string): Promise<Profile | undefined>;
  
  // Lead methods
  getLeads(userId: string, filters?: { search?: string; stage?: string; source?: string }): Promise<Lead[]>;
  createLead(lead: InsertLead & { userId: string }): Promise<Lead>;
  updateLead(id: string, updates: Partial<InsertLead>, userId: string): Promise<Lead | undefined>;
  getLead(id: string, userId: string): Promise<Lead | undefined>;
  
  // Interaction methods
  getInteractions(leadId: string, userId: string): Promise<Interaction[]>;
  createInteraction(interaction: InsertInteraction & { userId: string }): Promise<Interaction>;
  
  // Import methods
  createImport(importRecord: InsertImport & { userId: string }): Promise<Import>;
}

export class DatabaseStorage implements IStorage {
  async createUser(user: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const [newUser] = await db.insert(users).values({
      ...user,
      password: hashedPassword,
    }).returning();
    return newUser;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  async createProfile(profile: InsertProfile & { id: string }): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values(profile).returning();
    return newProfile;
  }

  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, userId));
    return profile;
  }

  async getLeads(userId: string, filters?: { search?: string; stage?: string; source?: string }): Promise<Lead[]> {
    let whereConditions = [eq(leads.userId, userId)];
    
    if (filters?.search) {
      whereConditions.push(
        or(
          ilike(leads.name, `%${filters.search}%`),
          ilike(leads.email, `%${filters.search}%`)
        )!
      );
    }
    
    if (filters?.stage) {
      whereConditions.push(eq(leads.stage, filters.stage));
    }
    
    if (filters?.source) {
      whereConditions.push(eq(leads.source, filters.source));
    }
    
    return db.select()
      .from(leads)
      .where(and(...whereConditions))
      .orderBy(desc(leads.createdAt));
  }

  async createLead(lead: InsertLead & { userId: string }): Promise<Lead> {
    const [newLead] = await db.insert(leads).values(lead).returning();
    return newLead;
  }

  async updateLead(id: string, updates: Partial<InsertLead>, userId: string): Promise<Lead | undefined> {
    const [updatedLead] = await db
      .update(leads)
      .set(updates)
      .where(and(eq(leads.id, id), eq(leads.userId, userId)))
      .returning();
    return updatedLead;
  }

  async getLead(id: string, userId: string): Promise<Lead | undefined> {
    const [lead] = await db
      .select()
      .from(leads)
      .where(and(eq(leads.id, id), eq(leads.userId, userId)));
    return lead;
  }

  async getInteractions(leadId: string, userId: string): Promise<Interaction[]> {
    return db
      .select()
      .from(interactions)
      .where(and(eq(interactions.leadId, leadId), eq(interactions.userId, userId)))
      .orderBy(desc(interactions.date));
  }

  async createInteraction(interaction: InsertInteraction & { userId: string }): Promise<Interaction> {
    const [newInteraction] = await db.insert(interactions).values(interaction).returning();
    return newInteraction;
  }

  async createImport(importRecord: InsertImport & { userId: string }): Promise<Import> {
    const [newImport] = await db.insert(imports).values(importRecord).returning();
    return newImport;
  }
}

export const storage = new DatabaseStorage();
