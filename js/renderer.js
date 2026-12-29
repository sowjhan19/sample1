import { CONFIG } from "./config.js";
import { clamp } from "./utils.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = CONFIG.boardWidth * dpr;
    this.canvas.height = CONFIG.boardHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  drawGrid() {
    const { ctx } = this;
    const { boardWidth: w, boardHeight: h, gridMinor, gridMajor, colors } = CONFIG;

    ctx.clearRect(0, 0, w, h);

    // Minor grid
    ctx.strokeStyle = colors.gridMinor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += gridMinor) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += gridMinor) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Major grid
    ctx.strokeStyle = colors.gridMajor;
    ctx.beginPath();
    for (let x = 0; x <= w; x += gridMajor) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += gridMajor) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Micrometer ruler ticks
    ctx.fillStyle = colors.ruler;
    ctx.font = "10px ui-monospace, SFMono-Regular, Consolas, monospace";
    for (let x = gridMajor; x < w; x += gridMajor) {
      ctx.fillText(`${(x / 100).toFixed(1)}mm`, x + 4, 14);
    }
  }

  drawCore(core) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(core.x, core.y);

    ctx.strokeStyle = "rgba(52, 211, 153, 0.35)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, core.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(52, 211, 153, 0.14)";
    ctx.strokeStyle = CONFIG.colors.core;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, core.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = CONFIG.colors.core;
    ctx.font = "600 10px ui-monospace, SFMono-Regular, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CORE", 0, 0);

    ctx.restore();
  }

  drawUnits(state) {
    const { ctx } = this;
    for (const unit of state.units) {
      const color =
        unit.team === "alpha" ? CONFIG.colors.alpha : CONFIG.colors.beta;
      const isSelected = unit.id === state.selectedUnitId;
      const isActiveTeam = unit.team === state.activePlayer && state.phase === "aim";

      ctx.save();
      ctx.translate(unit.x, unit.y);

      if (isActiveTeam) {
        ctx.strokeStyle =
          unit.team === "alpha"
            ? "rgba(56, 189, 248, 0.35)"
            : "rgba(245, 158, 11, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, unit.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = isSelected ? color : "#121a24";
      ctx.strokeStyle = color;
      ctx.lineWidth = isSelected ? 3 : 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, unit.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner precision crosshair
      ctx.strokeStyle = isSelected ? "#090e14" : color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 6);
      ctx.stroke();

      ctx.restore();
    }
  }

  drawAimVector(state) {
    if (!state.selectedUnitId || !state.dragStart || !state.dragCurrent) return;

    const dx = state.dragStart.x - state.dragCurrent.x;
    const dy = state.dragStart.y - state.dragCurrent.y;
    const rawLen = Math.hypot(dx, dy);
    if (rawLen < 4) return;

    const len = clamp(rawLen, 0, CONFIG.maxDragDistance);
    const nx = dx / rawLen;
    const ny = dy / rawLen;

    const endX = state.dragStart.x + nx * len;
    const endY = state.dragStart.y + ny * len;

    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = CONFIG.colors.vector;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(state.dragStart.x, state.dragStart.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = CONFIG.colors.vector;
    ctx.beginPath();
    ctx.arc(endX, endY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  render(state) {
    this.drawGrid();
    this.drawCore(state.core);
    this.drawAimVector(state);
    this.drawUnits(state);
  }
}
