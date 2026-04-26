const roomService = require("../services/roomService");
const logger = require("../config/logger");
const { ACTIONS } = require("../models/Room");

function initSocketHandlers(io) {
  io.on("connection", (socket) => {
    logger.info(`🔌 Conectado: ${socket.id}`);

    // ── join-room ──────────────────────────────────────
    socket.on("join-room", ({ roomId, role } = {}) => {
      if (!roomId) return socket.emit("error", { message: "roomId requerido" });

      const result = roomService.joinRoom(roomId, socket.id, role);
      if (!result.ok) return socket.emit("error", { message: result.error });

      const { role: assignedRole, room } = result;
      socket.join(roomId);

      socket.emit("joined", {
        roomId,
        role: assignedRole,
        mensaje: `✅ Conectado como ${assignedRole === "monitor" ? "🖥️ Monitor" : "🔧 Técnico"}`,
        metricas:
          assignedRole === "monitor" ? room.toMonitor() : room.toPublic(),
        accionesDisponibles:
          assignedRole === "tecnico"
            ? Object.keys(ACTIONS).map((k) => ({
                key: k,
                label: ACTIONS[k].label,
                description: ACTIONS[k].description,
              }))
            : undefined,
      });

      socket.to(roomId).emit("player-joined", {
        role: assignedRole,
        mensaje: `👤 ${assignedRole} se unió a la sala`,
      });

      if (room.isFull() && room.estado === "esperando") {
        setTimeout(() => {
          roomService.startGame(roomId, io);
          io.to(roomId).emit("game-start", {
            mensaje: "🚀 ¡La partida ha comenzado! Sistema bajo ataque.",
            difficulty: room.difficulty,
          });
        }, 2000);
      }
    });

    // ── action ─────────────────────────────────────────
    socket.on("action", ({ roomId, action, codigo } = {}) => {
      if (!roomId || !action || !codigo)
        return socket.emit("error", {
          message: "Campos requeridos: roomId, action, codigo",
        });

      const result = roomService.executeAction(roomId, action, codigo);
      if (!result.ok)
        return socket.emit("action-result", {
          success: false,
          message: result.error,
        });

      const room = roomService.getRoom(roomId);

      if (result.success) {
        socket.emit("action-result", {
          success: true,
          action,
          mensaje: `✅ ${result.action} ejecutado con éxito`,
          metricas: result.metricas,
        });
        if (room?.jugadores.monitor) {
          io.to(room.jugadores.monitor).emit("update-state", room.toMonitor());
          io.to(room.jugadores.monitor).emit("codigo-rotado", {
            nuevoCodigo: room.codigoActual,
          });
        }
      } else {
        socket.emit("action-result", {
          success: false,
          action,
          mensaje: `❌ Código incorrecto – penalización aplicada`,
          metricas: result.metricas,
          fallosConsecutivos: result.fallosConsecutivos,
        });
        if (room?.jugadores.monitor) {
          io.to(room.jugadores.monitor).emit("penalizacion", {
            accion: action,
            metricas: result.metricas,
          });
        }
      }
    });

    // ── chat ───────────────────────────────────────────
    socket.on("chat", ({ roomId, mensaje } = {}) => {
      const room = roomService.getRoom(roomId);
      if (!room || !mensaje) return;
      const rol =
        room.jugadores.monitor === socket.id
          ? "Monitor"
          : room.jugadores.tecnico === socket.id
            ? "Técnico"
            : "???";
      io.to(roomId).emit("chat", {
        rol,
        mensaje: mensaje.substring(0, 200),
        timestamp: new Date().toISOString(),
      });
    });

    // ── reconnect-room ─────────────────────────────────
    socket.on("reconnect-room", ({ roomId, role } = {}) => {
      if (!roomId || !role)
        return socket.emit("error", { message: "roomId y role requeridos" });
      const result = roomService.reconnect(roomId, socket.id, role);
      if (!result.ok) return socket.emit("error", { message: result.error });
      socket.join(roomId);
      socket.emit("reconnected", {
        roomId,
        role,
        metricas:
          role === "monitor" ? result.room.toMonitor() : result.room.toPublic(),
      });
      socket.to(roomId).emit("player-reconnected", { role });
    });

    // ── request-code (solo Monitor) ────────────────────
    socket.on("request-code", ({ roomId } = {}) => {
      const room = roomService.getRoom(roomId);
      if (!room) return socket.emit("error", { message: "Sala no encontrada" });
      if (room.jugadores.monitor === socket.id)
        socket.emit("update-state", room.toMonitor());
      else
        socket.emit("error", {
          message: "Solo el Monitor puede solicitar el código",
        });
    });

    // ── disconnect ─────────────────────────────────────
    socket.on("disconnect", () => {
      const result = roomService.handleDisconnect(socket.id);
      if (result) {
        io.to(result.roomId).emit("player-disconnected", {
          role: result.role,
          mensaje: `⚡ ${result.role} desconectado – reconexión disponible`,
        });
      }
      logger.info(`🔌 Desconectado: ${socket.id}`);
    });

    socket.on("ping-soc", () =>
      socket.emit("pong-soc", { timestamp: Date.now() }),
    );
  });

  logger.info("⚡ Socket.io handlers inicializados");
}

module.exports = { initSocketHandlers };
