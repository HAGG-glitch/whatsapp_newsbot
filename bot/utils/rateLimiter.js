/**
 * Per-user rate limiter
 * key = `${chatId}_${userId}`
 */
const lastHit = new Map();

/**
 * Check if a user is rate limited
 * @param {string} chatId
 * @param {string} userId
 * @param {number} limitMs
 * @returns {boolean}
 */
export function isRateLimited(chatId, userId, limitMs = 5000) {
  const key = `${chatId}_${userId}`;
  const now = Date.now();
  const last = lastHit.get(key) || 0;

  if (now - last < limitMs) return true;

  lastHit.set(key, now);
  return false;
}

/**
 * Optional: Clear user rate limit
 * @param {string} chatId
 * @param {string} userId
 */
export function clearRateLimit(chatId, userId) {
  lastHit.delete(`${chatId}_${userId}`);
}
