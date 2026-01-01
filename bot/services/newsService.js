import { fetchWithFallback } from "./rssFetcher.js";
import { formatDigest } from "../utils/digestFormatter.js";
import { logger } from "../utils/logger.js";
import { feeds } from "../config/feeds.js";

/**
 * Enhanced news service with improved fallback UX
 */
export class NewsService {
  /**
   * Fetch news with fallback and user notifications
   * @param {string} categoryKey - Category to fetch
   * @param {string} providerKey - Preferred provider (optional)
   * @param {Function} sendMessage - Function to send WhatsApp messages
   * @param {string} chatId - Chat ID to send messages to
   * @returns {Promise<Object|null>} News result or null
   */
  static async fetchNews(categoryKey, providerKey, sendMessage, chatId) {
    const category = feeds[categoryKey];
    if (!category) {
      logger.error(`[NEWS] Invalid category: ${categoryKey}`);
      return null;
    }

    const providers = category.providers;
    if (!providers || Object.keys(providers).length === 0) {
      logger.error(`[NEWS] No providers for category: ${categoryKey}`);
      await sendMessage(chatId, { text: "❌ No providers available for this category." });
      return null;
    }

    // Track fallback notifications
    let fallbackUsed = false;
    let failedProvider = null;

    const fallbackNotify = async (failedProviderName) => {
      failedProvider = failedProviderName;
      fallbackUsed = true;
      const fallbackMsg = `⚠️ ${failedProviderName} is currently unavailable.\n🔄 Switching to BBC as fallback...`;
      logger.warn(`[FALLBACK] ${failedProviderName} failed, switching to fallback`);
      await sendMessage(chatId, { text: fallbackMsg });
    };

    // Show loading message
    const preferredProvider = providerKey ? providers[providerKey] : null;
    const providerName = preferredProvider?.name || category.label;
    await sendMessage(chatId, { text: `🔍 Fetching ${category.label} news from ${providerName}…` });

    // Fetch with fallback
    let result;
    try {
      result = await fetchWithFallback(
        categoryKey,
        providers,
        providerKey,
        true,
        fallbackNotify
      );
    } catch (err) {
      logger.error(`[FETCH ERROR] ${err.message}`);
      await sendMessage(chatId, { 
        text: `❌ Failed to fetch news. Please try again later.` 
      });
      return null;
    }

    if (!result?.items?.length) {
      logger.warn(`[FAIL] No items fetched for ${categoryKey}`);
      await sendMessage(chatId, { 
        text: `❌ No ${category.label} news available at this time.` 
      });
      return null;
    }

    // Format result with fallback indicator
    const providerLabel = fallbackUsed 
      ? `${result.provider.name} – Fallback`
      : result.provider.name;

    // Filter today's news or get recent items
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayItems = result.items.filter((item) => {
      const d = new Date(item.pubDate || item.isoDate || "");
      if (isNaN(d)) return false;
      d.setHours(0, 0, 0, 0);
      return d.getTime() === today.getTime();
    });

    const itemsToSend = todayItems.length > 0 ? todayItems : result.items.slice(0, 3);
    logger.info(`[SEND] Sending ${itemsToSend.length} items to ${chatId}`);

    // Format message with fallback indicator
    let message = formatDigest(itemsToSend, providerLabel);
    if (fallbackUsed) {
      message = `📰 ${category.label} (${providerLabel})\n\n${message}`;
    }
    if (todayItems.length === 0) {
      message += "\n\n⚠️ Showing recent items (no news from today)";
    }

    return {
      items: itemsToSend,
      provider: result.provider,
      fallbackUsed,
      message
    };
  }

  /**
   * Get latest headlines (top 3 international from BBC)
   */
  static async getLatestHeadlines(sendMessage, chatId) {
    return await this.fetchNews("international", "bbc", sendMessage, chatId);
  }
}

