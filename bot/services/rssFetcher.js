import RSSParser from "rss-parser";
import fetch from "node-fetch";
import { getCached, setCached } from "./rssCache.js";
import { logger } from "../utils/logger.js";

const parser = new RSSParser({
  customFetch: async (url) => {
    logger.info(`[FETCH] HTTP GET ${url}`);
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; WhatsAppNewsBot/1.0; +https://example.com)",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
      timeout: 15000,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);

    return res.text();
  },
});

export async function fetchWithFallback(
  categoryKey,
  providers,
  preferredKey = null,
  log = false,
  onFallback = null
) {
  const cached = getCached(categoryKey);
  if (cached) {
    if (log) logger.info(`[CACHE] Cache hit for ${categoryKey}`);
    return cached;
  }

  const keys = Object.keys(providers);
  const ordered = preferredKey
    ? [preferredKey, ...keys.filter((k) => k !== preferredKey)]
    : keys;

  let preferredFailed = false;
  let triedFallback = false;
  
  for (const key of ordered) {
    const provider = providers[key];
    try {
      if (log) logger.info(`[FETCH] Trying ${provider.name}`);
      const rss = await parser.parseURL(provider.url);

      if (!rss.items || rss.items.length === 0) {
        throw new Error("No items returned");
      }

      const result = { provider, items: rss.items };
      setCached(categoryKey, result);
      logger.info(`[SUCCESS] ${provider.name} fetched ${rss.items.length} items`);
      return result;
    } catch (err) {
      logger.warn(`[FAIL] ${provider.name}: ${err.message}`);
      
      // Track if preferred provider failed
      if (key === preferredKey) {
        preferredFailed = true;
      }
      
      // Notify when trying fallback providers (after preferred failed)
      if (onFallback && preferredFailed && key !== preferredKey && !triedFallback) {
        triedFallback = true;
        // Notify about the failed preferred provider
        const preferredProvider = providers[preferredKey];
        if (preferredProvider) {
          await onFallback(preferredProvider.name);
        }
      }
    }
  }

  logger.error(`[ERROR] All providers failed for ${categoryKey}`);
  return null;
}
