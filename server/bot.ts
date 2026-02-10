import { Telegraf, Markup } from "telegraf";
import { message } from "telegraf/filters";
import { storage } from "./storage";
import { openai, speechToText, textToSpeech, ensureCompatibleFormat } from "./replit_integrations/audio/client";
import axios from "axios";
import { type Readable } from "stream";

// Helper to download file from Telegram
async function downloadFile(url: string): Promise<Buffer> {
  const response = await axios({
    url,
    method: "GET",
    responseType: "arraybuffer",
  });
  return Buffer.from(response.data);
}

// Bot setup
export function setupBot(token: string) {
  const bot = new Telegraf(token);

  // Start command
  bot.command("start", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const username = ctx.from.username || ctx.from.first_name;

    let user = await storage.getUserByTelegramId(telegramId);
    if (!user) {
      user = await storage.createUser({
        telegramId,
        username,
        firstName: ctx.from.first_name,
        level: "beginner",
        targetLanguage: "en",
      });
    }

    await ctx.reply(
      `Welcome ${username}! I am your AI Language Practice Partner. 🤖\n\n` +
      `Choose a mode to start practicing:`,
      Markup.keyboard([
        ["🗣 Free Conversation", "🎭 Scenario"],
        ["📝 Correction Mode", "📚 Vocabulary"],
        ["⚙️ Settings", "📊 My Stats"]
      ]).resize()
    );
  });

  // Handle Mode Selection
  bot.hears("🗣 Free Conversation", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (!user) return ctx.reply("Please /start first.");

    // End previous active session
    const activeSession = await storage.getLastActiveSession(user.id);
    if (activeSession) await storage.endSession(activeSession.id);

    // Create new session
    await storage.createSession({
      userId: user.id,
      mode: "free",
      topic: "General",
    });

    await ctx.reply("Starting Free Conversation mode. You can send me voice or text messages! I'll reply in voice.");
  });

  bot.hears("🎭 Scenario", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (!user) return ctx.reply("Please /start first.");

    const activeSession = await storage.getLastActiveSession(user.id);
    if (activeSession) await storage.endSession(activeSession.id);

    await storage.createSession({
      userId: user.id,
      mode: "scenario",
      topic: "Restaurant Ordering", // Default scenario for now
    });

    await ctx.reply("🎭 Scenario Mode: You are at a restaurant. I am the waiter. What would you like to order?");
  });

  bot.hears("📝 Correction Mode", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (!user) return ctx.reply("Please /start first.");

    const activeSession = await storage.getLastActiveSession(user.id);
    if (activeSession) await storage.endSession(activeSession.id);

    await storage.createSession({
      userId: user.id,
      mode: "correction",
      topic: "General",
    });

    await ctx.reply("📝 Correction Mode: Speak freely. I will strictly correct your grammar and pronunciation after every message.");
  });

  bot.hears("📚 Vocabulary", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (!user) return ctx.reply("Please /start first.");

    const activeSession = await storage.getLastActiveSession(user.id);
    if (activeSession) await storage.endSession(activeSession.id);

    await storage.createSession({
      userId: user.id,
      mode: "vocabulary",
      topic: "General",
    });

    await ctx.reply("📚 Vocabulary Mode: I will teach you new words. Let's start with 'Perseverance'. Do you know what it means?");
  });

  bot.hears("⚙️ Settings", async (ctx) => {
     ctx.reply("Settings are coming soon! You will be able to change your target language and difficulty level.");
  });

  // Handle Voice Messages
  bot.on(message("voice"), async (ctx) => {
    try {
      const telegramId = ctx.from.id.toString();
      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) return ctx.reply("Please /start first.");

      let session = await storage.getLastActiveSession(user.id);
      if (!session) {
        // Auto-start free session
        session = await storage.createSession({
          userId: user.id,
          mode: "free",
          topic: "General",
        });
      }

      await ctx.sendChatAction("record_voice");

      // Get file link
      const fileId = ctx.message.voice.file_id;
      const fileLink = await ctx.telegram.getFileLink(fileId);
      
      // Download
      const oggBuffer = await downloadFile(fileLink.href);

      // Convert to WAV (OpenAI Whisper prefers WAV/MP3)
      const { buffer: wavBuffer, format } = await ensureCompatibleFormat(oggBuffer);

      // Transcribe
      const userText = await speechToText(wavBuffer, format);
      
      // Save User Message
      await storage.addMessage({
        sessionId: session.id,
        role: "user",
        content: userText,
        audioUrl: "telegram_voice", // Placeholder, we don't store files permanently yet
      });

      // Generate AI Response
      // We need chat history
      const history = await storage.getSessionMessages(session.id);
      const messages = [
        { role: "system", content: "You are a helpful language tutor. Reply in English. Keep it conversational." },
        ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content || "" })),
        { role: "user", content: userText }
      ];

      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: messages as any,
      });

      const aiText = completion.choices[0].message.content || "I didn't catch that.";

      // Save AI Message
      await storage.addMessage({
        sessionId: session.id,
        role: "assistant",
        content: aiText,
      });

      // Convert to Speech
      const audioBuffer = await textToSpeech(aiText);

      // Send Voice Reply
      await ctx.sendVoice({ source: audioBuffer }, { caption: aiText });

    } catch (e) {
      console.error("Error processing voice:", e);
      ctx.reply("Sorry, I had trouble processing your voice message.");
    }
  });

  // Handle Text Messages
  bot.on(message("text"), async (ctx) => {
    const text = ctx.message.text;
    
    // Ignore commands
    if (text.startsWith("/")) return;

    // Handle menu buttons
    if (["🗣 Free Conversation", "🎭 Scenario", "📝 Correction Mode", "📚 Vocabulary", "⚙️ Settings", "📊 My Stats"].includes(text)) {
      return; // Handled by hears
    }

    try {
      const telegramId = ctx.from.id.toString();
      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) return ctx.reply("Please /start first.");

      let session = await storage.getLastActiveSession(user.id);
      if (!session) {
        session = await storage.createSession({
          userId: user.id,
          mode: "free",
          topic: "General",
        });
      }

      await ctx.sendChatAction("typing");

      // Save User Message
      await storage.addMessage({
        sessionId: session.id,
        role: "user",
        content: text,
      });

      // Generate AI Response
      const history = await storage.getSessionMessages(session.id);
      const messages = [
        { role: "system", content: "You are a helpful language tutor. Reply in English. Keep it conversational." },
        ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content || "" })),
        { role: "user", content: text }
      ];

      const completion = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: messages as any,
      });

      const aiText = completion.choices[0].message.content || "I didn't catch that.";

      // Save AI Message
      await storage.addMessage({
        sessionId: session.id,
        role: "assistant",
        content: aiText,
      });

      await ctx.reply(aiText);

    } catch (e) {
      console.error("Error processing text:", e);
      ctx.reply("Sorry, I had trouble processing your message.");
    }
  });
  
  // Stats
  bot.hears("📊 My Stats", async (ctx) => {
     const telegramId = ctx.from.id.toString();
     const stats = await storage.getUserStats(telegramId);
     await ctx.reply(
       `📊 Your Stats:\n\n` +
       `Total Sessions: ${stats.totalSessions}\n` +
       `Messages Exchanged: ${stats.totalMessages}\n` +
       `Vocabulary Learned: ${stats.vocabularyCount}\n`
     );
  });

  bot.launch(() => {
    console.log("Bot started!");
  });

  // Enable graceful stop
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));

  return bot;
}
