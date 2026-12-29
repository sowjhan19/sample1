import { createInitialState } from "./state.js";
import { Renderer } from "./renderer.js";
import { InputController } from "./input.js";
import { stepPhysics, scoreCoreControl } from "./engine.js";

const canvas = document.getElementById("game-canvas");
const hudTurn = document.getElementById("hud-turn");
const hudPlayer = document.getElementById("hud-player");
const hudImpulse = document.getElementById("hud-impulse");
const hudScore = document.getElementById("hud-score");
const statusBanner = document.getElementById("status-banner");
const btnEndTurn = document.getElementById("btn-end-turn");
const btnReset = document.getElementById("btn-reset");

let state = createInitialState();
let lastTime = performance.now();

const renderer = new Renderer(canvas);

function syncHud() {
  hudTurn.textContent = String(state.turn);
  hudPlayer.textContent = state.activePlayer === "alpha" ? "Alpha" : "Beta";
  hudPlayer.className = `value ${
    state.activePlayer === "alpha" ? "accent-cyan" : "accent-amber"
  }`;
  hudScore.textContent = `${state.scores.alpha} : ${state.scores.beta}`;
  statusBanner.textContent = state.message;
}

function advanceTurn() {
  scoreCoreControl(state);
  state.activePlayer = state.activePlayer === "alpha" ? "beta" : "alpha";
  if (state.activePlayer === "alpha") {
    state.turn += 1;
  }
  state.phase = "aim";
  const label = state.activePlayer === "alpha" ? "Alpha" : "Beta";
  const color = state.activePlayer === "alpha" ? "cyan" : "amber";
  state.message = `${label}'s turn: drag a ${color} unit to aim and launch.`;
  syncHud();
}

function resetGame() {
  state = createInitialState();
  hudImpulse.textContent = "0.00 mm";
  syncHud();
}

new InputController(
  canvas,
  () => state,
  (unit, vx, vy) => {
    unit.vx = vx;
    unit.vy = vy;
    state.phase = "moving";
    state.message = "Resolving kinetic vectors...";
    syncHud();
  },
  (dragDist) => {
    hudImpulse.textContent = `${(dragDist / 100).toFixed(2)} mm`;
  }
);

btnEndTurn.addEventListener("click", () => {
  if (state.phase === "aim") advanceTurn();
});

btnReset.addEventListener("click", resetGame);

window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "r") {
    resetGame();
  } else if (event.code === "Space" && state.phase === "aim") {
    event.preventDefault();
    advanceTurn();
  }
});

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  if (state.phase === "moving") {
    const stillMoving = stepPhysics(state, dt);
    if (!stillMoving) {
      advanceTurn();
    }
  }

  renderer.render(state);
  requestAnimationFrame(loop);
}

syncHud();
requestAnimationFrame(loop);
