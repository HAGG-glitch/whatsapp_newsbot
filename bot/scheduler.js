/**
 * scheduler.js
 */
import cron from "node-cron";
import { fetchWithFallback } from "./services/rssFetcher.js";
import { formatDigest } from "./utils/digestFormatter.js";
import { logger } from "./utils/logger.js";

export function scheduleDailyNews(sock, feeds, groups, verbose = false) {
  if (!feeds || typeof feeds !== "object") {
    logger.error("[SCHEDULER] Invalid feeds config");
    return;
  }

  if (!Array.isArray(groups) || groups.length === 0) {
    logger.warn("[SCHEDULER] No groups configured");
    return;
  }

  cron.schedule("0 8 * * *", async () => {
    logger.info(
      `[SCHEDULER] ⏰ Running daily digest for ${groups.length} group(s)`
    );

    for (const groupId of groups) {
      logger.info(`[SCHEDULER] Group ${groupId}`);

      for (const categoryKey of Object.keys(feeds)) {
        const category = feeds[categoryKey];
        const providers = category.providers;

        logger.info(
          `[SCHEDULER] Category ${category.label}`
        );

        let result = null;

        for (const providerKey of Object.keys(providers)) {
          const provider = providers[providerKey];

          try {
            logger.info(
              `[FETCH] ${provider.name} (${providerKey})`
            );

            result = await fetchWithFallback(
              categoryKey,
              providers,
              providerKey,
              verbose
            );

            if (result?.items?.length) {
              logger.info(
                `[SUCCESS] ${provider.name} (${result.items.length} items)`
              );
              break;
            }
          } catch (err) {
            logger.warn(
              `[FAIL] ${provider.name} → ${err.message}`
            );
          }
        }

        if (!result?.items?.length) {
          logger.warn(
            `[SCHEDULER] No news for ${category.label}`
          );
          await sock.sendMessage(groupId, {
            text: `⚠️ No ${category.label} news available today.`,
          });
          continue;
        }

        const items = result.items.slice(0, 5);

        logger.info(
          `[SEND] ${items.length} items to ${groupId}`
        );

        await sock.sendMessage(groupId, {
          text: formatDigest(items, result.provider.name),
        });
      }
    }

    logger.info("[SCHEDULER] ✅ Daily job completed");
  });
}
