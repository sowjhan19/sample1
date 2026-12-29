import { GAME_STATE } from "./state.js";

/**
 * Lower control lever system.
 * Links each lever's submerged state to micrometer crank performance
 * and water-management gameplay.
 */
export class ControlLeverSystem {
  constructor(micrometer, options = {}) {
    this.micrometer = micrometer;
    this.xPositions = options.xPositions || { L1: 220, L2: 480, L3: 740 };
    this.leverStates = { L1: false, L2: false, L3: false };
    this.bubbles = [];
  }

  /** Attempt to toggle a lever. Fails when submerged by rising water. */
  toggleLever(id) {
    const lever = GAME_STATE.controlLevers.find((l) => l.id === id);
    if (!lever || lever.submerged || !lever.usable) {
      return false;
    }

    this.leverStates[id] = !this.leverStates[id];

    // Pulling the Lower Drain Lever (L1) relieves water pressure slightly
    if (id === "L1" && this.leverStates[id]) {
      GAME_STATE.water.baseLevelPct = Math.max(
        GAME_STATE.water.minPct,
        GAME_STATE.water.baseLevelPct - 6
      );
    }
    return true;
  }

  /** Enforce submerged lever penalties on micrometer controls & animate bubbles. */
  update(dt) {
    const waterY = GAME_STATE.water.surfaceY;
    let submergedCount = 0;

    for (const lever of GAME_STATE.controlLevers) {
      if (lever.submerged) {
        submergedCount += 1;
        this.leverStates[lever.id] = false;

        // Spawn rising underwater bubbles on submerged levers
        if (Math.random() < dt * 4) {
          const lx = this.xPositions[lever.id] ?? 480;
          this.bubbles.push({
            x: lx + (Math.random() - 0.5) * 18,
            y: lever.y,
            r: 2 + Math.random() * 2.5,
            vy: -30 - Math.random() * 35,
            life: 1.0,
          });
        }
      }
    }

    // Apply progressive drag penalty to micrometer cranks as levers submerge
    if (this.micrometer) {
      this.micrometer.damping = Math.max(0.78, 0.92 - submergedCount * 0.045);
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y += b.vy * dt;
      b.life -= dt * 0.7;
      if (b.y <= waterY || b.life <= 0) {
        this.bubbles.splice(i, 1);
      }
    }
  }

  /** Render lower control levers and underwater bubble effects on Canvas 2D. */
  render(ctx) {
    for (const lever of GAME_STATE.controlLevers) {
      const x = this.xPositions[lever.id] ?? 480;
      const y = lever.y;
      const isOn = this.leverStates[lever.id];
      const baseColor = lever.submerged ? "#475569" : isOn ? "#10b981" : "#f59e0b";

      ctx.save();
      ctx.translate(x, y);

      // Lever housing base
      ctx.fillStyle = lever.submerged ? "rgba(15, 23, 42, 0.85)" : "#1e293b";
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2;
      ctx.fillRect(-14, -8, 28, 16);
      ctx.strokeRect(-14, -8, 28, 16);

      // Lever arm
      const angle = lever.submerged ? 0.45 : isOn ? -0.55 : 0.35;
      ctx.save();
      ctx.rotate(angle);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -24);
      ctx.stroke();

      ctx.fillStyle = baseColor;
      ctx.beginPath();
      ctx.arc(0, -24, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Label
      ctx.font = '700 10px Consolas, "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = lever.submerged ? "#fb7185" : "#e2e8f0";
      ctx.fillText(
        lever.submerged ? `${lever.id} SUBMERGED` : `${lever.id} ${isOn ? "ON" : "OFF"}`,
        0,
        22
      );
      ctx.restore();
    }

    // Bubbles rising from submerged levers
    ctx.strokeStyle = "rgba(186, 230, 253, 0.65)";
    ctx.lineWidth = 1.2;
    for (const b of this.bubbles) {
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
