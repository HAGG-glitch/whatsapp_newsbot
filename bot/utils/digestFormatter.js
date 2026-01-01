export function summarize(text = "", max = 140) {
  if (!text) return "";
  return text.length > max ? text.slice(0, max) + "…" : text;
}

export function formatDigest(items, providerName) {
  if (!items || items.length === 0) {
    return `⚠️ No news items available from ${providerName}.`;
  }

  let message = `🗞️ ${providerName} — Today's Headlines\n\n`;

  items.slice(0, 5).forEach((item, i) => {
    const title = item.title || "No title";
    const snippet = summarize(item.contentSnippet || item.content || "", 140);
    const link = item.link || "";

    message += `${i + 1}. ${title}\n`;
    if (snippet) message += `${snippet}\n`;
    if (link) message += `🔗 ${link}\n`;
    message += "\n";
  });

  return message.trim();
}
  