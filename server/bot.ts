import { Telegraf, Markup } from "telegraf";
import { message } from "telegraf/filters";
import { storage } from "./storage";
import { openai, speechToText, textToSpeech, ensureCompatibleFormat } from "./replit_integrations/audio/client";
import axios from "axios";

// Helper to download file from Telegram
async function downloadFile(url: string): Promise<Buffer> {
  const response = await axios({
    url,
    method: "GET",
    responseType: "arraybuffer",
  });
  return Buffer.from(response.data);
}

// Persona & Language Configuration
const PERSONAS = {
  beginner: {
    system_prompt: "You are a patient language tutor for a Beginner student (CEFR A1). Speak slowly and clearly. Use very simple vocabulary and short sentences. Correct every mistake gently. Focus on basic greetings, numbers, and daily objects.",
    voice_speed: 0.9,
  },
  intermediate: {
    system_prompt: "You are a conversational partner for an Intermediate student (CEFR B1). Speak at a natural but clear pace. Use varied vocabulary. Correct only major grammatical errors that affect meaning. Discuss hobbies, work, and travel.",
    voice_speed: 1.0,
  },
  advanced: {
    system_prompt: "You are a sophisticated language partner for an Advanced student (CEFR C1). Speak at a fast, native pace. Use idioms, complex sentence structures, and slang. Be strict with grammar and nuance. Discuss abstract ideas, news, and culture.",
    voice_speed: 1.1,
  }
};

const LANGUAGES = {
  en: { name: "English", voice: "alloy", code: "en" },
  de: { name: "German", voice: "onyx", code: "de" }, // Onyx sounds a bit deeper/serious, good for German context maybe, or just distinct.
};

// Bot setup
export function setupBot(token: string) {
  const bot = new Telegraf(token);
  const WEB_APP_URL = `https://${process.env.REPLIT_DEV_DOMAIN}/quiz`;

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
      `Current Settings: ${LANGUAGES[user.targetLanguage as keyof typeof LANGUAGES]?.name || "English"} | ${user.level}\n` +
      `Choose a mode to start practicing:`,
      Markup.keyboard([
        ["🗣 Free Conversation", "🎭 Scenario"],
        ["📝 Correction Mode", "📚 Vocabulary"],
        ["🇩🇪/🇺🇸 Change Language", "📶 Change Level"],
        [Markup.button.webApp("🧠 Take a Quiz", WEB_APP_URL)],
        ["📊 My Stats"]
      ]).resize()
    );
  });

  // Change Language
  bot.hears("🇩🇪/🇺🇸 Change Language", async (ctx) => {
    await ctx.reply("Choose your target language:", Markup.inlineKeyboard([
      Markup.button.callback("🇺🇸 English", "set_lang_en"),
      Markup.button.callback("🇩🇪 German", "set_lang_de")
    ]));
  });

  bot.action("set_lang_en", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (user) await storage.updateUser(user.id, { targetLanguage: "en" });
    await ctx.reply("Language set to English 🇺🇸");
  });

  bot.action("set_lang_de", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (user) await storage.updateUser(user.id, { targetLanguage: "de" });
    await ctx.reply("Language set to German 🇩🇪");
  });

  // Change Level
  bot.hears("📶 Change Level", async (ctx) => {
    await ctx.reply("Choose your proficiency level:", Markup.inlineKeyboard([
      Markup.button.callback("🟢 Beginner", "set_level_beginner"),
      Markup.button.callback("🟡 Intermediate", "set_level_intermediate"),
      Markup.button.callback("🔴 Advanced", "set_level_advanced")
    ]));
  });

  bot.action("set_level_beginner", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (user) await storage.updateUser(user.id, { level: "beginner" });
    await ctx.reply("Level set to Beginner 🟢. I will speak slowly and simply.");
  });

  bot.action("set_level_intermediate", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (user) await storage.updateUser(user.id, { level: "intermediate" });
    await ctx.reply("Level set to Intermediate 🟡. We will have natural conversations.");
  });

  bot.action("set_level_advanced", async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    if (user) await storage.updateUser(user.id, { level: "advanced" });
    await ctx.reply("Level set to Advanced 🔴. Prepare for complex topics!");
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

    const langName = LANGUAGES[user.targetLanguage as keyof typeof LANGUAGES]?.name || "English";
    await ctx.reply(`Starting Free Conversation mode in ${langName}. You can send me voice or text messages! I'll reply in voice.`);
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
        audioUrl: "telegram_voice",
      });

      // --- AI LOGIC WITH PERSONA ---
      const langCode = user.targetLanguage || "en";
      const level = user.level || "beginner";
      const personaConfig = PERSONAS[level as keyof typeof PERSONAS] || PERSONAS.beginner;
      const langConfig = LANGUAGES[langCode as keyof typeof LANGUAGES] || LANGUAGES.en;

      const systemPrompt = `${personaConfig.system_prompt} The target language is ${langConfig.name}. ONLY speak in ${langConfig.name} unless asked otherwise.`;

      // Get conversation history
      const history = await storage.getSessionMessages(session.id);
      const messages = [
        { role: "system", content: systemPrompt },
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
      const audioBuffer = await textToSpeech(aiText, langConfig.voice as any);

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
    if (["🗣 Free Conversation", "🎭 Scenario", "📝 Correction Mode", "📚 Vocabulary", "⚙️ Settings", "📊 My Stats", "🇩🇪/🇺🇸 Change Language", "📶 Change Level"].includes(text)) {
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

      // --- AI LOGIC WITH PERSONA ---
      const langCode = user.targetLanguage || "en";
      const level = user.level || "beginner";
      const personaConfig = PERSONAS[level as keyof typeof PERSONAS] || PERSONAS.beginner;
      const langConfig = LANGUAGES[langCode as keyof typeof LANGUAGES] || LANGUAGES.en;

      const systemPrompt = `${personaConfig.system_prompt} The target language is ${langConfig.name}. ONLY speak in ${langConfig.name} unless asked otherwise.`;

      const history = await storage.getSessionMessages(session.id);
      const messages = [
        { role: "system", content: systemPrompt },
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
     const user = await storage.getUserByTelegramId(telegramId);
     await ctx.reply(
       `📊 Your Stats (${user?.targetLanguage === 'de' ? '🇩🇪' : '🇺🇸'} - ${user?.level}):\n\n` +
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
