const express = require("express");
const router = express.Router();
const roomService = require("../services/roomService");
const { ACTIONS, DIFFICULTY_CONFIG } = require("../models/Room");

/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Estado del servidor SOC
 *     tags: [Sistema]
 *     responses:
 *       200:
 *         description: Servidor operativo
 */
router.get("/health", (req, res) => {
  res.json({
    status: "OK",
    sistema: "🛡️ SOC – Cerebro de Crisis",
    version: "1.0.0",
    uptime: Math.floor(process.uptime()),
    salasActivas: roomService.roomsCount(),
    memoria: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
    timestamp: new Date().toISOString(),
  });
});

/**
 * @swagger
 * /api/actions:
 *   get:
 *     summary: Acciones disponibles para el Técnico
 *     tags: [Sistema]
 *     responses:
 *       200:
 *         description: Lista de acciones con efectos
 */
router.get("/actions", (req, res) => {
  const acciones = {};
  Object.entries(ACTIONS).forEach(([key, val]) => {
    acciones[key] = {
      label: val.label,
      description: val.description,
      effect: val.effect,
    };
  });
  res.json({ acciones });
});

/**
 * @swagger
 * /api/difficulty:
 *   get:
 *     summary: Configuración de niveles de dificultad
 *     tags: [Sistema]
 *     responses:
 *       200:
 *         description: Configuración por nivel
 */
router.get("/difficulty", (req, res) => {
  res.json({ niveles: DIFFICULTY_CONFIG });
});

module.exports = router;
