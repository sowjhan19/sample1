import { CONFIG } from "./config.js";
import { clamp, distance } from "./utils.js";

export class InputController {
  constructor(canvas, getState, onLaunch, onDragUpdate) {
    this.canvas = canvas;
    this.getState = getState;
    this.onLaunch = onLaunch;
    this.onDragUpdate = onDragUpdate;

    this.bindEvents();
  }

  toBoardCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CONFIG.boardWidth / rect.width;
    const scaleY = CONFIG.boardHeight / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  handlePointerDown = (event) => {
    const state = this.getState();
    if (state.phase !== "aim") return;

    const point = this.toBoardCoords(event);
    const hit = state.units.find(
      (unit) =>
        unit.team === state.activePlayer &&
        distance(point, unit) <= unit.radius + 10
    );

    if (!hit) return;

    state.selectedUnitId = hit.id;
    state.dragStart = { x: hit.x, y: hit.y };
    state.dragCurrent = { ...point };
    this.canvas.setPointerCapture(event.pointerId);
    this.onDragUpdate(0);
  };

  handlePointerMove = (event) => {
    const state = this.getState();
    if (!state.selectedUnitId || !state.dragStart) return;

    const point = this.toBoardCoords(event);
    state.dragCurrent = point;

    const dragDist = clamp(
      distance(state.dragStart, state.dragCurrent),
      0,
      CONFIG.maxDragDistance
    );
    this.onDragUpdate(dragDist);
  };

  handlePointerUp = (event) => {
    const state = this.getState();
    if (!state.selectedUnitId || !state.dragStart || !state.dragCurrent) return;

    const unit = state.units.find((u) => u.id === state.selectedUnitId);
    const dx = state.dragStart.x - state.dragCurrent.x;
    const dy = state.dragStart.y - state.dragCurrent.y;
    const rawLen = Math.hypot(dx, dy);

    if (unit && rawLen > 8) {
      const clampedLen = clamp(rawLen, 0, CONFIG.maxDragDistance);
      const scale = (clampedLen / rawLen) * CONFIG.impulseScale;
      this.onLaunch(unit, dx * scale, dy * scale);
    }

    state.selectedUnitId = null;
    state.dragStart = null;
    state.dragCurrent = null;
    this.onDragUpdate(0);

    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
  };

  bindEvents() {
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerup", this.handlePointerUp);
    this.canvas.addEventListener("pointercancel", this.handlePointerUp);
  }
}
