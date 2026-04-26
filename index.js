const { server } = require("./src/app");
const logger = require("./src/config/logger");

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  logger.info(
    `🛡️  SOC – Cerebro de Crisis corriendo en http://localhost:${PORT}`,
  );
  logger.info(`📖 Swagger UI disponible en http://localhost:${PORT}/api-docs`);
  logger.info(`⚡ Socket.io listo para conexiones`);
});
