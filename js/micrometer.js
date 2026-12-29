import { GAME_STATE, setScrewThimblePosition } from "./state.js";

/**
 * Momentum-crank micrometer mechanism with interactive screw-thimbles.
 * Players apply impulse (via drag, wheel, or keyboard) that spins each
 * crank with angular velocity, damping, and bridge-calibration feedback.
 */
export class MomentumCrankMicrometer {
  constructor(options = {}) {
    this.damping = options.damping ?? 0.92;
    this.minVelocity = options.minVelocity ?? 0.02;
    this.crankPositions = {
      a: options.posA || { x: 110, y: 110, radius: 44 },
      b: options.posB || { x: 230, y: 110, radius: 44 },
    };
    this.velocities = { a: 0, b: 0 };
  }

  /** Add angular momentum (mm/s) to a screw-thimble crank. */
  applyImpulse(key, deltaVelocity) {
    const thimble = GAME_STATE.screwThimbles[key];
    if (!thimble || thimble.locked) return;
    this.velocities[key] = (this.velocities[key] || 0) + deltaVelocity;
  }

  /** Update crank momentum physics each frame. */
  update(dt) {
    const dampingFactor = Math.pow(this.damping, dt * 60);

    for (const key of ["a", "b"]) {
      const thimble = GAME_STATE.screwThimbles[key];
      if (!thimble || thimble.locked) {
        this.velocities[key] = 0;
        continue;
      }

      const v = this.velocities[key];
      if (Math.abs(v) < this.minVelocity) {
        this.velocities[key] = 0;
        continue;
      }

      const nextMm = thimble.positionMm + v * dt;
      setScrewThimblePosition(key, Number(nextMm.toFixed(2)));

      // Bounce/stop smoothly at limits
      if (nextMm <= thimble.minMm || nextMm >= thimble.maxMm) {
        this.velocities[key] = 0;
      } else {
        this.velocities[key] *= dampingFactor;
      }
    }
  }

  /** Render both interactive micrometer screw-thimble cranks on Canvas 2D. */
  render(ctx, activeKey = "a") {
    for (const key of ["a", "b"]) {
      const pos = this.crankPositions[key];
      const thimble = GAME_STATE.screwThimbles[key];
      const isActive = key === activeKey;
      const err = Math.abs(thimble.positionMm - thimble.targetMm);
      const isCalibrated = err <= GAME_STATE.micrometer.toleranceMm;
      const ringColor = thimble.locked
        ? "#64748b"
        : isCalibrated
          ? "#10b981"
          : isActive
            ? "#38bdf8"
            : "#f59e0b";

      ctx.save();
      ctx.translate(pos.x, pos.y);

      // Outer housing ring
      ctx.fillStyle = "rgba(13, 20, 29, 0.88)";
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = isActive ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, pos.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vernier dial ticks
      const tickCount = 20;
      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2 + thimble.rotationRad;
        const inner = i % 5 === 0 ? pos.radius - 11 : pos.radius - 7;
        ctx.strokeStyle = i % 5 === 0 ? "#e2e8f0" : "#64748b";
        ctx.lineWidth = i % 5 === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
        ctx.lineTo(Math.cos(a) * (pos.radius - 2), Math.sin(a) * (pos.radius - 2));
        ctx.stroke();
      }

      // Rotating crank arm & handle knob
      const handleDist = pos.radius * 0.62;
      const hx = Math.cos(thimble.rotationRad) * handleDist;
      const hy = Math.sin(thimble.rotationRad) * handleDist;

      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      ctx.fillStyle = ringColor;
      ctx.beginPath();
      ctx.arc(hx, hy, 7, 0, Math.PI * 2);
      ctx.fill();

      // Center spindle hub
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      // Label & numeric readout
      ctx.font = '700 11px Consolas, "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = ringColor;
      ctx.fillText(thimble.id + (thimble.locked ? " 🔒" : ""), 0, pos.radius + 16);
      ctx.fillStyle = "#e6edf3";
      ctx.fillText(`${thimble.positionMm.toFixed(1)} mm`, 0, pos.radius + 30);

      ctx.restore();
    }
  }
}
