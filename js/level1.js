import { BridgeCalibrator } from "./bridge.js";
import { ThimbleInputController } from "./input.js";
import { ControlLeverSystem } from "./levers.js";
import { MarbleSystem } from "./marbles.js";
import { MomentumCrankMicrometer } from "./micrometer.js";
import { GAME_STATE, resetGameState, updateWaterState } from "./state.js";
import { WindSculptureSystem } from "./wind.js";

/**
 * Level 1: Controlled Tutorial Room
 * Teaches basic micrometer alignment and narrow-bridge calibration
 * for rolling marbles without harsh gusts or flooding pressure.
 */
export class Level1Tutorial {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    resetGameState();
    // Controlled tutorial overrides: calm wind, safe water level, clear target gap
    GAME_STATE.wind.baseStrength = 0.28;
    GAME_STATE.wind.turbulence = 0.02;
    GAME_STATE.water.baseLevelPct = 28;
    GAME_STATE.water.riseStepPct = 0; // Keep water stable during tutorial
    GAME_STATE.screwThimbles.a.positionMm = 9.0;
    GAME_STATE.screwThimbles.a.targetMm = 12.5;
    GAME_STATE.screwThimbles.b.positionMm = 14.0;
    GAME_STATE.screwThimbles.b.targetMm = 14.0;

    this.micrometer = new MomentumCrankMicrometer();
    this.bridges = new BridgeCalibrator();
    this.marbles = new MarbleSystem(this.bridges, { waterY: 430 });
    this.wind = new WindSculptureSystem(this.micrometer, {
      width: canvas.width,
      waterY: 430,
      lullIntervalSec: 9999, // No stalling lulls in tutorial room
      couplingStrength: 0.0,
    });
    this.levers = new ControlLeverSystem(this.micrometer);
    this.input = new ThimbleInputController(canvas, {
      hitboxes: this.micrometer.crankPositions,
    });

    this.marbles.spawn(0);

    // Tutorial step flags
    this.steps = {
      dialedThimble: false,
      calibratedBridge: false,
      marbleCrossed: false,
    };
    this.lullsEnabled = false;
    this.completed = false;
  }

  update(dt) {
    if (GAME_STATE.timer.isPaused) return;
    GAME_STATE.timer.elapsedSec += dt;

    this.wind.update(dt);
    updateWaterState(dt);
    this.micrometer.update(dt);
    this.levers.update(dt);
    const calibrated = this.bridges.update(dt);
    this.marbles.update(dt);

    // Track tutorial milestones
    if (Math.abs(GAME_STATE.screwThimbles.a.positionMm - 9.0) >= 0.4) {
      this.steps.dialedThimble = true;
    }
    if (calibrated >= 1 && GAME_STATE.bridges[0].status === "CALIBRATED") {
      this.steps.calibratedBridge = true;
    }

    // Introduce cycling stalling gust lulls after basic alignment & calibration are learned
    if (!this.lullsEnabled && this.steps.dialedThimble && this.steps.calibratedBridge) {
      this.lullsEnabled = true;
      this.wind.couplingStrength = 1.0;
      this.wind.lullIntervalSec = 14;
      this.wind.lullDurationSec = 4.0;
      this.wind.lullCooldown = 2.0; // First lull arrives shortly after mastering basics
    }

    if (GAME_STATE.marbles.totalCrossings >= 1) {
      this.steps.marbleCrossed = true;
    }
    this.completed =
      this.steps.dialedThimble &&
      this.steps.calibratedBridge &&
      this.steps.marbleCrossed;
  }

  render() {
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    const waterY = GAME_STATE.water.surfaceY;

    // Sky / room background
    ctx.fillStyle = "#0e1724";
    ctx.fillRect(0, 0, W, waterY);

    this.wind.render(ctx);
    this.bridges.render(ctx);
    this.marbles.render(ctx);

    // Calm water band
    ctx.fillStyle = "#075985";
    ctx.fillRect(0, waterY, W, H - waterY);
    this.levers.render(ctx);

    // Interactive micrometer cranks
    this.micrometer.render(ctx, this.input.activeKey);

    // Guided tutorial checklist card
    this.renderTutorialPanel(ctx);
  }

  renderTutorialPanel(ctx) {
    const x = 660;
    const y = 20;
    ctx.save();
    ctx.fillStyle = "rgba(11, 15, 20, 0.85)";
    ctx.strokeStyle = this.completed ? "#10b981" : "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, 280, 118);
    ctx.strokeRect(x, y, 280, 118);

    ctx.font = '700 12px Consolas, "Courier New", monospace';
    ctx.fillStyle = this.completed ? "#34d399" : "#38bdf8";
    ctx.fillText(
      this.completed ? "LEVEL 1 COMPLETE" : "LEVEL 1: TUTORIAL ROOM",
      x + 12,
      y + 22
    );

    const items = [
      [this.steps.dialedThimble, "Dial T-A toward 12.5 mm (Drag / A,D)"],
      [this.steps.calibratedBridge, "Align bridge B1 (CALIBRATED)"],
      [this.steps.marbleCrossed, "Let a marble cross B1 safely"],
    ];
    ctx.font = '11px Consolas, "Courier New", monospace';
    items.forEach(([done, label], i) => {
      ctx.fillStyle = done ? "#34d399" : "#cbd5e1";
      ctx.fillText(`${done ? "✓" : "○"} ${label}`, x + 12, y + 48 + i * 22);
    });
    if (this.lullsEnabled && !this.completed) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("⚠ Gust lulls active — hold alignment!", x + 12, y + 108);
    }
    ctx.restore();
  }

  dispose() {
    this.input.dispose();
  }
}
