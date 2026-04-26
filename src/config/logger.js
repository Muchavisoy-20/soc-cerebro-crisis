const timestamp = () =>
  new Date().toISOString().replace("T", " ").substring(0, 19);

const logger = {
  info: (msg) => console.log(`[${timestamp()}] ✅ INFO  ${msg}`),
  warn: (msg) => console.log(`[${timestamp()}] ⚠️  WARN  ${msg}`),
  error: (msg) => console.error(`[${timestamp()}] ❌ ERROR ${msg}`),
  debug: (msg) => console.log(`[${timestamp()}] 🔍 DEBUG ${msg}`),
  soc: (roomId, msg) =>
    console.log(`[${timestamp()}] 🛡️  SOC [${roomId}] ${msg}`),
};

module.exports = logger;
