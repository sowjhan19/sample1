import { BridgeCalibrator } from "./bridge.js";
import { ThimbleInputController } from "./input.js";
import { ControlLeverSystem } from "./levers.js";
import { MarbleSystem } from "./marbles.js";
import { MomentumCrankMicrometer } from "./micrometer.js";
import { GAME_STATE, resetGameState, updateWaterState } from "./state.js";
import { WindSculptureSystem } from "./wind.js";

/**
 * Level 2: High-Pressure Finale
 * Combines momentum-crank micrometer calibration, 10-second rising water,
 * and a sweeping/moving stalling gust lull zone across the arena.
 */
export class Level2Finale {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    resetGameState();
    // High-pressure finale overrides
    GAME_STATE.wind.baseStrength = 0.68;
    GAME_STATE.wind.turbulence = 0.14;
    GAME_STATE.water.baseLevelPct = 38;
    GAME_STATE.water.riseIntervalSec = 10.0;
    GAME_STATE.water.riseTimerSec = 10.0;
    GAME_STATE.water.riseStepPct = 9.0;
    GAME_STATE.timer.countdownSec = 120.0;

    GAME_STATE.screwThimbles.a.positionMm = 7.5;
    GAME_STATE.screwThimbles.a.targetMm = 12.5;
    GAME_STATE.screwThimbles.b.positionMm = 18.0;
    GAME_STATE.screwThimbles.b.targetMm = 14.0;

    this.micrometer = new MomentumCrankMicrometer({ damping: 0.91 });
    this.bridges = new BridgeCalibrator({ safeErrorMm: 1.0 });
    this.marbles = new MarbleSystem(this.bridges, { waterY: 428 });
    this.wind = new WindSculptureSystem(this.micrometer, {
      width: canvas.width,
      waterY: 428,
      couplingStrength: 1.65,
      lullIntervalSec: 12,
      lullDurationSec: 4.0,
    });
    this.levers = new ControlLeverSystem(this.micrometer);
    this.input = new ThimbleInputController(canvas, {
      hitboxes: this.micrometer.crankPositions,
    });

    // Moving stalling gust lull zone that sweeps horizontally
    this.movingLull = {
      x: canvas.width * 0.25,
      width: 190,
      speed: 135,
      dir: 1,
    };

    this.targetCrossings = 5;
    this.won = false;
    this.failed = false;

    this.marbles.spawn(0);
    this.marbles.spawn(1);
  }

  update(dt) {
    if (GAME_STATE.timer.isPaused || this.won || this.failed) return;
    GAME_STATE.timer.elapsedSec += dt;
    GAME_STATE.timer.countdownSec = Math.max(0, GAME_STATE.timer.countdownSec - dt);

    // Sweep the moving stalling gust lull zone back and forth
    this.movingLull.x += this.movingLull.speed * this.movingLull.dir * dt;
    if (this.movingLull.x <= 40 || this.movingLull.x + this.movingLull.width >= this.canvas.width - 40) {
      this.movingLull.dir *= -1;
      // Kick crank torque gently whenever the moving lull reverses
      this.micrometer.applyImpulse("a", this.movingLull.dir * 2.2);
      this.micrometer.applyImpulse("b", -this.movingLull.dir * 1.9);
    }

    // Update base wind first so moving lull reduction isn't overwritten
    this.wind.update(dt);

    // Stall wind slightly when the moving lull overlaps the center bridge tower
    const lullCenter = this.movingLull.x + this.movingLull.width / 2;
    const overCenter = Math.abs(lullCenter - 451) < 95;
    if (overCenter && !this.wind.isLullActive) {
      GAME_STATE.wind.effectiveStrength = Math.max(0.08, GAME_STATE.wind.effectiveStrength * 0.45);
    }

    updateWaterState(dt);
    this.micrometer.update(dt);
    this.levers.update(dt);
    this.bridges.update(dt);
    this.marbles.update(dt);

    if (GAME_STATE.marbles.totalCrossings >= this.targetCrossings) {
      this.won = true;
    } else if (
      GAME_STATE.timer.countdownSec <= 0 ||
      GAME_STATE.controlLevers.every((l) => l.submerged)
    ) {
      this.failed = true;
    }
  }

  render() {
    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    const waterY = GAME_STATE.water.surfaceY;

    ctx.fillStyle = "#0b121c";
    ctx.fillRect(0, 0, W, waterY);

    // Moving stalling gust lull visual band
    ctx.save();
    ctx.fillStyle = "rgba(251, 191, 36, 0.08)";
    ctx.fillRect(this.movingLull.x, 0, this.movingLull.width, waterY);
    ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(this.movingLull.x, 0, this.movingLull.width, waterY);
    ctx.setLineDash([]);
    ctx.font = '700 10px Consolas, "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("MOVING LULL ZONE", this.movingLull.x + this.movingLull.width / 2, 18);
    ctx.restore();

    this.wind.render(ctx);
    this.bridges.render(ctx);
    this.marbles.render(ctx);

    // Rising water
    ctx.fillStyle = GAME_STATE.water.isFlooding ? "#0c4a6e" : "#075985";
    ctx.fillRect(0, waterY, W, H - waterY);
    this.levers.render(ctx);

    // Interactive micrometer cranks
    this.micrometer.render(ctx, this.input.activeKey);

    this.renderStatusCard(ctx);
  }

  renderStatusCard(ctx) {
    const x = 660;
    const y = 20;
    const allDone = this.won || this.failed;
    ctx.save();
    ctx.fillStyle = "rgba(11, 15, 20, 0.86)";
    ctx.strokeStyle = this.won ? "#10b981" : this.failed ? "#f43f5e" : "#f59e0b";
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, y, 280, 108);
    ctx.strokeRect(x, y, 280, 108);

    ctx.font = '700 12px Consolas, "Courier New", monospace';
    ctx.fillStyle = this.won ? "#34d399" : this.failed ? "#fb7185" : "#fbbf24";
    const allSubmerged = GAME_STATE.controlLevers.every((l) => l.submerged);
    ctx.fillText(
      this.won
        ? "FINALE CLEARED!"
        : this.failed
          ? allSubmerged
            ? "ALL LEVERS SUBMERGED"
            : "TIME EXPIRED"
          : "LEVEL 2: HIGH-PRESSURE FINALE",
      x + 12,
      y + 22
    );

    const activeLevers = GAME_STATE.controlLevers.filter((l) => l.usable).length;
    ctx.font = '11px Consolas, "Courier New", monospace';
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`Crossings: ${GAME_STATE.marbles.totalCrossings} / ${this.targetCrossings}`, x + 12, y + 44);
    ctx.fillText(`Time Left: ${GAME_STATE.timer.countdownSec.toFixed(1)}s  |  Levers: ${activeLevers}/3`, x + 12, y + 64);
    ctx.fillStyle = GAME_STATE.water.isFlooding ? "#fb7185" : "#38bdf8";
    ctx.fillText(`Water: ${Math.round(GAME_STATE.water.levelPct)}% (Next rise: ${GAME_STATE.water.riseTimerSec.toFixed(1)}s)`, x + 12, y + 84);
    if (allDone) {
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("Press R to restart", x + 12, y + 102);
    }
    ctx.restore();
  }

  dispose() {
    this.input.dispose();
  }
}
