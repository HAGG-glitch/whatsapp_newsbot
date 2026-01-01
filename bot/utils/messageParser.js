/**
 * Robust message parser for WhatsApp messages
 * Handles mentions, text extraction, and normalization
 * 
 * @param {Object} msg - WhatsApp message object from Baileys
 * @param {Object} sock - Baileys socket instance
 * @returns {Object} Parsed message data
 */
export function parseMessage(msg, sock) {
  const chatId = msg.key.remoteJid;
  const sender = chatId.endsWith("@g.us") ? msg.key.participant : chatId;
  const isGroup = chatId.endsWith("@g.us");

  // Get bot's JID
  const myJid = sock.user?.id || "";
  const myNumber = myJid.replace(/@.+$/, "");

  // Extract text from various message types
  let rawText = "";
  
  // Handle extended text messages (with mentions)
  const extended = 
    msg.message?.extendedTextMessage || 
    msg.message?.extendedTextMessaage || // Typo variant
    msg.message?.extendedTextMesssage || // Another typo variant
    {};

  // Extract mentioned JIDs (check multiple locations)
  const mentionedJids = 
    extended.contextInfo?.mentionedJid || 
    msg.message?.extendedTextMessage?.contextInfo?.mentionedJid ||
    [];

  // Handle regular conversation messages
  if (msg.message?.conversation) {
    rawText = msg.message.conversation;
  } else if (extended.text) {
    rawText = extended.text;
  } else if (msg.message?.imageMessage?.caption) {
    // Handle image captions
    rawText = msg.message.imageMessage.caption;
  } else if (msg.message?.videoMessage?.caption) {
    // Handle video captions
    rawText = msg.message.videoMessage.caption;
  } else if (msg.message?.documentMessage?.caption) {
    // Handle document captions
    rawText = msg.message.documentMessage.caption;
  }

  rawText = (rawText || "").trim();
  
  // Check if bot is mentioned (strict metadata check)
  const isMentioned = mentionedJids.length > 0 && mentionedJids.some(jid => {
    const jidNumber = jid.replace(/@.+$/, "");
    return jidNumber === myNumber;
  });

  // Clean text: remove all mentions (@numbers, @JIDs, @names)
  let cleanedText = rawText
    .replace(/@\d+/g, "") // Remove @numbers
    .replace(/@[\w.]+/g, "") // Remove @JIDs
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim()
    .toLowerCase();

  // Fallback mention detection (for better UX when metadata is missing)
  // Check if text contains "@news" (case insensitive) as a fallback
  // Also check if cleanedText contains "news" (user might type "news" after mention)
  const fallbackMention = 
    rawText.toLowerCase().includes("@news") || 
    cleanedText.includes("news");
  
  // Hybrid mention detection: strict metadata OR fallback text detection
  // If bot is mentioned via metadata, always treat as mentioned (even with empty text)
  const isMentionedFinal = isMentioned || fallbackMention;

  return {
    rawText,
    cleanedText,
    isGroup,
    isMentioned, // Original strict mention
    isMentionedFinal, // Hybrid: strict OR fallback
    sender,
    chatId,
    mentionedJids
  };
}

