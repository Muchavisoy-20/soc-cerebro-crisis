const DIFFICULTY_CONFIG = {
  facil: { degradRate: 0.3, penaltyMult: 0.5, codeLength: 4 },
  normal: { degradRate: 0.6, penaltyMult: 1.0, codeLength: 6 },
  dificil: { degradRate: 1.0, penaltyMult: 1.5, codeLength: 8 },
  pesadilla: { degradRate: 1.8, penaltyMult: 2.5, codeLength: 8 },
};

const ACTIONS = {
  aislar_red: {
    label: "Aislar Red Comprometida",
    effect: { traficoSospechoso: -25, ransomware: -5 },
    penalty: { traficoSospechoso: +15 },
    description: "Aísla el segmento de red comprometido",
  },
  generar_llave: {
    label: "Generar Llave de Desencriptación",
    effect: { ransomware: -30 },
    penalty: { ransomware: +20 },
    description: "Genera la llave para recuperar archivos cifrados",
  },
  bloquear_puertos: {
    label: "Bloquear Puertos/IP",
    effect: { traficoSospechoso: -20, logsCriticos: -3 },
    penalty: { logsCriticos: +4 },
    description: "Bloquea puertos e IPs maliciosas",
  },
  reiniciar_servicios: {
    label: "Reiniciar Servicios Críticos",
    effect: { logsCriticos: -5, traficoSospechoso: -10, ransomware: -10 },
    penalty: { traficoSospechoso: +10, ransomware: +5 },
    description: "Reinicia servicios comprometidos al estado limpio",
  },
};

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateCode(length = 6) {
  let code = "SOC-";
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function computeEstado(m) {
  const max = Math.max(m.traficoSospechoso, m.ransomware, m.logsCriticos * 5);
  if (max >= 100) return "colapso";
  if (max >= 75) return "crítico";
  if (max >= 45) return "alerta";
  return "estable";
}

function clamp(v, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

class Room {
  constructor(roomId, difficulty = "normal") {
    const config = DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.normal;
    this.roomId = roomId;
    this.difficulty = difficulty;
    this.config = config;
    this.estado = "esperando";
    this.createdAt = new Date().toISOString();

    this.jugadores = { monitor: null, tecnico: null };

    this.metricas = {
      traficoSospechoso: 20,
      ransomware: 10,
      logsCriticos: 2,
      estado: "estable",
    };

    this.codigoActual = generateCode(config.codeLength);
    this.codigoExpiraEn = Date.now() + 30_000;
    this.intervalId = null;
    this.logs = [];
    this.turno = 0;
    this.accionesEjecutadas = 0;
    this.fallosConsecutivos = 0;
  }

  addLog(tipo, mensaje) {
    const entry = {
      tipo,
      mensaje,
      timestamp: new Date().toISOString(),
      turno: this.turno,
    };
    this.logs.unshift(entry);
    if (this.logs.length > 100) this.logs.pop();
    return entry;
  }

  rotateCodigo() {
    this.codigoActual = generateCode(this.config.codeLength);
    this.codigoExpiraEn = Date.now() + 30_000;
    this.addLog("sistema", `🔑 Nuevo código: ${this.codigoActual}`);
    return this.codigoActual;
  }

  degrade() {
    const r = this.config.degradRate;
    this.metricas.traficoSospechoso = clamp(
      this.metricas.traficoSospechoso + (0.4 + Math.random() * 0.4) * r,
    );
    this.metricas.ransomware = clamp(
      this.metricas.ransomware + (0.2 + Math.random() * 0.3) * r,
    );
    this.metricas.logsCriticos = clamp(
      this.metricas.logsCriticos + (0.1 + Math.random() * 0.2) * r,
      0,
      20,
    );

    const prevEstado = this.metricas.estado;
    this.metricas.estado = computeEstado(this.metricas);
    this.turno++;

    if (Date.now() > this.codigoExpiraEn) this.rotateCodigo();

    return {
      estadoCambiado: prevEstado !== this.metricas.estado,
      metricas: { ...this.metricas },
    };
  }

  executeAction(actionKey, codigoIngresado) {
    const action = ACTIONS[actionKey];
    if (!action) return { success: false, reason: "Acción desconocida" };

    const ok = codigoIngresado === this.codigoActual;

    if (ok) {
      Object.entries(action.effect).forEach(([key, val]) => {
        this.metricas[key] = clamp(
          this.metricas[key] + val,
          0,
          key === "logsCriticos" ? 20 : 100,
        );
      });
      this.metricas.estado = computeEstado(this.metricas);
      this.accionesEjecutadas++;
      this.fallosConsecutivos = 0;
      this.rotateCodigo();
      this.addLog("accion", `✅ [${action.label}] ejecutado`);
      return {
        success: true,
        action: action.label,
        metricas: { ...this.metricas },
      };
    } else {
      const mult = this.config.penaltyMult;
      Object.entries(action.penalty).forEach(([key, val]) => {
        this.metricas[key] = clamp(
          this.metricas[key] + val * mult,
          0,
          key === "logsCriticos" ? 20 : 100,
        );
      });
      this.metricas.estado = computeEstado(this.metricas);
      this.fallosConsecutivos++;
      this.addLog("error", `❌ Código incorrecto para [${action.label}]`);
      return {
        success: false,
        reason: "Código incorrecto",
        fallosConsecutivos: this.fallosConsecutivos,
        metricas: { ...this.metricas },
      };
    }
  }

  isFull() {
    return this.jugadores.monitor !== null && this.jugadores.tecnico !== null;
  }
  isGameOver() {
    return this.metricas.estado === "colapso";
  }
  isVictoria() {
    return (
      this.metricas.traficoSospechoso < 10 &&
      this.metricas.ransomware < 5 &&
      this.metricas.logsCriticos < 1
    );
  }

  toPublic() {
    return {
      roomId: this.roomId,
      difficulty: this.difficulty,
      estado: this.estado,
      jugadores: {
        monitor: !!this.jugadores.monitor,
        tecnico: !!this.jugadores.tecnico,
      },
      metricas: { ...this.metricas },
      accionesEjecutadas: this.accionesEjecutadas,
      createdAt: this.createdAt,
    };
  }

  toMonitor() {
    return {
      ...this.toPublic(),
      codigoActual: this.codigoActual,
      codigoExpiraEn: this.codigoExpiraEn,
      logs: this.logs.slice(0, 20),
      turno: this.turno,
    };
  }
}

module.exports = { Room, ACTIONS, DIFFICULTY_CONFIG };
