import { db } from "./db";
import {
  users, sessions, sessionMessages, vocabularies,
  type User, type InsertUser,
  type Session, type InsertSession,
  type SessionMessage,
  type Vocabulary,
  type UserStats
} from "@shared/schema";
import { eq, desc, sql, and } from "drizzle-orm";

export interface IStorage {
  // Users
  getUserByTelegramId(telegramId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User>;
  getUserStats(telegramId: string): Promise<UserStats>;

  // Sessions
  createSession(session: InsertSession): Promise<Session>;
  getSession(id: number): Promise<Session | undefined>;
  getUserSessions(userId: number): Promise<Session[]>;
  endSession(id: number, feedback?: string): Promise<void>;
  getLastActiveSession(userId: number): Promise<Session | undefined>;

  // Messages
  addMessage(message: any): Promise<SessionMessage>; // any because insert schema is tricky with omitted fields sometimes, but I'll cast it
  getSessionMessages(sessionId: number): Promise<SessionMessage[]>;

  // Vocab
  addVocabulary(vocab: any): Promise<Vocabulary>;
  getUserVocabulary(userId: number): Promise<Vocabulary[]>;
}

export class DatabaseStorage implements IStorage {
  async getUserByTelegramId(telegramId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.telegramId, telegramId));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User> {
    const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return updated;
  }

  async getUserStats(telegramId: string): Promise<UserStats> {
    const user = await this.getUserByTelegramId(telegramId);
    if (!user) {
      return { totalSessions: 0, totalMessages: 0, vocabularyCount: 0, lastSessionDate: null };
    }

    const [sessionCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(sessions)
      .where(eq(sessions.userId, user.id));

    const [messageCount] = await db // approximate, or join
      .select({ count: sql<number>`count(*)` })
      .from(sessionMessages)
      .innerJoin(sessions, eq(sessionMessages.sessionId, sessions.id))
      .where(eq(sessions.userId, user.id));

    const [vocabCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(vocabularies)
      .where(eq(vocabularies.userId, user.id));

    const [lastSession] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.userId, user.id))
      .orderBy(desc(sessions.startTime))
      .limit(1);

    return {
      totalSessions: Number(sessionCount?.count || 0),
      totalMessages: Number(messageCount?.count || 0),
      vocabularyCount: Number(vocabCount?.count || 0),
      lastSessionDate: lastSession?.startTime?.toISOString() || null,
    };
  }

  async createSession(session: InsertSession): Promise<Session> {
    const [newSession] = await db.insert(sessions).values(session).returning();
    return newSession;
  }

  async getSession(id: number): Promise<Session | undefined> {
    const [session] = await db.select().from(sessions).where(eq(sessions.id, id));
    return session;
  }

  async getUserSessions(userId: number): Promise<Session[]> {
    return db.select().from(sessions).where(eq(sessions.userId, userId)).orderBy(desc(sessions.startTime));
  }

  async endSession(id: number, feedback?: string): Promise<void> {
    await db.update(sessions)
      .set({ endTime: new Date(), feedback })
      .where(eq(sessions.id, id));
  }

  async getLastActiveSession(userId: number): Promise<Session | undefined> {
     // Active means no endTime
     const [session] = await db.select().from(sessions)
       .where(and(eq(sessions.userId, userId), sql`${sessions.endTime} IS NULL`))
       .orderBy(desc(sessions.startTime))
       .limit(1);
     return session;
  }

  async addMessage(message: any): Promise<SessionMessage> {
    const [newMessage] = await db.insert(sessionMessages).values(message).returning();
    return newMessage;
  }

  async getSessionMessages(sessionId: number): Promise<SessionMessage[]> {
    return db.select().from(sessionMessages).where(eq(sessionMessages.sessionId, sessionId)).orderBy(desc(sessionMessages.createdAt));
  }

  async addVocabulary(vocab: any): Promise<Vocabulary> {
    const [newVocab] = await db.insert(vocabularies).values(vocab).returning();
    return newVocab;
  }

  async getUserVocabulary(userId: number): Promise<Vocabulary[]> {
    return db.select().from(vocabularies).where(eq(vocabularies.userId, userId)).orderBy(desc(vocabularies.createdAt));
  }
}

export const storage = new DatabaseStorage();
