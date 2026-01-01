import { feeds } from "../config/feeds.js";

/**
 * Category mapping: supports numbers, emojis, and text
 */
export const categoryMap = {
  // International
  "1": "international",
  "🌍": "international",
  "international": "international",
  "world": "international",
  "global": "international",
  
  // Sports
  "2": "sports",
  "⚽": "sports",
  "sports": "sports",
  "sport": "sports",
  
  // Business
  "3": "business",
  "💼": "business",
  "business": "business",
  "finance": "business",
  "financial": "business",
  
  // Tech
  "4": "tech",
  "💻": "tech",
  "technology": "tech",
  "tech": "tech",
  "technews": "tech",
  
  // Health
  "5": "health",
  "🩺": "health",
  "health": "health",
  "healthcare": "health",
  "medical": "health"
};

/**
 * Provider shortcuts mapping
 * Maps shortcut strings to { categoryKey, providerKey }
 */
export const providerShortcuts = {
  // International providers
  "bbc": { categoryKey: "international", providerKey: "bbc" },
  "cnn": { categoryKey: "international", providerKey: "cnn" },
  "reuters": { categoryKey: "international", providerKey: "reuters" },
  "guardian": { categoryKey: "international", providerKey: "guardian" },
  "aljazeera": { categoryKey: "international", providerKey: "aljazeera" },
  "ap": { categoryKey: "international", providerKey: "ap" },
  
  // Sports providers
  "espn": { categoryKey: "sports", providerKey: "espn" },
  "bbc_sport": { categoryKey: "sports", providerKey: "bbc_sport" },
  "sky_sports": { categoryKey: "sports", providerKey: "sky_sports" },
  
  // Business providers
  "cnbc": { categoryKey: "business", providerKey: "cnbc" },
  "reuters_business": { categoryKey: "business", providerKey: "reuters_business" },
  "bloomberg": { categoryKey: "business", providerKey: "bloomberg" },
  "ft": { categoryKey: "business", providerKey: "ft" },
  "wsj": { categoryKey: "business", providerKey: "wsj" },
  
  // Tech providers
  "techcrunch": { categoryKey: "tech", providerKey: "techcrunch" },
  "the_verge": { categoryKey: "tech", providerKey: "the_verge" },
  "wired": { categoryKey: "tech", providerKey: "wired" },
  "ars_technica": { categoryKey: "tech", providerKey: "ars_technica" },
  "engadget": { categoryKey: "tech", providerKey: "engadget" },
  
  // Health providers
  "cnn_health": { categoryKey: "health", providerKey: "cnn_health" },
  "medical_news": { categoryKey: "health", providerKey: "medical_news" },
  "who": { categoryKey: "health", providerKey: "who" },
  "cdc": { categoryKey: "health", providerKey: "cdc" },
  "nih": { categoryKey: "health", providerKey: "nih" }
};

/**
 * Global shortcuts
 */
export const globalShortcuts = {
  "news": "menu",
  "menu": "menu",
  "help": "help",
  "latest": "latest"
};

/**
 * Resolve category from input
 */
export function resolveCategory(input) {
  return categoryMap[input] || null;
}

/**
 * Resolve provider shortcut
 */
export function resolveProviderShortcut(input) {
  return providerShortcuts[input] || null;
}

/**
 * Resolve global shortcut
 */
export function resolveGlobalShortcut(input) {
  return globalShortcuts[input] || null;
}

/**
 * Get all available categories
 */
export function getAvailableCategories() {
  return Object.keys(feeds).map(key => ({
    key,
    label: feeds[key].label,
    emoji: feeds[key].label.split(" ")[0] // Extract emoji
  }));
}

