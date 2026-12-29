import { GAME_CONFIG } from "./config.js";

export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(state, timeSec) {
    const { ctx } = this;
    const { width, height, colors } = GAME_CONFIG;

    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, width, height);

    this.drawGrid();
    this.drawRulers();
    this.drawObstacles(state.obstacles);
    this.drawTargets(state.targets, timeSec);
    if (state.aim.active && !state.striker.isMoving) {
      this.drawMicrometerAim(state.striker, state.aim);
    }
    this.drawStriker(state.striker);
    this.drawParticles(state.particles);
  }

  drawGrid() {
    const { ctx } = this;
    const { width, height, gridSize, colors } = GAME_CONFIG;

    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += gridSize) {
      ctx.strokeStyle = x % (gridSize * 4) === 0 ? colors.gridMajor : colors.gridMinor;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += gridSize) {
      ctx.strokeStyle = y % (gridSize * 4) === 0 ? colors.gridMajor : colors.gridMinor;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  drawRulers() {
    const { ctx } = this;
    const { width, height, colors } = GAME_CONFIG;

    ctx.strokeStyle = colors.ruler;
    ctx.fillStyle = colors.ruler;
    ctx.font = '10px "JetBrains Mono", Consolas, monospace';
    ctx.lineWidth = 1;

    for (let x = 0; x <= width; x += 20) {
      const major = x % 80 === 0;
      const tick = major ? 10 : 5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tick);
      ctx.stroke();
      if (major && x > 0) {
        ctx.fillText(String(x), x + 3, 18);
      }
    }

    for (let y = 0; y <= height; y += 20) {
      const major = y % 80 === 0;
      const tick = major ? 10 : 5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(tick, y);
      ctx.stroke();
      if (major && y > 0) {
        ctx.fillText(String(y), 12, y + 3);
      }
    }
  }

  drawObstacles(obstacles) {
    const { ctx } = this;
    const { colors } = GAME_CONFIG;
    for (const obs of obstacles) {
      ctx.fillStyle = colors.obstacle;
      ctx.strokeStyle = colors.obstacleBorder;
      ctx.lineWidth = 1.5;
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
    }
  }

  drawTargets(targets, timeSec) {
    const { ctx } = this;
    const { colors } = GAME_CONFIG;

    for (const target of targets) {
      const pulse = 1 + Math.sin(timeSec * 3.5 + target.pulsePhase) * 0.08;
      const color = target.captured ? colors.targetCaptured : colors.target;

      ctx.save();
      ctx.translate(target.x, target.y);

      ctx.strokeStyle = color;
      ctx.globalAlpha = target.captured ? 0.35 : 0.7;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, target.radius * 1.45 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = target.captured ? "rgba(16, 185, 129, 0.25)" : "rgba(245, 158, 11, 0.22)";
      ctx.beginPath();
      ctx.arc(0, 0, target.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawStriker(striker) {
    const { ctx } = this;
    const { colors } = GAME_CONFIG;

    ctx.save();
    ctx.translate(striker.x, striker.y);

    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, striker.radius * 2);
    glow.addColorStop(0, colors.strikerGlow);
    glow.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, striker.radius * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0ea5e9";
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, striker.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Precision crosshair
    ctx.strokeStyle = "rgba(11, 15, 20, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();

    ctx.restore();
  }

  drawMicrometerAim(striker, aim) {
    const { ctx } = this;
    const { colors } = GAME_CONFIG;

    const dx = striker.x - aim.x;
    const dy = striker.y - aim.y;
    const dist = Math.min(Math.hypot(dx, dy), GAME_CONFIG.maxPullDistance);
    const angle = Math.atan2(dy, dx);
    const endX = striker.x + Math.cos(angle) * dist * 1.4;
    const endY = striker.y + Math.sin(angle) * dist * 1.4;

    ctx.save();
    // Pull caliper line
    ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(striker.x, striker.y);
    ctx.lineTo(aim.x, aim.y);
    ctx.stroke();

    // Forward trajectory preview
    ctx.strokeStyle = colors.aimLine;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(striker.x, striker.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Measurement readout pill
    ctx.fillStyle = "rgba(11, 15, 20, 0.85)";
    ctx.strokeStyle = colors.striker;
    ctx.lineWidth = 1;
    const label = `${dist.toFixed(1)} μm  ${((angle * 180) / Math.PI).toFixed(1)}°`;
    ctx.font = '11px "JetBrains Mono", Consolas, monospace';
    const tw = ctx.measureText(label).width;
    const bx = striker.x - tw / 2 - 8;
    const by = striker.y - striker.radius - 30;
    ctx.fillRect(bx, by, tw + 16, 20);
    ctx.strokeRect(bx, by, tw + 16, 20);
    ctx.fillStyle = colors.text;
    ctx.fillText(label, bx + 8, by + 14);
    ctx.restore();
  }

  drawParticles(particles) {
    const { ctx } = this;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(p.life / p.maxLife, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
