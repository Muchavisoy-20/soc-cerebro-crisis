const { v4: uuidv4 } = require("uuid");
const { Room } = require("../models/Room");
const logger = require("../config/logger");

const rooms = new Map();
const socketRoomIndex = new Map();

function createRoom(difficulty = "normal") {
  const roomId = uuidv4();
  const room = new Room(roomId, difficulty);
  rooms.set(roomId, room);
  logger.info(`Sala creada: ${roomId} [${difficulty}]`);
  return room;
}

function getRoom(roomId) {
  return rooms.get(roomId) || null;
}

function getAllRooms() {
  return Array.from(rooms.values()).map((r) => r.toPublic());
}

function joinRoom(roomId, socketId, roleSolicited) {
  const room = getRoom(roomId);
  if (!room) return { ok: false, error: "Sala no encontrada" };
  if (room.estado === "game-over")
    return { ok: false, error: "Partida terminada" };

  let assignedRole = roleSolicited;

  if (roleSolicited === "monitor") {
    if (room.jugadores.monitor && room.jugadores.monitor !== socketId)
      return { ok: false, error: "Rol Monitor ya ocupado" };
    room.jugadores.monitor = socketId;
  } else if (roleSolicited === "tecnico") {
    if (room.jugadores.tecnico && room.jugadores.tecnico !== socketId)
      return { ok: false, error: "Rol Técnico ya ocupado" };
    room.jugadores.tecnico = socketId;
  } else {
    if (!room.jugadores.monitor) {
      room.jugadores.monitor = socketId;
      assignedRole = "monitor";
    } else if (!room.jugadores.tecnico) {
      room.jugadores.tecnico = socketId;
      assignedRole = "tecnico";
    } else return { ok: false, error: "Sala llena" };
  }

  socketRoomIndex.set(socketId, { roomId, role: assignedRole });
  room.addLog("info", `👤 ${assignedRole} conectado`);
  logger.soc(roomId, `${socketId} unido como [${assignedRole}]`);
  return { ok: true, role: assignedRole, room };
}

function startGame(roomId, io) {
  const room = getRoom(roomId);
  if (!room || room.estado === "en-juego" || !room.isFull()) return;

  room.estado = "en-juego";
  room.addLog("sistema", "🚀 Partida iniciada");
  logger.soc(roomId, "Partida iniciada");

  room.intervalId = setInterval(() => {
    room.degrade();

    if (room.jugadores.monitor)
      io.to(room.jugadores.monitor).emit("update-state", room.toMonitor());
    if (room.jugadores.tecnico)
      io.to(room.jugadores.tecnico).emit("update-state", {
        ...room.toPublic(),
        turno: room.turno,
      });

    if (room.isGameOver()) {
      clearInterval(room.intervalId);
      room.estado = "game-over";
      room.addLog("sistema", "💀 SISTEMA COLAPSADO");
      logger.soc(roomId, "GAME OVER");
      io.to(roomId).emit("game-over", {
        resultado: "derrota",
        metricas: room.metricas,
        turnosSupervividos: room.turno,
        accionesEjecutadas: room.accionesEjecutadas,
        mensaje: "💀 El sistema colapsó. GAME OVER.",
      });
      return;
    }

    if (room.isVictoria()) {
      clearInterval(room.intervalId);
      room.estado = "victoria";
      logger.soc(roomId, "VICTORIA");
      io.to(roomId).emit("game-over", {
        resultado: "victoria",
        metricas: room.metricas,
        turnosSupervividos: room.turno,
        accionesEjecutadas: room.accionesEjecutadas,
        mensaje: "🏆 ¡Ataque neutralizado! Victoria.",
      });
    }
  }, 1000);
}

function handleDisconnect(socketId) {
  const info = socketRoomIndex.get(socketId);
  if (!info) return null;
  const { roomId, role } = info;
  const room = getRoom(roomId);
  if (room) {
    if (role === "monitor") room.jugadores.monitor = null;
    if (role === "tecnico") room.jugadores.tecnico = null;
    room.addLog("alerta", `⚡ ${role} desconectado`);
  }
  socketRoomIndex.delete(socketId);
  return { roomId, role, room };
}

function reconnect(roomId, socketId, role) {
  return joinRoom(roomId, socketId, role);
}

function executeAction(roomId, actionKey, codigo) {
  const room = getRoom(roomId);
  if (!room) return { ok: false, error: "Sala no encontrada" };
  if (room.estado !== "en-juego")
    return { ok: false, error: "Partida no activa" };
  return { ok: true, ...room.executeAction(actionKey, codigo) };
}

module.exports = {
  createRoom,
  getRoom,
  getAllRooms,
  joinRoom,
  startGame,
  handleDisconnect,
  reconnect,
  executeAction,
  roomsCount: () => rooms.size,
};
