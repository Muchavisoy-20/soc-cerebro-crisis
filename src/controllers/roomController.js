const roomService = require("../services/roomService");
const logger = require("../config/logger");

function createRoom(req, res) {
  const { difficulty = "normal" } = req.body;
  const valid = ["facil", "normal", "dificil", "pesadilla"];
  if (!valid.includes(difficulty))
    return res
      .status(400)
      .json({ error: `Dificultad inválida. Valores: ${valid.join(", ")}` });

  try {
    const room = roomService.createRoom(difficulty);
    return res.status(201).json({
      message: "✅ Sala creada exitosamente",
      roomId: room.roomId,
      difficulty: room.difficulty,
      instrucciones: {
        paso1: "Conectarse vía Socket.io a http://localhost:3000",
        paso2: `Emitir evento "join-room" con { roomId: "${room.roomId}", role: "monitor" | "tecnico" }`,
        paso3: "Esperar al segundo jugador para iniciar automáticamente",
      },
    });
  } catch (err) {
    logger.error(`createRoom: ${err.message}`);
    return res.status(500).json({ error: "No se pudo crear la sala" });
  }
}

function getRoom(req, res) {
  const room = roomService.getRoom(req.params.id);
  if (!room) return res.status(404).json({ error: "Sala no encontrada" });
  return res.json(room.toPublic());
}

function getAllRooms(req, res) {
  return res.json({
    total: roomService.roomsCount(),
    salas: roomService.getAllRooms(),
  });
}

module.exports = { createRoom, getRoom, getAllRooms };
