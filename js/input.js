import { GAME_STATE, resetGameState, setScrewThimblePosition } from "./state.js";

/**
 * Keyboard and mouse/pointer input controller for dialing
 * the micrometer screw-thimbles (`a` = T-A, `b` = T-B).
 */
export class ThimbleInputController {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.onChange = options.onChange || (() => {});
    this.activeKey = "a";
    this.isDragging = false;
    this.dragStartY = 0;
    this.dragStartX = 0;
    this.dragStartMm = 0;
    this.sensitivityMmPerPx = options.sensitivityMmPerPx ?? 0.05;
    this.fineStepMm = options.fineStepMm ?? 0.1;
    this.coarseStepMm = options.coarseStepMm ?? 0.5;

    // Optional canvas-space hitboxes for direct mouse clicking on thimbles
    this.hitboxes = options.hitboxes || {
      a: { x: 80, y: 80, radius: 44 },
      b: { x: 200, y: 80, radius: 44 },
    };

    this._onKeyDown = this.handleKeyDown.bind(this);
    this._onPointerDown = this.handlePointerDown.bind(this);
    this._onPointerMove = this.handlePointerMove.bind(this);
    this._onPointerUp = this.handlePointerUp.bind(this);
    this._onWheel = this.handleWheel.bind(this);

    window.addEventListener("keydown", this._onKeyDown);
    if (this.canvas) {
      this.canvas.addEventListener("pointerdown", this._onPointerDown);
      this.canvas.addEventListener("pointermove", this._onPointerMove);
      this.canvas.addEventListener("pointerup", this._onPointerUp);
      this.canvas.addEventListener("pointercancel", this._onPointerUp);
      this.canvas.addEventListener("wheel", this._onWheel, { passive: false });
    }
  }

  getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (e.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }

  hitTestThimble(pt) {
    for (const key of ["a", "b"]) {
      const box = this.hitboxes[key];
      if (!box) continue;
      if (Math.hypot(pt.x - box.x, pt.y - box.y) <= box.radius) {
        return key;
      }
    }
    return null;
  }

  dial(key, deltaMm) {
    const thimble = GAME_STATE.screwThimbles[key];
    if (!thimble || thimble.locked) return;
    setScrewThimblePosition(key, Number((thimble.positionMm + deltaMm).toFixed(2)));
    this.onChange(key, thimble.positionMm, GAME_STATE.micrometer);
  }

  handleKeyDown(e) {
    if (e.key === "1") {
      this.activeKey = "a";
      this.onChange(this.activeKey, GAME_STATE.screwThimbles.a.positionMm, GAME_STATE.micrometer);
      return;
    }
    if (e.key === "2") {
      this.activeKey = "b";
      this.onChange(this.activeKey, GAME_STATE.screwThimbles.b.positionMm, GAME_STATE.micrometer);
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      this.activeKey = this.activeKey === "a" ? "b" : "a";
      this.onChange(this.activeKey, GAME_STATE.screwThimbles[this.activeKey].positionMm, GAME_STATE.micrometer);
      return;
    }
    if (e.key === "l" || e.key === "L") {
      const thimble = GAME_STATE.screwThimbles[this.activeKey];
      thimble.locked = !thimble.locked;
      this.onChange(this.activeKey, thimble.positionMm, GAME_STATE.micrometer);
      return;
    }
    if (e.key === "r" || e.key === "R") {
      resetGameState();
      this.onChange(this.activeKey, GAME_STATE.screwThimbles[this.activeKey].positionMm, GAME_STATE.micrometer);
      return;
    }

    const step = e.shiftKey ? this.coarseStepMm : this.fineStepMm;
    if (["ArrowUp", "ArrowRight", "w", "W", "d", "D"].includes(e.key)) {
      e.preventDefault();
      this.dial(this.activeKey, step);
    } else if (["ArrowDown", "ArrowLeft", "s", "S", "a", "A"].includes(e.key)) {
      e.preventDefault();
      this.dial(this.activeKey, -step);
    }
  }

  handlePointerDown(e) {
    const pt = this.getCanvasPoint(e);
    const hit = this.hitTestThimble(pt);
    if (hit) {
      this.activeKey = hit;
    }
    const thimble = GAME_STATE.screwThimbles[this.activeKey];
    if (!thimble || thimble.locked) return;

    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragStartMm = thimble.positionMm;
    this.canvas.setPointerCapture(e.pointerId);
  }

  handlePointerMove(e) {
    if (!this.isDragging) return;
    const dx = e.clientX - this.dragStartX;
    const dy = this.dragStartY - e.clientY; // drag up increases value
    const deltaMm = (dx + dy) * this.sensitivityMmPerPx * (e.shiftKey ? 2 : 1);
    setScrewThimblePosition(this.activeKey, Number((this.dragStartMm + deltaMm).toFixed(2)));
    this.onChange(this.activeKey, GAME_STATE.screwThimbles[this.activeKey].positionMm, GAME_STATE.micrometer);
  }

  handlePointerUp(e) {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.canvas.hasPointerCapture(e.pointerId)) {
      this.canvas.releasePointerCapture(e.pointerId);
    }
  }

  handleWheel(e) {
    e.preventDefault();
    const step = e.shiftKey ? this.coarseStepMm : this.fineStepMm;
    const dir = e.deltaY < 0 ? 1 : -1;
    this.dial(this.activeKey, dir * step);
  }

  dispose() {
    window.removeEventListener("keydown", this._onKeyDown);
    if (this.canvas) {
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      this.canvas.removeEventListener("pointermove", this._onPointerMove);
      this.canvas.removeEventListener("pointerup", this._onPointerUp);
      this.canvas.removeEventListener("pointercancel", this._onPointerUp);
      this.canvas.removeEventListener("wheel", this._onWheel);
    }
  }
}
