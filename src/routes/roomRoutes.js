const express = require("express");
const router = express.Router();
const {
  createRoom,
  getRoom,
  getAllRooms,
} = require("../controllers/roomController");

/**
 * @swagger
 * /api/create-room:
 *   post:
 *     summary: Crear una nueva sala de juego
 *     tags: [Salas]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               difficulty:
 *                 type: string
 *                 enum: [facil, normal, dificil, pesadilla]
 *                 default: normal
 *           example:
 *             difficulty: normal
 *     responses:
 *       201:
 *         description: Sala creada exitosamente
 *       400:
 *         description: Dificultad inválida
 */
router.post("/create-room", createRoom);

/**
 * @swagger
 * /api/room/{id}:
 *   get:
 *     summary: Estado de una sala
 *     tags: [Salas]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Estado de la sala
 *       404:
 *         description: Sala no encontrada
 */
router.get("/room/:id", getRoom);

/**
 * @swagger
 * /api/rooms:
 *   get:
 *     summary: Listar todas las salas activas
 *     tags: [Salas]
 *     responses:
 *       200:
 *         description: Lista de salas
 */
router.get("/rooms", getAllRooms);

module.exports = router;
