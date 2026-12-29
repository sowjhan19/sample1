import { Level1Tutorial } from "./level1.js";
import { Level2Finale } from "./level2.js";

/**
 * Manages transitions, clear win/lose overlays, and instant zero-refresh
 * restarts across Level 1 (Tutorial) and Level 2 (High-Pressure Finale).
 */
export class LevelManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.currentLevelNum = 1;
    this.activeLevel = null;
    this.outcome = null; // null | "win" | "lose"
    this.outcomeReason = "";

    this._onKeyDown = (e) => {
      if (e.key === "r" || e.key === "R") {
        this.restart();
      } else if (
        (e.key === "Enter" || e.code === "Space") &&
        this.outcome === "win"
      ) {
        e.preventDefault();
        if (this.currentLevelNum === 1) {
          this.loadLevel(2);
        } else {
          this.loadLevel(1);
        }
      }
    };
    window.addEventListener("keydown", this._onKeyDown);

    this.loadLevel(1);
  }

  loadLevel(levelNum) {
    if (this.activeLevel && typeof this.activeLevel.dispose === "function") {
      this.activeLevel.dispose();
    }
    this.currentLevelNum = levelNum;
    this.outcome = null;
    this.outcomeReason = "";
    this.activeLevel =
      levelNum === 2
        ? new Level2Finale(this.canvas)
        : new Level1Tutorial(this.canvas);
  }

  /** Instant restart of the current level without refreshing the browser. */
  restart() {
    this.loadLevel(this.currentLevelNum);
  }

  update(dt) {
    if (!this.activeLevel) return;
    if (this.outcome === null) {
      this.activeLevel.update(dt);

      if (this.currentLevelNum === 1 && this.activeLevel.completed) {
        this.outcome = "win";
        this.outcomeReason = "Tutorial complete! Ready for the High-Pressure Finale.";
      } else if (this.currentLevelNum === 2) {
        if (this.activeLevel.won) {
          this.outcome = "win";
          this.outcomeReason = "All 5 marbles crossed safely before flooding!";
        } else if (this.activeLevel.failed) {
          this.outcome = "lose";
          this.outcomeReason = "Water submerged all levers or time expired.";
        }
      }
    }
  }

  render() {
    if (!this.activeLevel) return;
    this.activeLevel.render();

    if (this.outcome !== null) {
      const { ctx, canvas } = this;
      const isWin = this.outcome === "win";
      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 18, 0.78)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.textAlign = "center";
      ctx.fillStyle = isWin ? "#34d399" : "#fb7185";
      ctx.font = '700 36px Consolas, "Courier New", monospace';
      ctx.fillText(
        isWin ? `LEVEL ${this.currentLevelNum} CLEARED` : `LEVEL ${this.currentLevelNum} FAILED`,
        canvas.width / 2,
        canvas.height / 2 - 22
      );

      ctx.fillStyle = "#e2e8f0";
      ctx.font = '15px Consolas, "Courier New", monospace';
      ctx.fillText(this.outcomeReason, canvas.width / 2, canvas.height / 2 + 16);

      ctx.fillStyle = "#94a3b8";
      ctx.font = '13px Consolas, "Courier New", monospace';
      const actionHint = isWin
        ? this.currentLevelNum === 1
          ? "Press ENTER/SPACE for Level 2  |  Press R to replay"
          : "Press ENTER/SPACE to play Level 1  |  Press R to replay"
        : "Press R to restart immediately";
      ctx.fillText(actionHint, canvas.width / 2, canvas.height / 2 + 52);
      ctx.restore();
    }
  }

  dispose() {
    window.removeEventListener("keydown", this._onKeyDown);
    if (this.activeLevel && typeof this.activeLevel.dispose === "function") {
      this.activeLevel.dispose();
    }
  }
}
