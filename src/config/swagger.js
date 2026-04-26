const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "🛡️ SOC – Cerebro de Crisis API",
      version: "1.0.0",
      description: `
## Sistema SOC – Centro de Operaciones de Seguridad

Dos roles cooperan para detener un ciberataque en tiempo real:
- **Monitor**: Ve métricas completas + código secreto
- **Técnico**: Ejecuta acciones usando el código del Monitor

### Estados del sistema
| Estado | Descripción |
|--------|-------------|
| estable | Amenaza baja |
| alerta  | Acción requerida |
| crítico | Respuesta urgente |
| colapso | GAME OVER |
      `,
    },
    servers: [{ url: "http://localhost:3000", description: "Servidor local" }],
    tags: [
      { name: "Salas", description: "Gestión de salas de juego" },
      { name: "Sistema", description: "Estado del servidor" },
    ],
    components: {
      schemas: {
        Room: {
          type: "object",
          properties: {
            roomId: { type: "string" },
            difficulty: {
              type: "string",
              enum: ["facil", "normal", "dificil", "pesadilla"],
            },
            estado: { type: "string" },
            metricas: {
              type: "object",
              properties: {
                traficoSospechoso: { type: "number" },
                ransomware: { type: "number" },
                logsCriticos: { type: "number" },
                estado: { type: "string" },
              },
            },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: { error: { type: "string" } },
        },
      },
    },
  },
  apis: ["./src/routes/*.js"],
};

module.exports = swaggerJsdoc(options);
