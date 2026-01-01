import { resolveCategory, resolveProviderShortcut, resolveGlobalShortcut, getAvailableCategories } from "../utils/shortcuts.js";
import { NewsService } from "../services/newsService.js";
import { feeds } from "../config/feeds.js";
import { logger } from "../utils/logger.js";

/**
 * Group mention handler
 * Bot ONLY responds in groups when mentioned
 */
export class GroupMentionHandler {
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
    
    logger.info(`[FLOW] ${sender} opened news menu (group)`);

    const categories = getAvailableCategories();
    let menu = "📰 *Choose news category:*\n\n";
    
    categories.forEach((cat, idx) => {
      menu += `${idx + 1}. ${cat.label}\n`;
    });
    
    menu += "\n💡 *You can also use:*\n";
    menu += "• Emojis: 🌍 ⚽ 💼 💻 🩺\n";
    menu += "• Shortcuts: `bbc`, `cnn`, `latest`\n";
    menu += "• Text: `international`, `sports`, etc.\n";
    menu += "• Type `help` anytime for full instructions";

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
    const helpText = `📖 *WhatsApp News Bot - Help Guide*\n\n` +
      `*How to Use in Groups:*\n` +
      `1️⃣ Mention the bot: \`@news\` or \`@news help\`\n` +
      `2️⃣ After mentioning, you can continue without mentioning again\n` +
      `3️⃣ Your session expires after 60 seconds of inactivity\n\n` +
      `*Quick Commands (after mention):*\n` +
      `• \`@news\` or \`@news news\` - Show main menu\n` +
      `• \`@news latest\` - Top 3 international headlines (BBC)\n` +
      `• \`@news help\` - Show this help message\n\n` +
      `*Direct Provider Access:*\n` +
      `• \`@news bbc\` - BBC international news\n` +
      `• \`@news cnn\` - CNN international news\n` +
      `• \`@news reuters\` - Reuters world news\n` +
      `• \`@news espn\` - ESPN sports news\n` +
      `• \`@news techcrunch\` - TechCrunch tech news\n` +
      `• \`@news cnbc\` - CNBC business news\n\n` +
      `*Menu Flow (after mentioning):*\n` +
      `1. Mention bot: \`@news\` → Shows category menu\n` +
      `2. Choose category: Type \`1\`, \`🌍\`, or \`international\`\n` +
      `3. Choose provider: Type \`1\`, \`2\`, etc.\n` +
      `4. Get news! 📰\n\n` +
      `*Category Options:*\n` +
      `1. 🌍 International\n` +
      `2. ⚽ Sports\n` +
      `3. 💼 Business\n` +
      `4. 💻 Technology\n` +
      `5. 🩺 Health\n\n` +
      `*Tips:*\n` +
      `• You can use numbers, emojis, or text\n` +
      `• After mentioning once, just type your choice\n` +
      `• Session expires after 60s - mention again to restart\n` +
      `• Only YOUR messages are processed after you mention the bot`;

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

    logger.info(`[FLOW] ${sender} selected category ${category.label} (group)`);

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

    logger.info(`[FLOW] ${sender} chose ${provider.name} (${category.label}) (group)`);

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
   * Main handler for group mentions
   */
  async handle(parsed, msg) {
    const { cleanedText, chatId, sender, isMentionedFinal } = parsed;

    // Initialize chat session
    if (!this.sessions.has(chatId)) {
      this.sessions.set(chatId, new Map());
    }
    const chatSessions = this.sessions.get(chatId);
    const session = chatSessions.get(sender);

    // If empty text after mention, show menu
    if ((!cleanedText || cleanedText === "") && isMentionedFinal) {
      await this.sendNewsMenu(chatId, sender);
      return;
    }

    // If no text and no session, ignore
    if (!cleanedText || cleanedText === "") {
      return;
    }

    // Handle global shortcuts first (including "help")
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
      // Unknown command - show menu or help
      if (cleanedText === "help" || cleanedText.startsWith("help")) {
        await this.sendHelp(chatId);
        return;
      }
      await this.sendNewsMenu(chatId, sender);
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

