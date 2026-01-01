import { useMultiFileAuthState } from "@whiskeysockets/baileys";
import { createSocket } from "./bot/socket.js";
import { setupConnectionHandlers } from "./bot/connection.js";
import { setupMessageHandler } from "./bot/handlers.js";
import { scheduleDailyNews } from "./bot/scheduler.js";
import { feeds } from "./bot/config/feeds.js";
import { logger } from "./bot/utils/logger.js";

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("auth_info");

  const sock = createSocket(state);

  // Save updated credentials automatically
  sock.ev.on("creds.update", saveCreds);

  // Setup connection handlers (reconnects, QR display)
  setupConnectionHandlers(sock, startBot);

  // Setup message handling with per-user rate-limit & digest flow
  setupMessageHandler(sock);

  // Groups to receive daily news
  const groupIds = ["123456789-111@g.us"]; // Replace with your actual groups

  // Schedule daily news at 8AM with verbose logging
  scheduleDailyNews(sock, feeds, groupIds, true);

  logger.info("✅ WhatsApp bot started successfully!");
}

// Start the bot
startBot();
