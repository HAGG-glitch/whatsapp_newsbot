import { resolveCategory, resolveProviderShortcut, resolveGlobalShortcut, getAvailableCategories } from "../utils/shortcuts.js";
import { NewsService } from "../services/newsService.js";
import { feeds } from "../config/feeds.js";
import { logger } from "../utils/logger.js";

/**
 * Private chat handler
 * Handles direct messages between user and bot
 */
export class PrivateHandler {
  constructor(sock, sessions, userState) {
    this.sock = sock;
    this.sessions = sessions;
    this.userState = userState;
  }

  /**
   * Send news menu
   */
  async sendNewsMenu(chatId, sender) {
    const chatSessions = this.sessions.get(chatId) || new Map();
    chatSessions.set(sender, { step: "category", timestamp: Date.now() });
    this.sessions.set(chatId, chatSessions);
    
    logger.info(`[FLOW] ${sender} opened news menu`);

    const categories = getAvailableCategories();
    let menu = "📰 *Choose news category:*\n\n";
    
    categories.forEach((cat, idx) => {
      menu += `${idx + 1}. ${cat.label}\n`;
    });
    
    menu += "\n💡 *You can also use:*\n";
    menu += "• Emojis: 🌍 ⚽ 💼 💻 🩺\n";
    menu += "• Shortcuts: `bbc`, `cnn`, `latest`, `help`\n";
    menu += "• Text: `international`, `sports`, etc.";

    await this.sock.sendMessage(chatId, { text: menu });

    // Auto-expire session after 60s
    setTimeout(() => {
      const session = chatSessions.get(sender);
      if (session && Date.now() - session.timestamp > 60000) {
        chatSessions.delete(sender);
        logger.info(`[SESSION] Expired for ${sender}`);
      }
    }, 60000);
  }

  /**
   * Send help message
   */
  async sendHelp(chatId) {
    const helpText = `📖 *WhatsApp News Bot Help*\n\n` +
      `*Global Shortcuts:*\n` +
      `• \`news\` - Show main menu\n` +
      `• \`latest\` - Top 3 international headlines (BBC)\n` +
      `• \`help\` - Show this help\n\n` +
      `*Category Shortcuts:*\n` +
      `• Numbers: \`1\`, \`2\`, \`3\`, \`4\`, \`5\`\n` +
      `• Emojis: 🌍 ⚽ 💼 💻 🩺\n` +
      `• Text: \`international\`, \`sports\`, etc.\n\n` +
      `*Provider Shortcuts:*\n` +
      `• \`bbc\`, \`cnn\`, \`reuters\`, \`guardian\`\n` +
      `• \`espn\`, \`cnbc\`, \`techcrunch\`, etc.\n\n` +
      `*Examples:*\n` +
      `• \`news\` → opens menu\n` +
      `• \`bbc\` → BBC international news\n` +
      `• \`latest\` → top 3 headlines\n` +
      `• \`🌍\` → international category menu`;

    await this.sock.sendMessage(chatId, { text: helpText });
  }

  /**
   * Handle global shortcuts
   */
  async handleGlobalShortcut(cleanedText, chatId, sender) {
    const shortcut = resolveGlobalShortcut(cleanedText);
    
    if (shortcut === "menu") {
      await this.sendNewsMenu(chatId, sender);
      return true;
    }
    
    if (shortcut === "help") {
      await this.sendHelp(chatId);
      return true;
    }
    
    if (shortcut === "latest") {
      // Check lock
      if (this.userState.get(sender)?.loading) {
        await this.sock.sendMessage(chatId, { text: "⏳ Still fetching news, please wait…" });
        return true;
      }

      this.userState.set(sender, { loading: true });
      logger.info(`[LOCK] Enabled for ${sender} (latest)`);

      try {
        const result = await NewsService.getLatestHeadlines(
          (id, msg) => this.sock.sendMessage(id, msg),
          chatId
        );

        if (result?.message) {
          await this.sock.sendMessage(chatId, { text: result.message });
        }
      } catch (err) {
        logger.error(`[ERROR] Latest headlines: ${err.message}`);
        await this.sock.sendMessage(chatId, { text: "❌ Failed to fetch latest headlines." });
      } finally {
        this.userState.delete(sender);
        logger.info(`[LOCK] Released for ${sender}`);
      }
      return true;
    }

    return false;
  }

  /**
   * Handle provider shortcut
   */
  async handleProviderShortcut(cleanedText, chatId, sender) {
    const shortcut = resolveProviderShortcut(cleanedText);
    if (!shortcut) return false;

    // Check lock
    if (this.userState.get(sender)?.loading) {
      await this.sock.sendMessage(chatId, { text: "⏳ Still fetching news, please wait…" });
      return true;
    }

    this.userState.set(sender, { loading: true });
    logger.info(`[LOCK] Enabled for ${sender} (${cleanedText})`);

    try {
      const result = await NewsService.fetchNews(
        shortcut.categoryKey,
        shortcut.providerKey,
        (id, msg) => this.sock.sendMessage(id, msg),
        chatId
      );

      if (result?.message) {
        await this.sock.sendMessage(chatId, { text: result.message });
      }
    } catch (err) {
      logger.error(`[ERROR] Provider shortcut: ${err.message}`);
      await this.sock.sendMessage(chatId, { text: "❌ Failed to fetch news." });
    } finally {
      this.userState.delete(sender);
      logger.info(`[LOCK] Released for ${sender}`);
    }

    return true;
  }

  /**
   * Handle category selection
   */
  async handleCategorySelection(cleanedText, chatId, sender) {
    const categoryKey = resolveCategory(cleanedText);
    if (!categoryKey) return false;

    const category = feeds[categoryKey];
    if (!category?.providers || Object.keys(category.providers).length === 0) {
      logger.error(`[ERROR] Invalid or empty category: ${categoryKey}`);
      await this.sock.sendMessage(chatId, { text: "❌ No providers available for this category." });
      return true;
    }

    logger.info(`[FLOW] ${sender} selected category ${category.label}`);

    const chatSessions = this.sessions.get(chatId) || new Map();
    let menu = `🗞️ *Choose source for ${category.label}:*\n\n`;
    const providerMap = {};

    Object.entries(category.providers).forEach(([key, provider], idx) => {
      const num = String(idx + 1);
      menu += `${num}. ${provider.name}\n`;
      providerMap[num] = key;
    });

    chatSessions.set(sender, { 
      step: "provider", 
      category: categoryKey, 
      providerMap,
      timestamp: Date.now()
    });
    this.sessions.set(chatId, chatSessions);

    await this.sock.sendMessage(chatId, { text: menu });
    return true;
  }

  /**
   * Handle provider selection
   */
  async handleProviderSelection(cleanedText, chatId, sender, session) {
    if (session.step !== "provider") return false;

    const providerKey = session.providerMap[cleanedText];
    if (!providerKey) return false;

    const categoryKey = session.category;
    const category = feeds[categoryKey];
    const provider = category.providers[providerKey];

    logger.info(`[FLOW] ${sender} chose ${provider.name} (${category.label})`);

    // Check lock
    if (this.userState.get(sender)?.loading) {
      await this.sock.sendMessage(chatId, { text: "⏳ Still fetching news, please wait…" });
      return true;
    }

    this.userState.set(sender, { loading: true });
    logger.info(`[LOCK] Enabled for ${sender}`);

    const chatSessions = this.sessions.get(chatId);
    chatSessions.delete(sender);

    try {
      const result = await NewsService.fetchNews(
        categoryKey,
        providerKey,
        (id, msg) => this.sock.sendMessage(id, msg),
        chatId
      );

      if (result?.message) {
        await this.sock.sendMessage(chatId, { text: result.message });
      }
    } catch (err) {
      logger.error(`[ERROR] Provider selection: ${err.message}`);
      await this.sock.sendMessage(chatId, { text: "❌ Failed to fetch news." });
    } finally {
      this.userState.delete(sender);
      logger.info(`[LOCK] Released for ${sender}`);
    }

    return true;
  }

  /**
   * Main handler for private messages
   */
  async handle(parsed, msg) {
    const { cleanedText, chatId, sender } = parsed;

    // Initialize chat session
    if (!this.sessions.has(chatId)) {
      this.sessions.set(chatId, new Map());
    }
    const chatSessions = this.sessions.get(chatId);
    const session = chatSessions.get(sender);

    // Handle global shortcuts first
    if (await this.handleGlobalShortcut(cleanedText, chatId, sender)) {
      return;
    }

    // Handle provider shortcuts
    if (await this.handleProviderShortcut(cleanedText, chatId, sender)) {
      return;
    }

    // If no session, try category selection
    if (!session) {
      if (await this.handleCategorySelection(cleanedText, chatId, sender)) {
        return;
      }
      // Unknown command
      return;
    }

    // Handle category selection in menu flow
    if (session.step === "category") {
      if (await this.handleCategorySelection(cleanedText, chatId, sender)) {
        return;
      }
    }

    // Handle provider selection
    if (await this.handleProviderSelection(cleanedText, chatId, sender, session)) {
      return;
    }
  }
}

