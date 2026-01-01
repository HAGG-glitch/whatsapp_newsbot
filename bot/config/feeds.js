/**
 * Feeds configuration
 * Structure: { categoryKey: { label, providers: { providerKey: { name, url } } } }
 * 
 * IMPORTANT: Providers must be objects with keys (NOT arrays)
 * This allows direct lookup by provider key (e.g., feeds.international.providers.cnn)
 */
export const feeds = {
  international: {
    label: "🌍 International",
    providers: {
      bbc: { name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
      cnn: { name: "CNN International", url: "https://rss.cnn.com/rss/edition_world.rss" },
      reuters: { name: "Reuters World", url: "https://www.reuters.com/rssFeed/worldNews" },
      guardian: { name: "The Guardian", url: "https://www.theguardian.com/world/rss" },
      aljazeera: { name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
      ap: { name: "Associated Press", url: "https://apnews.com/apf-topnews" }
    }
  },

  sports: {
    label: "⚽ Sports",
    providers: {
      espn: { name: "ESPN", url: "https://www.espn.com/espn/rss/news" },
      bbc_sport: { name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml" },
      sky_sports: { name: "Sky Sports", url: "https://www.skysports.com/rss/12040" },
      espn_fc: { name: "ESPN FC", url: "https://www.espn.com/espn/rss/soccer/news" },
      the_athletic: { name: "The Athletic", url: "https://theathletic.com/rss/" }
    }
  },

  business: {
    label: "💼 Business",
    providers: {
      reuters_business: { name: "Reuters Business", url: "https://www.reuters.com/rssFeed/businessNews" },
      cnbc: { name: "CNBC", url: "https://www.cnbc.com/id/10001147/device/rss/rss.html" },
      bloomberg: { name: "Bloomberg", url: "https://feeds.bloomberg.com/markets/news.rss" },
      ft: { name: "Financial Times", url: "https://www.ft.com/?format=rss" },
      wsj: { name: "Wall Street Journal", url: "https://feeds.a.dj.com/rss/RSSWorldNews.xml" }
    }
  },

  tech: {
    label: "💻 Technology",
    providers: {
      techcrunch: { name: "TechCrunch", url: "https://techcrunch.com/feed/" },
      the_verge: { name: "The Verge", url: "https://www.theverge.com/rss/index.xml" },
      wired: { name: "Wired", url: "https://www.wired.com/feed/rss" },
      ars_technica: { name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index" },
      engadget: { name: "Engadget", url: "https://www.engadget.com/rss.xml" }
    }
  },

  health: {
    label: "🩺 Health",
    providers: {
      cnn_health: { name: "CNN Health", url: "https://rss.cnn.com/rss/edition.rss" },
      medical_news: { name: "Medical News Today", url: "https://www.medicalnewstoday.com/rss/all" },
      who: { name: "WHO News", url: "https://www.who.int/feeds/entity/csr/don/en/rss.xml" },
      cdc: { name: "CDC Updates", url: "https://tools.cdc.gov/api/v2/resources/media/132592.rss" },
      nih: { name: "NIH News", url: "https://www.nih.gov/news-events/news-releases/rss" }
    }
  }
};
