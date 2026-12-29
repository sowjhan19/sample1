import { GAME_STATE } from "./state.js";

/**
 * Precise bridge calibration controller.
 * Links screw-thimble positions and wind sway to each narrow bridge's
 * physical alignment so rolling marbles can cross safely or fall.
 */
export class BridgeCalibrator {
  constructor(options = {}) {
    this.spans = options.spans || [
      { id: "B1", x1: 210, y1: 200, x2: 440, y2: 212, sag: 18 },
      { id: "B2", x1: 465, y1: 224, x2: 700, y2: 272, sag: 22 },
      { id: "B3", x1: 120, y1: 365, x2: 390, y2: 338, sag: 16 },
    ];
    this.safeErrorMm = options.safeErrorMm ?? GAME_STATE.micrometer.toleranceMm;
    this.warnErrorMm = options.warnErrorMm ?? 3.5;
    this.stabilityTimers = { B1: 0, B2: 0, B3: 0 };
  }

  /**
   * Update alignment error, vertical displacement, and status for all bridges.
   * Returns count of calibrated bridges.
   */
  update(dt) {
    const { a, b } = GAME_STATE.screwThimbles;
    const wind = GAME_STATE.wind.effectiveStrength;
    const t = GAME_STATE.timer.elapsedSec;

    const errA = a.positionMm - a.targetMm;
    const errB = b.positionMm - b.targetMm;
    const windDrift = wind > 0.85 ? (wind - 0.85) * 8 : 0;

    const rawErrors = [errA, errB, (errA + errB) * 0.5 + windDrift];
    let calibratedCount = 0;

    GAME_STATE.bridges.forEach((bridge, i) => {
      const signedErr = rawErrors[i];
      const absErr = Math.abs(signedErr);
      bridge.alignmentError = Number(absErr.toFixed(2));
      bridge.swayOffset = Math.sin(t * 2.2 + i) * (1.2 + wind * 3.8);
      bridge.offsetY = Math.max(-28, Math.min(28, signedErr * 3.2)) + bridge.swayOffset;

      if (absErr <= this.safeErrorMm) {
        this.stabilityTimers[bridge.id] = (this.stabilityTimers[bridge.id] || 0) + dt;
        bridge.status = "CALIBRATED";
        calibratedCount += 1;
      } else if (absErr <= this.warnErrorMm) {
        this.stabilityTimers[bridge.id] = 0;
        bridge.status = "ALIGNING";
      } else {
        this.stabilityTimers[bridge.id] = 0;
        bridge.status = "DRIFTING";
      }
    });

    GAME_STATE.progress.calibratedBridges = calibratedCount;
    return calibratedCount;
  }

  /**
   * Evaluate whether a rolling marble can cross a specific bridge safely.
   * Returns "safe" | "wobbly" | "fell".
   */
  evaluateMarbleCrossing(bridgeId, marble) {
    const bridge = GAME_STATE.bridges.find((b) => b.id === bridgeId);
    if (!bridge) return "safe";

    if (bridge.status === "CALIBRATED") {
      return "safe";
    }
    if (bridge.status === "ALIGNING") {
      // Slight speed jitter on partially aligned bridges
      marble.speed = Math.max(0.35, marble.speed * 0.99);
      return "wobbly";
    }
    return "fell";
  }

  /** Render narrow bridges with target guide lines and live calibration color. */
  render(ctx) {
    this.spans.forEach((span, i) => {
      const bridge = GAME_STATE.bridges[i];
      const offsetY = bridge ? bridge.offsetY || 0 : 0;
      const status = bridge ? bridge.status : "ALIGNING";

      const color =
        status === "CALIBRATED"
          ? "#10b981"
          : status === "ALIGNING"
            ? "#f59e0b"
            : "#f43f5e";

      const midX = (span.x1 + span.x2) / 2;
      const targetMidY = (span.y1 + span.y2) / 2 + span.sag;
      const actualMidY = targetMidY + offsetY;

      ctx.save();

      // Target alignment dashed guide line
      ctx.strokeStyle = "rgba(16, 185, 129, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(span.x1, span.y1);
      ctx.quadraticCurveTo(midX, targetMidY, span.x2, span.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active bridge deck
      ctx.strokeStyle = "#5c3d24";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(span.x1, span.y1 + offsetY * 0.25);
      ctx.quadraticCurveTo(midX, actualMidY, span.x2, span.y2 + offsetY * 0.25);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(span.x1, span.y1 + offsetY * 0.25 - 1.5);
      ctx.quadraticCurveTo(midX, actualMidY - 1.5, span.x2, span.y2 + offsetY * 0.25 - 1.5);
      ctx.stroke();

      // Status tag above center
      ctx.font = '700 10px Consolas, "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.fillText(
        `${span.id} ${status} (${bridge ? bridge.alignmentError.toFixed(1) : "0.0"}mm)`,
        midX,
        actualMidY - 12
      );

      ctx.restore();
    });
  }
}
