const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
const roomRoutes = require("./routes/roomRoutes");
const healthRoutes = require("./routes/healthRoutes");
const { initSocketHandlers } = require("./sockets/socketHandler");
const logger = require("./config/logger");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

app.use(cors());
app.use(express.json());

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customCss: `.swagger-ui .topbar { background: #0a0e1a; }`,
    customSiteTitle: "SOC – Cerebro de Crisis API",
  }),
);

app.use("/api", roomRoutes);
app.use("/api", healthRoutes);

app.get("/", (req, res) => {
  res.json({
    sistema: "🛡️ SOC – Cerebro de Crisis",
    version: "1.0.0",
    docs: "/api-docs",
    estado: "operativo",
  });
});

initSocketHandlers(io);

app.use((err, req, res, next) => {
  logger.error(`[HTTP Error] ${err.message}`);
  res.status(err.status || 500).json({ error: err.message || "Error interno" });
});

module.exports = { server, io };
