# 🛡️ SOC – Cerebro de Crisis
### Sistema de Centro de Operaciones de Seguridad (Multijugador Cooperativo)

> Un sistema en tiempo real donde **Monitor** y **Técnico** colaboran para detener un ciberataque antes del colapso.

---

## 📐 Arquitectura del Sistema

```
┌──────────────────────────────────────────────────────────────┐
│                    CLIENTE (Postman/Frontend)                 │
│    Monitor 🖥️                         Técnico 🔧             │
│    ┌─────────────┐                   ┌─────────────┐         │
│    │ Ve métricas │◄──comunica código─►│ Ejecuta     │         │
│    │ + CÓDIGO    │                   │ acciones    │         │
│    └──────┬──────┘                   └──────┬──────┘         │
└───────────┼──────────────────────────────────┼───────────────┘
            │ Socket.io                        │ Socket.io
┌───────────▼──────────────────────────────────▼───────────────┐
│                    NODE.JS SERVER                             │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │ Express REST │  │ Socket.io    │  │  setInterval()    │  │
│  │ + Swagger    │  │ Handlers     │  │  Ciclo degradación│  │
│  └──────┬───────┘  └──────┬───────┘  └────────┬──────────┘  │
│         └─────────────────┼──────────────────┘              │
│                    ┌──────▼──────┐                           │
│                    │ RoomService │                           │
│                    │ (In-Memory) │                           │
│                    └──────┬──────┘                           │
│                    ┌──────▼──────┐                           │
│                    │ Room Model  │                           │
│                    │ + Códigos   │                           │
│                    └─────────────┘                           │
└──────────────────────────────────────────────────────────────┘
```

### Separación de Responsabilidades

| Capa | Archivo | Responsabilidad |
|------|---------|-----------------|
| **Model** | `models/Room.js` | Estado del juego, lógica de degradación, validación de códigos |
| **Service** | `services/roomService.js` | CRUD de salas, gestión de partidas, store en memoria |
| **Socket** | `sockets/socketHandler.js` | Todos los eventos en tiempo real |
| **Controller** | `controllers/roomController.js` | Lógica HTTP de las rutas REST |
| **Routes** | `routes/roomRoutes.js` | Definición de endpoints + Swagger JSDoc |
| **Config** | `config/swagger.js` | Especificación OpenAPI 3.0 |

---

## 🚀 Instalación y Ejecución

### Prerrequisitos
- Node.js >= 16
- npm >= 8

### Instalación
```bash
git clone <repo>
cd soc-cerebro-crisis
npm install
```

### Ejecución
```bash
# Modo desarrollo (con auto-reload)
npm run dev

# Modo producción
npm start
```

El servidor inicia en: **http://localhost:3000**

---

## 📖 Swagger UI

Documentación interactiva completa disponible en:

```
http://localhost:3000/api-docs
```

### Endpoints documentados:

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/health` | Estado del servidor |
| `POST` | `/api/create-room` | Crear nueva sala de juego |
| `GET` | `/api/room/:id` | Estado público de una sala |
| `GET` | `/api/rooms` | Listar todas las salas |
| `GET` | `/api/actions` | Acciones disponibles del Técnico |
| `GET` | `/api/difficulty` | Configuración de dificultades |

---

## ⚡ Eventos Socket.io

### Flujo completo de conexión:

```
MONITOR                    SERVIDOR                   TÉCNICO
  │                           │                           │
  │──── join-room ───────────►│◄─── join-room ────────────│
  │◄─── joined ───────────────│────► joined ───────────────│
  │◄─── game-start ───────────│────► game-start ────────────│
  │                           │                           │
  │◄─── update-state ─────────│    (cada 1 segundo)       │
  │     (con CÓDIGO)          │────► update-state ──────────│
  │                           │     (sin código)          │
  │   comunica código por voz/chat                        │
  │                           │◄─── action ────────────────│
  │◄─── codigo-rotado ────────│────► action-result ─────────│
  │◄─── update-state ─────────│────► update-state ──────────│
  │                           │                           │
  │◄═══════ game-over ════════│═══════════════════════════│
```

### Eventos del Cliente → Servidor:

#### `join-room`
```json
{
  "roomId": "a1b2c3d4-...",
  "role": "monitor"
}
```
> `role` puede ser: `"monitor"`, `"tecnico"`, o `undefined` (auto-asignar)

#### `action` (solo Técnico)
```json
{
  "roomId": "a1b2c3d4-...",
  "action": "aislar_red",
  "codigo": "SOC-9X2K"
}
```
> Acciones válidas: `aislar_red`, `generar_llave`, `bloquear_puertos`, `reiniciar_servicios`

#### `chat`
```json
{
  "roomId": "a1b2c3d4-...",
  "mensaje": "El código es SOC-9X2K, ejecuta aislar_red!"
}
```

#### `reconnect-room`
```json
{
  "roomId": "a1b2c3d4-...",
  "role": "monitor"
}
```

#### `request-code` (solo Monitor)
```json
{ "roomId": "a1b2c3d4-..." }
```

---

### Eventos del Servidor → Cliente:

#### `joined`
```json
{
  "roomId": "a1b2c3d4-...",
  "role": "monitor",
  "mensaje": "✅ Conectado como 🖥️ Monitor",
  "metricas": { ... }
}
```

#### `game-start`
```json
{
  "mensaje": "🚀 ¡La partida ha comenzado!",
  "difficulty": "normal",
  "duracionCodigo": "30 segundos"
}
```

#### `update-state` (Monitor – datos completos)
```json
{
  "roomId": "...",
  "metricas": {
    "traficoSospechoso": 45.3,
    "ransomware": 28.7,
    "logsCriticos": 4.2,
    "estado": "alerta"
  },
  "codigoActual": "SOC-9X2K",
  "codigoExpiraEn": 1704067230000,
  "logs": [...],
  "turno": 42
}
```

#### `update-state` (Técnico – datos parciales)
```json
{
  "metricas": { "estado": "alerta", ... },
  "alerta": "alerta",
  "turno": 42
}
```

#### `action-result`
```json
{
  "success": true,
  "action": "aislar_red",
  "mensaje": "✅ Aislar Red Comprometida ejecutado con éxito",
  "metricas": { ... }
}
```

#### `game-over`
```json
{
  "resultado": "derrota",
  "metricas": { ... },
  "turnosSupervividos": 87,
  "accionesEjecutadas": 5,
  "mensaje": "💀 El sistema ha colapsado bajo el ataque. GAME OVER."
}
```

---

## 🧪 Guía de Pruebas con Postman

### 1. Crear sala (REST)

```
POST http://localhost:3000/api/create-room
Content-Type: application/json

{ "difficulty": "normal" }
```

Guarda el `roomId` de la respuesta.

### 2. Conectar Monitor (Socket.io en Postman)

1. Nueva pestaña → **Socket.IO**
2. URL: `http://localhost:3000`
3. **Connect**
4. Emitir evento `join-room`:
   ```json
   { "roomId": "TU_ROOM_ID", "role": "monitor" }
   ```
5. Escuchar: `joined`, `update-state`, `game-start`, `game-over`, `codigo-rotado`

### 3. Conectar Técnico (segunda pestaña Socket.IO)

1. Nueva pestaña Socket.IO → mismo URL
2. **Connect**
3. Emitir `join-room`:
   ```json
   { "roomId": "TU_ROOM_ID", "role": "tecnico" }
   ```
4. Escuchar: `joined`, `update-state`, `action-result`, `game-over`

### 4. Simular flujo de juego

**Monitor observa** (en `update-state`) el campo `codigoActual`, por ejemplo: `"SOC-AB3K"`

**Técnico ejecuta** acción con ese código:
```json
// Evento: action
{
  "roomId": "TU_ROOM_ID",
  "action": "bloquear_puertos",
  "codigo": "SOC-AB3K"
}
```

**Resultado exitoso:**
```json
{
  "success": true,
  "mensaje": "✅ Bloquear Puertos/IP ejecutado con éxito"
}
```

**Penalización (código incorrecto):**
```json
{
  "success": false,
  "mensaje": "❌ Código incorrecto – penalización aplicada (1 fallos)"
}
```

---

## 🎮 Niveles de Dificultad

| Nivel | Degradación/seg | Penalización | Long. Código |
|-------|:--------------:|:------------:|:------------:|-
| `facil` | 0.3x | 0.5x | 4 chars |
| `normal` | 0.6x | 1.0x | 6 chars |
| `dificil` | 1.0x | 1.5x | 8 chars |
| `pesadilla` | 1.8x | 2.5x | 8 chars |

---

## 🔧 Acciones del Técnico

| Acción | Efecto Éxito | Penalización Fallo |
|--------|-------------|--------------------//
| `aislar_red` | -25% tráfico, -5% ransom | +15% tráfico |
| `generar_llave` | -30% ransomware | +20% ransomware |
| `bloquear_puertos` | -20% tráfico, -3 logs | +4 logs |
| `reiniciar_servicios` | -10% tráfico, -10% ransom, -5 logs | +10% tráfico, +5% ransom |

---

## 📊 Estados del Sistema

| Estado | Condición | Urgencia |
|--------|-----------|----------|-
| `estable` | max métrica < 45% | 🟢 Normal |
| `alerta` | max métrica ≥ 45% | 🟡 Actuar pronto |
| `crítico` | max métrica ≥ 75% | 🔴 Urgente |
| `colapso` | max métrica ≥ 100% | 💀 GAME OVER |

> **Victoria**: tráfico < 10%, ransomware < 5%, logs < 1

---

## 📁 Estructura del Proyecto

```,
soc-cerebro-crisis/
├── index.js                    # Entry point del servidor
├── package.json
├── README.md
└── src/
    ├── app.js                  # Express + Socket.io setup
    ├── config/
    │   ├── logger.js           # Logger del sistema
    │   └── swagger.js          # Especificación OpenAPI 3.0
    ├── controllers/
    │   └── roomController.js   # Lógica HTTP
    ├── models/
    │   └── Room.js             # Modelo de sala + lógica del juego
    ├── routes/
    │   ├── roomRoutes.js       # Rutas + Swagger JSDoc
    │   └── healthRoutes.js     # Health + info endpoints
    ├── services/
    │   └── roomService.js      # Store en memoria + gestión de partidas
    └── sockets/
        └── socketHandler.js    # Todos los eventos Socket.io
```
