/**
 * Logger utility with timestamps
 */
function getTimestamp() {
  return new Date().toISOString();
}

export const logger = {
  info: (...args) => console.log(`[${getTimestamp()}] ℹ️ INFO:`, ...args),
  warn: (...args) => console.log(`[${getTimestamp()}] ⚠️ WARN:`, ...args),
  error: (...args) => console.log(`[${getTimestamp()}] ❌ ERROR:`, ...args),
  debug: (...args) => console.log(`[${getTimestamp()}] 🔍 DEBUG:`, ...args),
};
  