export class Striker {
  constructor(x, y, radius = 16) {
    this.startX = x;
    this.startY = y;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = radius;
    this.isMoving = false;
  }

  reset() {
    this.x = this.startX;
    this.y = this.startY;
    this.vx = 0;
    this.vy = 0;
    this.isMoving = false;
  }

  launch(vx, vy) {
    this.vx = vx;
    this.vy = vy;
    this.isMoving = true;
  }
}

export class TargetNode {
  constructor(x, y, radius = 16) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.captured = false;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }
}

export class Obstacle {
  constructor(x, y, w, h) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, life = 0.5) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.94;
    this.vy *= 0.94;
    this.life -= dt;
  }

  get alive() {
    return this.life > 0;
  }
}
