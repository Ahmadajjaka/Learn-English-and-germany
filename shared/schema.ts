import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// --- Users & Sessions (Dashboard & Bot) ---

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  telegramId: text("telegram_id").notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  level: text("level").default("beginner"), // beginner, intermediate, advanced
  targetLanguage: text("target_language").default("en"), // en, ar
  createdAt: timestamp("created_at").defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  mode: text("mode").notNull(), // free, scenario, correction, vocabulary
  topic: text("topic"),
  startTime: timestamp("start_time").defaultNow(),
  endTime: timestamp("end_time"),
  feedback: text("feedback"), // Overall feedback
});

export const sessionMessages = pgTable("session_messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => sessions.id),
  role: text("role").notNull(), // user, assistant
  content: text("content"),
  audioUrl: text("audio_url"),
  correction: text("correction"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const vocabularies = pgTable("vocabularies", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  word: text("word").notNull(),
  translation: text("translation"),
  context: text("context"),
  mastered: boolean("mastered").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// --- Relations ---

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  vocabularies: many(vocabularies),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
  messages: many(sessionMessages),
}));

export const sessionMessagesRelations = relations(sessionMessages, ({ one }) => ({
  session: one(sessions, {
    fields: [sessionMessages.sessionId],
    references: [sessions.id],
  }),
}));

// --- Schemas ---

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertSessionSchema = createInsertSchema(sessions).omit({ id: true, startTime: true, endTime: true, feedback: true });
export const insertSessionMessageSchema = createInsertSchema(sessionMessages).omit({ id: true, createdAt: true });
export const insertVocabularySchema = createInsertSchema(vocabularies).omit({ id: true, createdAt: true, mastered: true });

// --- Types ---

export type User = typeof users.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type SessionMessage = typeof sessionMessages.$inferSelect;
export type Vocabulary = typeof vocabularies.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertSession = z.infer<typeof insertSessionSchema>;

// --- API Types ---

export type UserStats = {
  totalSessions: number;
  totalMessages: number;
  vocabularyCount: number;
  lastSessionDate: string | null;
};
