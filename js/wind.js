import { GAME_STATE, updateWindState } from "./state.js";

/**
 * Wind-powered kinetic sculpture controller.
 * Animates wind streaks & turbine sails and couples wind gusts directly
 * into the MomentumCrankMicrometer screw-thimbles so players must react
 * by dialing or locking them to keep narrow bridges calibrated.
 */
export class WindSculptureSystem {
  constructor(micrometer, options = {}) {
    this.micrometer = micrometer;
    this.width = options.width ?? 960;
    this.waterY = options.waterY ?? 428;
    this.couplingStrength = options.couplingStrength ?? 1.4;
    this.streakCount = options.streakCount ?? 24;

    this.streaks = Array.from({ length: this.streakCount }, () => ({
      x: Math.random() * this.width,
      y: 30 + Math.random() * (this.waterY - 60),
      len: 40 + Math.random() * 75,
      speed: 70 + Math.random() * 110,
      alpha: 0.08 + Math.random() * 0.18,
    }));

    this.turbines = [
      { x: 204, y: 130, mastH: 140, bladeLen: 66, blades: 5, speedMul: 1.0, accent: "#f8fafc" },
      { x: 710, y: 155, mastH: 165, bladeLen: 76, blades: 6, speedMul: -0.85, accent: "#fde68a" },
      { x: 451, y: 145, mastH: 125, bladeLen: 50, blades: 4, speedMul: 1.25, accent: "#bae6fd" },
    ];

    // Stalling gust lull cycle state
    this.lullIntervalSec = options.lullIntervalSec ?? 16;
    this.lullDurationSec = options.lullDurationSec ?? 4.5;
    this.lullCooldown = this.lullIntervalSec;
    this.lullRemaining = 0;
    this.isLullActive = false;
  }

  /** Trigger a stalling gust lull that drops wind to near-zero. */
  triggerLull(durationSec = this.lullDurationSec) {
    this.isLullActive = true;
    this.lullRemaining = durationSec;
    GAME_STATE.wind.gustBoost = 0;
    GAME_STATE.wind.effectiveStrength = 0.05;
  }

  /** Trigger a sudden wind gust that pushes turbines and micrometer cranks. */
  triggerGust(strength = 0.85) {
    GAME_STATE.wind.gustBoost = Math.max(GAME_STATE.wind.gustBoost, strength);
    if (this.micrometer) {
      const sign = Math.random() < 0.5 ? -1 : 1;
      this.micrometer.applyImpulse("a", sign * strength * this.couplingStrength * 4.5);
      this.micrometer.applyImpulse("b", -sign * strength * this.couplingStrength * 3.8);
    }
  }

  /** Update wind state, stalling gust lulls, kinetic streaks, and crank torque. */
  update(dt) {
    // Periodic stalling gust lull cycle
    if (this.isLullActive) {
      this.lullRemaining -= dt;
      GAME_STATE.wind.gustBoost = 0;
      GAME_STATE.wind.effectiveStrength = 0.05;
      GAME_STATE.wind.turbineAngleRad += dt * 0.12;
      if (this.lullRemaining <= 0) {
        this.isLullActive = false;
        this.lullCooldown = this.lullIntervalSec;
        // Snap back with a challenging recovery gust
        this.triggerGust(0.75);
      }
    } else {
      this.lullCooldown -= dt;
      updateWindState(dt);
      if (this.lullCooldown <= 0) {
        this.triggerLull();
      }
    }

    const wind = GAME_STATE.wind.effectiveStrength;
    const t = GAME_STATE.timer.elapsedSec;

    // Gentle wind drift imparted onto unlocked screw-thimble cranks
    if (this.micrometer && wind > 0.65) {
      const excess = wind - 0.65;
      const driftA = Math.sin(t * 1.4) * excess * this.couplingStrength * dt * 2.2;
      const driftB = Math.cos(t * 1.1) * excess * this.couplingStrength * dt * 1.8;
      this.micrometer.applyImpulse("a", driftA);
      this.micrometer.applyImpulse("b", driftB);
    }

    for (const s of this.streaks) {
      s.x += s.speed * (0.4 + wind * 1.9) * dt;
      if (s.x > this.width + s.len) {
        s.x = -s.len;
        s.y = 30 + Math.random() * (this.waterY - 60);
      }
    }
  }

  render(ctx) {
    const t = GAME_STATE.timer.elapsedSec;
    const baseAngle = GAME_STATE.wind.turbineAngleRad;

    // Wind streaks
    ctx.strokeStyle = "#bae6fd";
    ctx.lineWidth = 1.25;
    for (const s of this.streaks) {
      ctx.globalAlpha = s.alpha;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + s.len, s.y + Math.sin(t * 2 + s.y) * 3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Truss-mounted kinetic turbines
    for (const tb of this.turbines) {
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tb.x - 14, tb.y + tb.mastH);
      ctx.lineTo(tb.x, tb.y);
      ctx.lineTo(tb.x + 14, tb.y + tb.mastH);
      ctx.stroke();

      ctx.save();
      ctx.translate(tb.x, tb.y);
      ctx.rotate(baseAngle * tb.speedMul);
      for (let i = 0; i < tb.blades; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / tb.blades);
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -tb.bladeLen);
        ctx.stroke();

        ctx.fillStyle = i % 2 === 0 ? tb.accent : "rgba(56, 189, 248, 0.78)";
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(18, -tb.bladeLen * 0.55, 6, -tb.bladeLen);
        ctx.lineTo(0, -tb.bladeLen + 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#f59e0b";
      ctx.fill();
      ctx.restore();
    }

    if (this.isLullActive) {
      ctx.save();
      ctx.font = '700 12px Consolas, "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(
        `STALLING GUST LULL  ${this.lullRemaining.toFixed(1)}s`,
        this.width / 2,
        28
      );
      ctx.restore();
    }
  }
}
