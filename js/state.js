import { CONFIG } from "./config.js";

export function createInitialState() {
  const { boardWidth: w, boardHeight: h, unitRadius: r } = CONFIG;

  return {
    turn: 1,
    activePlayer: "alpha", // "alpha" | "beta"
    phase: "aim", // "aim" | "moving"
    scores: {
      alpha: 0,
      beta: 0,
    },
    selectedUnitId: null,
    dragStart: null,
    dragCurrent: null,
    message: "Alpha's turn: drag a cyan unit to aim and launch.",
    core: {
      x: w / 2,
      y: h / 2,
      radius: CONFIG.coreRadius,
    },
    units: [
      { id: "a1", team: "alpha", x: 160, y: h * 0.3, vx: 0, vy: 0, radius: r, mass: 1 },
      { id: "a2", team: "alpha", x: 160, y: h * 0.5, vx: 0, vy: 0, radius: r, mass: 1.2 },
      { id: "a3", team: "alpha", x: 160, y: h * 0.7, vx: 0, vy: 0, radius: r, mass: 1 },
      { id: "b1", team: "beta", x: w - 160, y: h * 0.3, vx: 0, vy: 0, radius: r, mass: 1 },
      { id: "b2", team: "beta", x: w - 160, y: h * 0.5, vx: 0, vy: 0, radius: r, mass: 1.2 },
      { id: "b3", team: "beta", x: w - 160, y: h * 0.7, vx: 0, vy: 0, radius: r, mass: 1 },
    ],
  };
}
