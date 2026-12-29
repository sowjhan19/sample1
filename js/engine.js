import { CONFIG } from "./config.js";
import { distance } from "./utils.js";

export function stepPhysics(state, dt) {
  let anyMoving = false;
  const { boardWidth: w, boardHeight: h, friction, stopSpeed, restitution } = CONFIG;

  for (const unit of state.units) {
    unit.x += unit.vx * dt;
    unit.y += unit.vy * dt;

    unit.vx *= friction;
    unit.vy *= friction;

    // Wall collisions
    if (unit.x - unit.radius < 0) {
      unit.x = unit.radius;
      unit.vx = Math.abs(unit.vx) * restitution;
    } else if (unit.x + unit.radius > w) {
      unit.x = w - unit.radius;
      unit.vx = -Math.abs(unit.vx) * restitution;
    }

    if (unit.y - unit.radius < 0) {
      unit.y = unit.radius;
      unit.vy = Math.abs(unit.vy) * restitution;
    } else if (unit.y + unit.radius > h) {
      unit.y = h - unit.radius;
      unit.vy = -Math.abs(unit.vy) * restitution;
    }

    const speed = Math.hypot(unit.vx, unit.vy);
    if (speed < stopSpeed) {
      unit.vx = 0;
      unit.vy = 0;
    } else {
      anyMoving = true;
    }
  }

  // Unit-to-unit elastic collisions
  for (let i = 0; i < state.units.length; i++) {
    for (let j = i + 1; j < state.units.length; j++) {
      const a = state.units[i];
      const b = state.units[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;

      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) / 2;

        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;

        if (velAlongNormal < 0) {
          const jImpulse =
            (-(1 + restitution) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
          const ix = jImpulse * nx;
          const iy = jImpulse * ny;
          a.vx -= ix / a.mass;
          a.vy -= iy / a.mass;
          b.vx += ix / b.mass;
          b.vy += iy / b.mass;
        }
      }
    }
  }

  return anyMoving;
}

export function scoreCoreControl(state) {
  for (const unit of state.units) {
    if (distance(unit, state.core) <= state.core.radius + unit.radius) {
      state.scores[unit.team] += 1;
    }
  }
}
