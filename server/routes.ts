import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { setupBot } from "./bot";
import { api } from "@shared/routes";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Health check for keep-alive
  app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  // Dashboard API
  app.get(api.users.stats.path, async (req, res) => {
    const telegramId = req.params.telegramId;
    const stats = await storage.getUserStats(telegramId);
    if (!stats) return res.status(404).json({ message: "User not found" });
    res.json(stats);
  });

  app.get(api.sessions.list.path, async (req, res) => {
    const telegramId = req.params.telegramId;
    const user = await storage.getUserByTelegramId(telegramId);
    if (!user) return res.status(404).json({ message: "User not found" });
    const sessions = await storage.getUserSessions(user.id);
    res.json(sessions);
  });

  app.get(api.vocabularies.list.path, async (req, res) => {
    const telegramId = req.params.telegramId;
    const user = await storage.getUserByTelegramId(telegramId);
    if (!user) return res.status(404).json({ message: "User not found" });
    const vocab = await storage.getUserVocabulary(user.id);
    res.json(vocab);
  });

  // Start Bot
  // Check if token exists
  const telegramToken = process.env.TELEGRAM_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
  if (telegramToken) {
    console.log("Starting Telegram Bot...");
    try {
      setupBot(telegramToken);
    } catch (e) {
      console.error("Failed to start bot:", e);
    }
  } else {
    console.warn("TELEGRAM_TOKEN not found. Bot will not start.");
  }

  // Seed Data
  const existingUsers = await storage.getUserByTelegramId("mock_user");
  if (!existingUsers) {
    const mockUser = await storage.createUser({
      telegramId: "mock_user",
      username: "MockUser",
      firstName: "Test",
      level: "beginner",
    });
    await storage.createSession({ userId: mockUser.id, mode: "free", topic: "General" });
    await storage.addVocabulary({ userId: mockUser.id, word: "Hello", translation: "Marhaban", context: "Greeting" });
    console.log("Seeded mock data");
  }

  return httpServer;
}
