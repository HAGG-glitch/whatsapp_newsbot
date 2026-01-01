import { fetchWithFallback } from "./bot/services/rssFetcher.js";
import { feeds } from "./bot/config/feeds.js";

const result = await fetchWithFallback(
  "international",
  feeds.international.providers,
  "cnn",
  true
);

console.log("RESULT:", result?.items?.length);
