export const CONFIG = {
  // Logical board dimensions (scaled to fit canvas)
  boardWidth: 1000,
  boardHeight: 600,
  gridMinor: 25,
  gridMajor: 100,

  // Physics parameters
  friction: 0.985,
  stopSpeed: 4,
  maxDragDistance: 160,
  impulseScale: 4.5,
  restitution: 0.88,

  // Unit settings
  unitRadius: 20,
  coreRadius: 34,

  // Palette
  colors: {
    bg: "#090e14",
    gridMinor: "rgba(56, 189, 248, 0.08)",
    gridMajor: "rgba(56, 189, 248, 0.22)",
    ruler: "rgba(142, 160, 181, 0.55)",
    alpha: "#38bdf8",
    beta: "#f59e0b",
    core: "#34d399",
    vector: "#e2e8f0",
  },
};
