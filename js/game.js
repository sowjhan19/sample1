import { GAME_CONFIG, LEVELS } from "./config.js";
import { GameEngine, getCanvasPoint } from "./engine.js";
import { Obstacle, Particle, Striker, TargetNode } from "./entities.js";
import { CanvasRenderer } from "./renderer.js";

const canvas = document.getElementById("game-canvas");
const hudLevel = document.getElementById("hud-level");
const hudShots = document.getElementById("hud-shots");
const hudScore = document.getElementById("hud-score");
const hudDistance = document.getElementById("hud-distance");
const hudAngle = document.getElementById("hud-angle");
const btnReset = document.getElementById("btn-reset");
const btnNext = document.getElementById("btn-next");
const overlay = document.getElementById("overlay-message");
const overlayTitle = document.getElementById("overlay-title");
const overlayBody = document.getElementById("overlay-body");
const btnOverlayAction = document.getElementById("btn-overlay-action");

const renderer = new CanvasRenderer(canvas);

const state = {
  levelIndex: 0,
  shotsLeft: 0,
  score: 0,
  striker: new Striker(160, 270),
  targets: [],
  obstacles: [],
  particles: [],
  aim: { active: false, x: 0, y: 0 },
  phase: "menu", // menu | playing | won | lost
};

function spawnBurst(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
    const speed = 60 + Math.random() * 140;
    state.particles.push(
      new Particle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, color, 0.45 + Math.random() * 0.25)
    );
  }
}

function loadLevel(index) {
  const level = LEVELS[index % LEVELS.length];
  state.levelIndex = index % LEVELS.length;
  state.shotsLeft = level.shots;
  state.striker = new Striker(level.striker.x, level.striker.y, level.striker.radius);
  state.targets = level.targets.map((t) => new TargetNode(t.x, t.y, t.radius));
  state.obstacles = level.obstacles.map((o) => new Obstacle(o.x, o.y, o.w, o.h));
  state.particles = [];
  state.aim.active = false;
  state.phase = "playing";
  btnNext.hidden = true;
  overlay.hidden = true;
  updateHud(0, 0);
}

function showOverlay(title, body, buttonText, onAction) {
  overlayTitle.textContent = title;
  overlayBody.textContent = body;
  btnOverlayAction.textContent = buttonText;
  btnOverlayAction.onclick = onAction;
  overlay.hidden = false;
}

function updateHud(dist, angleDeg) {
  hudLevel.textContent = LEVELS[state.levelIndex].name;
  hudShots.textContent = String(state.shotsLeft).padStart(2, "0");
  hudScore.textContent = String(state.score).padStart(4, "0");
  hudDistance.textContent = `${dist.toFixed(1)} μm`;
  hudAngle.textContent = `${angleDeg.toFixed(1)}°`;
}

function resolveObstacleCollision(striker, obs) {
  const closestX = Math.max(obs.x, Math.min(striker.x, obs.x + obs.w));
  const closestY = Math.max(obs.y, Math.min(striker.y, obs.y + obs.h));
  const dx = striker.x - closestX;
  const dy = striker.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq < striker.radius * striker.radius) {
    const dist = Math.sqrt(distSq) || 0.001;
    const overlap = striker.radius - dist;
    const nx = dx / dist;
    const ny = dy / dist;

    striker.x += nx * overlap;
    striker.y += ny * overlap;

    const dot = striker.vx * nx + striker.vy * ny;
    if (dot < 0) {
      striker.vx -= (1 + GAME_CONFIG.restitution) * dot * nx;
      striker.vy -= (1 + GAME_CONFIG.restitution) * dot * ny;
      spawnBurst(closestX, closestY, GAME_CONFIG.colors.striker, 8);
    }
  }
}

function update(dt) {
  const { striker, targets, obstacles, particles } = state;

  if (striker.isMoving) {
    striker.x += striker.vx * dt;
    striker.y += striker.vy * dt;

    const damping = Math.pow(GAME_CONFIG.friction, dt * 60);
    striker.vx *= damping;
    striker.vy *= damping;

    // Arena boundary collisions
    if (striker.x - striker.radius < 0) {
      striker.x = striker.radius;
      striker.vx = Math.abs(striker.vx) * GAME_CONFIG.restitution;
    } else if (striker.x + striker.radius > GAME_CONFIG.width) {
      striker.x = GAME_CONFIG.width - striker.radius;
      striker.vx = -Math.abs(striker.vx) * GAME_CONFIG.restitution;
    }

    if (striker.y - striker.radius < 0) {
      striker.y = striker.radius;
      striker.vy = Math.abs(striker.vy) * GAME_CONFIG.restitution;
    } else if (striker.y + striker.radius > GAME_CONFIG.height) {
      striker.y = GAME_CONFIG.height - striker.radius;
      striker.vy = -Math.abs(striker.vy) * GAME_CONFIG.restitution;
    }

    for (const obs of obstacles) {
      resolveObstacleCollision(striker, obs);
    }

    for (const target of targets) {
      if (target.captured) continue;
      const dist = Math.hypot(striker.x - target.x, striker.y - target.y);
      if (dist <= striker.radius + target.radius) {
        target.captured = true;
        state.score += 100;
        spawnBurst(target.x, target.y, GAME_CONFIG.colors.targetCaptured, 18);
      }
    }

    if (Math.hypot(striker.vx, striker.vy) < GAME_CONFIG.stopSpeed) {
      striker.vx = 0;
      striker.vy = 0;
      striker.isMoving = false;

      const allCaptured = targets.every((t) => t.captured);
      if (allCaptured) {
        state.score += state.shotsLeft * 50;
        state.phase = "won";
        btnNext.hidden = false;
        showOverlay(
          "CALIBRATION COMPLETE",
          `All targets captured with ${state.shotsLeft} shot(s) remaining.`,
          "Next Level",
          () => loadLevel(state.levelIndex + 1)
        );
      } else if (state.shotsLeft <= 0) {
        state.phase = "lost";
        showOverlay(
          "OUT OF SHOTS",
          "Re-calibrate your launch vector and try again.",
          "Retry Level",
          () => loadLevel(state.levelIndex)
        );
      }
      updateHud(0, 0);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update(dt);
    if (!particles[i].alive) {
      particles.splice(i, 1);
    }
  }
}

let elapsed = 0;
const engine = new GameEngine(
  (dt) => {
    elapsed += dt;
    update(dt);
  },
  () => renderer.render(state, elapsed)
);

function onPointerDown(e) {
  if (state.phase !== "playing" || state.striker.isMoving || state.shotsLeft <= 0) return;
  const pt = getCanvasPoint(canvas, e.clientX, e.clientY);
  const dist = Math.hypot(pt.x - state.striker.x, pt.y - state.striker.y);
  if (dist <= state.striker.radius * 2.5) {
    state.aim.active = true;
    state.aim.x = pt.x;
    state.aim.y = pt.y;
    canvas.setPointerCapture(e.pointerId);
  }
}

function onPointerMove(e) {
  if (!state.aim.active) return;
  const pt = getCanvasPoint(canvas, e.clientX, e.clientY);
  state.aim.x = pt.x;
  state.aim.y = pt.y;
  const dx = state.striker.x - pt.x;
  const dy = state.striker.y - pt.y;
  const dist = Math.min(Math.hypot(dx, dy), GAME_CONFIG.maxPullDistance);
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  updateHud(dist, angleDeg);
}

function onPointerUp(e) {
  if (!state.aim.active) return;
  state.aim.active = false;
  if (canvas.hasPointerCapture(e.pointerId)) {
    canvas.releasePointerCapture(e.pointerId);
  }

  const dx = state.striker.x - state.aim.x;
  const dy = state.striker.y - state.aim.y;
  const dist = Math.min(Math.hypot(dx, dy), GAME_CONFIG.maxPullDistance);
  if (dist > 10) {
    const angle = Math.atan2(dy, dx);
    const speed = dist * GAME_CONFIG.launchPowerScale;
    state.striker.launch(Math.cos(angle) * speed, Math.sin(angle) * speed);
    state.shotsLeft -= 1;
    updateHud(dist, (angle * 180) / Math.PI);
  }
}

canvas.addEventListener("pointerdown", onPointerDown);
canvas.addEventListener("pointermove", onPointerMove);
canvas.addEventListener("pointerup", onPointerUp);
canvas.addEventListener("pointercancel", onPointerUp);

btnReset.addEventListener("click", () => loadLevel(state.levelIndex));
btnNext.addEventListener("click", () => loadLevel(state.levelIndex + 1));

window.addEventListener("keydown", (e) => {
  if (e.key === "r" || e.key === "R") {
    loadLevel(state.levelIndex);
  } else if (e.code === "Space" && state.phase === "won") {
    e.preventDefault();
    loadLevel(state.levelIndex + 1);
  }
});

// Initialize menu view
loadLevel(0);
state.phase = "menu";
showOverlay(
  "KINETIC MICROMETER",
  "Drag from the cyan striker to measure distance and angle. Release to launch and capture every amber target node.",
  "Start Calibration",
  () => {
    overlay.hidden = true;
    state.phase = "playing";
  }
);
engine.start();
