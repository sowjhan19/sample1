import { GAME_STATE } from "./state.js";

/**
 * Rolling marble controller: moves marbles along elevated tracks and
 * calibrated narrow bridges, handles marble-to-marble collisions,
 * bridge-crossing checks, and water-fall splashes.
 */
export class MarbleSystem {
  constructor(bridgeCalibrator, options = {}) {
    this.bridgeCalibrator = bridgeCalibrator;
    this.waterY = options.waterY ?? 428;
    this.tracks = options.tracks || [
      {
        bridgeId: "B1",
        bridgeSegRange: [2, 4],
        points: [
          { x: 60, y: 150 },
          { x: 195, y: 175 },
          { x: 315, y: 205 },
          { x: 450, y: 212 },
          { x: 585, y: 245 },
          { x: 705, y: 270 },
          { x: 860, y: 315 },
        ],
      },
      {
        bridgeId: "B2",
        bridgeSegRange: [1, 3],
        points: [
          { x: 890, y: 235 },
          { x: 720, y: 265 },
          { x: 580, y: 292 },
          { x: 455, y: 312 },
          { x: 280, y: 332 },
          { x: 100, y: 368 },
        ],
      },
    ];
    this.colors = ["#f59e0b", "#38bdf8", "#fb7185", "#34d399", "#c084fc", "#facc15"];
    this.onSplash = options.onSplash || (() => {});
  }

  spawn(trackIndex = Math.floor(Math.random() * this.tracks.length)) {
    const active = GAME_STATE.marbles.active;
    if (active.length >= GAME_STATE.marbles.maxCount) return null;

    const track = this.tracks[trackIndex % this.tracks.length];
    const start = track.points[0];
    const marble = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      trackIndex: trackIndex % this.tracks.length,
      seg: 0,
      t: 0,
      x: start.x,
      y: start.y,
      vx: 0,
      vy: 0,
      radius: 7 + Math.random() * 2,
      speed: 0.65 + Math.random() * 0.4,
      color: this.colors[Math.floor(Math.random() * this.colors.length)],
      falling: false,
      crossedBridge: false,
    };
    active.push(marble);
    return marble;
  }

  update(dt) {
    const active = GAME_STATE.marbles.active;
    const wind = GAME_STATE.wind.effectiveStrength;
    const baseSpeed = GAME_STATE.marbles.baseSpeed;
    const gravity = GAME_STATE.marbles.gravityFactor;

    for (let i = active.length - 1; i >= 0; i--) {
      const m = active[i];

      if (m.falling) {
        m.vy += 420 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y >= this.waterY) {
          this.onSplash(m.x, this.waterY, m.color);
          active.splice(i, 1);
          this.spawn(m.trackIndex);
        }
        continue;
      }

      const track = this.tracks[m.trackIndex];
      const pts = track.points;
      const a = pts[m.seg];
      const b = pts[m.seg + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const slope = (b.y - a.y) / segLen;

      // Bridge crossing check
      const [startSeg, endSeg] = track.bridgeSegRange;
      const onBridge = m.seg >= startSeg && m.seg <= endSeg;
      if (onBridge && this.bridgeCalibrator) {
        const result = this.bridgeCalibrator.evaluateMarbleCrossing(track.bridgeId, m);
        if (result === "fell") {
          m.falling = true;
          m.vx = ((b.x - a.x) / segLen) * 45;
          m.vy = -25;
          continue;
        }
      } else if (m.seg > endSeg && !m.crossedBridge) {
        m.crossedBridge = true;
        GAME_STATE.marbles.totalCrossings += 1;
        GAME_STATE.progress.score += 100;
        GAME_STATE.progress.percent = Math.min(100, GAME_STATE.progress.percent + 4);
      }

      const stepSpeed = m.speed * (0.75 + wind * 0.65 + Math.max(0, slope) * gravity);
      m.t += (dt * stepSpeed * baseSpeed) / segLen;

      if (m.t >= 1) {
        m.t = 0;
        m.seg += 1;
        if (m.seg >= pts.length - 1) {
          m.seg = 0;
          m.crossedBridge = false;
        }
      }

      const p0 = pts[m.seg];
      const p1 = pts[m.seg + 1];
      m.x = p0.x + (p1.x - p0.x) * m.t;
      m.y = p0.y + (p1.y - p0.y) * m.t - m.radius - 2;
    }

    this.resolveMarbleCollisions();
  }

  /** Detect and separate overlapping rolling marbles. */
  resolveMarbleCollisions() {
    const active = GAME_STATE.marbles.active;
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      if (a.falling) continue;
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j];
        if (b.falling) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.radius + b.radius;
        if (dist > 0 && dist < minDist) {
          GAME_STATE.marbles.collisions += 1;
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          // Swap slight speed along track so they bounce cleanly
          const tmp = a.speed;
          a.speed = Math.max(0.35, b.speed * 0.96);
          b.speed = Math.max(0.35, tmp * 1.04);
        }
      }
    }
  }

  render(ctx) {
    for (const m of GAME_STATE.marbles.active) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(m.x - 2, m.y - 2, 1, m.x, m.y, m.radius);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, m.color);
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }
}
