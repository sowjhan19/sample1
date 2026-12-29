export const GAME_CONFIG = {
  width: 960,
  height: 540,
  gridSize: 40,
  friction: 0.985,
  stopSpeed: 6,
  maxPullDistance: 180,
  launchPowerScale: 4.8,
  restitution: 0.82,
  colors: {
    bg: "#0a0f16",
    gridMinor: "rgba(56, 189, 248, 0.06)",
    gridMajor: "rgba(56, 189, 248, 0.14)",
    ruler: "rgba(127, 142, 163, 0.55)",
    striker: "#38bdf8",
    strikerGlow: "rgba(56, 189, 248, 0.35)",
    target: "#f59e0b",
    targetCaptured: "#10b981",
    obstacle: "#1e293b",
    obstacleBorder: "#475569",
    aimLine: "rgba(56, 189, 248, 0.75)",
    text: "#e6edf3",
  },
};

export const LEVELS = [
  {
    name: "01",
    shots: 5,
    striker: { x: 160, y: 270, radius: 16 },
    targets: [
      { x: 640, y: 270, radius: 18 },
      { x: 760, y: 170, radius: 16 },
      { x: 760, y: 370, radius: 16 },
    ],
    obstacles: [
      { x: 430, y: 200, w: 28, h: 140 },
    ],
  },
  {
    name: "02",
    shots: 6,
    striker: { x: 140, y: 420, radius: 16 },
    targets: [
      { x: 480, y: 140, radius: 16 },
      { x: 780, y: 140, radius: 16 },
      { x: 780, y: 390, radius: 18 },
    ],
    obstacles: [
      { x: 300, y: 260, w: 24, h: 200 },
      { x: 560, y: 190, w: 120, h: 24 },
    ],
  },
  {
    name: "03",
    shots: 6,
    striker: { x: 480, y: 450, radius: 16 },
    targets: [
      { x: 180, y: 120, radius: 16 },
      { x: 480, y: 100, radius: 18 },
      { x: 780, y: 120, radius: 16 },
      { x: 280, y: 270, radius: 14 },
      { x: 680, y: 270, radius: 14 },
    ],
    obstacles: [
      { x: 380, y: 220, w: 200, h: 22 },
      { x: 180, y: 320, w: 140, h: 20 },
      { x: 640, y: 320, w: 140, h: 20 },
    ],
  },
];
