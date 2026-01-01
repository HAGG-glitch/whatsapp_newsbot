import { parseMessage } from "./utils/messageParser.js";
import { PrivateHandler } from "./handlers/privateHandler.js";
import { GroupMentionHandler } from "./handlers/groupMentionHandler.js";
import { logger } from "./utils/logger.js";

/**
 * Main message handler setup
 * Routes messages to appropriate handlers based on chat type
 */
export function setupMessageHandler(sock) {
  // Session management: chatId → Map<sender, session>
  const sessions = new Map();
  
  // User state: sender → { loading: boolean }
  const userState = new Map();

  // Initialize handlers
  const privateHandler = new PrivateHandler(sock, sessions, userState);
  const groupHandler = new GroupMentionHandler(sock, sessions, userState);

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    
    // Ignore own messages
    if (!msg?.message || msg.key.fromMe) return;

    const chatId = msg.key.remoteJid;
    const isGroup = chatId.endsWith("@g.us");

    // Parse message
    let parsed;
    try {
      parsed = parseMessage(msg, sock);
    } catch (err) {
      logger.error(`[PARSER ERROR] ${err.message}`);
      return;
    }

    const { cleanedText, rawText, isGroup: parsedIsGroup, isMentioned, isMentionedFinal, sender, mentionedJids } = parsed;

    logger.info(
      `[MSG] From ${sender} in ${chatId} (group: ${isGroup}, mentioned: ${isMentioned}, final: ${isMentionedFinal}, rawText: "${rawText}", cleanedText: "${cleanedText}", mentionedJids: ${mentionedJids?.length || 0})`
    );

    // Group message handling
    if (isGroup) {
      // Check if user has an active session (allows follow-up messages without mention)
      const chatSessions = sessions.get(chatId);
      const hasActiveSession = chatSessions?.has(sender);
      
      // Only respond if:
      // 1. Bot is mentioned (strict OR fallback), OR
      // 2. User has an active session (follow-up messages from the same user)
      if (!isMentionedFinal && !hasActiveSession) {
        logger.debug(`[IGNORE] Group message without mention from ${sender} (no active session)`);
        return;
      }

      // If bot is mentioned, ensure session exists for this user
      if (isMentionedFinal && !hasActiveSession) {
        // Initialize session map if needed
        if (!sessions.has(chatId)) {
          sessions.set(chatId, new Map());
        }
        // Create a session entry (will be properly initialized in handler)
        sessions.get(chatId).set(sender, { step: "category", timestamp: Date.now() });
        logger.info(`[SESSION] Created session for ${sender} after mention`);
      }

      // Handle group mention or session continuation
      try {
        await groupHandler.handle(parsed, msg);
      } catch (err) {
        logger.error(`[GROUP HANDLER ERROR] ${err.message}`);
        await sock.sendMessage(chatId, { 
          text: "❌ An error occurred. Please try again." 
        });
      }
      return;
    }

    // Private chat handling
    try {
      await privateHandler.handle(parsed, msg);
    } catch (err) {
      logger.error(`[PRIVATE HANDLER ERROR] ${err.message}`);
      await sock.sendMessage(chatId, { 
        text: "❌ An error occurred. Please try again." 
      });
    }
  });
}
