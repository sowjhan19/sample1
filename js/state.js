/**
 * Centralized custom state variables for Kinetic Micrometer:
 * - screw-thimbles
 * - micrometer mechanisms
 * - bridge alignment
 * - marble movement
 * - water levels
 * - wind conditions
 */

export function createInitialState() {
  return {
    // 1. Screw-Thimble Controls
    screwThimbles: {
      a: {
        id: "T-A",
        positionMm: 12.5,
        targetMm: 12.5,
        minMm: 0.0,
        maxMm: 25.0,
        pitchMmPerTurn: 0.5,
        rotationRad: 0,
        locked: false,
      },
      b: {
        id: "T-B",
        positionMm: 11.0,
        targetMm: 14.0,
        minMm: 0.0,
        maxMm: 25.0,
        pitchMmPerTurn: 0.5,
        rotationRad: 0,
        locked: false,
      },
    },

    // 2. Micrometer Mechanism State
    micrometer: {
      spindleOffsetMm: 0.0,
      anvilGapMm: 12.5,
      vernierReadingMm: 0.0,
      pullDistance: 0.0,
      pullAngleDeg: 0.0,
      calibrated: false,
      toleranceMm: 1.2,
    },

    // 3. Bridge Alignment State
    bridges: [
      { id: "B1", label: "North Span", alignmentError: 0.0, swayOffset: 0.0, status: "CALIBRATED" },
      { id: "B2", label: "Center Span", alignmentError: 3.0, swayOffset: 0.0, status: "ALIGNING" },
      { id: "B3", label: "South Span", alignmentError: 1.5, swayOffset: 0.0, status: "ALIGNING" },
    ],

    // 4. Marble Movement State
    marbles: {
      active: [],
      maxCount: 30,
      baseSpeed: 115,
      gravityFactor: 1.1,
      totalCrossings: 0,
      collisions: 0,
    },

    // 5. Water Level & Flow State
    water: {
      levelPct: 35.0,
      baseLevelPct: 35.0,
      riseIntervalSec: 10.0,
      riseTimerSec: 10.0,
      riseStepPct: 8.0,
      levelMm: 70.0,
      surfaceY: 417.0,
      minPct: 15.0,
      maxPct: 98.0,
      floodWarningPct: 78.0,
      isFlooding: false,
      flowRate: 1.0,
      wavePhase: 0.0,
      wheelAngleRad: 0.0,
      wheelRpm: 0.0,
    },

    // Lower Control Levers (submerged when water.surfaceY <= lever.y)
    controlLevers: [
      { id: "L1", label: "Lower Drain Lever", y: 405, submerged: false, usable: true },
      { id: "L2", label: "South Gate Lever", y: 375, submerged: false, usable: true },
      { id: "L3", label: "Main Valve Lever", y: 345, submerged: false, usable: true },
    ],

    // 6. Wind Condition State
    wind: {
      baseStrength: 0.55, // 0.0 - 1.0
      gustBoost: 0.0,
      effectiveStrength: 0.55,
      directionDeg: 0.0,
      turbulence: 0.08,
      turbineAngleRad: 0.0,
    },

    // Core Gameplay Progress & Timers
    timer: {
      countdownSec: 180.0,
      elapsedSec: 0.0,
      isPaused: false,
    },
    progress: {
      percent: 0.0,
      calibratedBridges: 0,
      totalBridges: 3,
      score: 0,
    },
  };
}

export const GAME_STATE = createInitialState();

export function setScrewThimblePosition(key, mm) {
  const thimble = GAME_STATE.screwThimbles[key];
  if (!thimble || thimble.locked) return;

  const clamped = Math.max(thimble.minMm, Math.min(thimble.maxMm, mm));
  thimble.positionMm = clamped;
  thimble.rotationRad = (clamped / thimble.pitchMmPerTurn) * Math.PI * 2;
  syncMicrometerMechanism();
}

export function syncMicrometerMechanism() {
  const { a, b } = GAME_STATE.screwThimbles;
  const micro = GAME_STATE.micrometer;

  micro.spindleOffsetMm = a.positionMm;
  micro.anvilGapMm = Math.abs(b.positionMm - a.positionMm);
  micro.vernierReadingMm = Number(((a.positionMm + b.positionMm) / 2).toFixed(2));
  micro.calibrated =
    Math.abs(a.positionMm - a.targetMm) <= micro.toleranceMm &&
    Math.abs(b.positionMm - b.targetMm) <= micro.toleranceMm;
}

export function updateWindState(dt) {
  const w = GAME_STATE.wind;
  const t = GAME_STATE.timer.elapsedSec;

  if (w.gustBoost > 0) {
    w.gustBoost = Math.max(0, w.gustBoost - dt * 0.45);
  }
  w.effectiveStrength = Math.max(
    0.05,
    w.baseStrength + w.gustBoost + Math.sin(t * 0.8) * w.turbulence
  );
  w.turbineAngleRad += dt * (0.4 + w.effectiveStrength * 2.6);
}

export function updateWaterState(dt) {
  const water = GAME_STATE.water;
  const t = GAME_STATE.timer.elapsedSec;
  const wind = GAME_STATE.wind.effectiveStrength;

  // Step water level upward every 10 seconds
  water.riseTimerSec -= dt;
  if (water.riseTimerSec <= 0) {
    water.riseTimerSec += water.riseIntervalSec;
    water.baseLevelPct = Math.min(water.maxPct, water.baseLevelPct + water.riseStepPct);
  }

  water.levelPct = Math.max(
    water.minPct,
    Math.min(water.maxPct, water.baseLevelPct + Math.sin(t * 0.45) * 4 + wind * 6)
  );
  water.levelMm = Math.round(water.levelPct * 2);
  // Maps water level % to canvas Y coordinate (higher % = higher water = smaller Y)
  water.surfaceY = 475 - (water.levelPct / 100) * 165;
  water.isFlooding = water.levelPct >= water.floodWarningPct;

  // Submerge lower control levers when water reaches their Y coordinate
  for (const lever of GAME_STATE.controlLevers) {
    lever.submerged = water.surfaceY <= lever.y;
    lever.usable = !lever.submerged;
  }

  water.flowRate = 0.5 + wind * 1.5;
  water.wavePhase = (water.wavePhase + dt * (28 + wind * 65)) % 60;
  water.wheelAngleRad += dt * (0.35 + wind * 1.1);
  water.wheelRpm = Number(((0.35 + wind * 1.1) * 60 / (Math.PI * 2)).toFixed(1));
}

export function updateBridgeAlignment(dt) {
  const { a, b } = GAME_STATE.screwThimbles;
  const tol = GAME_STATE.micrometer.toleranceMm;
  const wind = GAME_STATE.wind.effectiveStrength;
  const t = GAME_STATE.timer.elapsedSec;

  const errA = Math.abs(a.positionMm - a.targetMm);
  const errB = Math.abs(b.positionMm - b.targetMm);
  const errC = (errA + errB) / 2 + (wind > 0.9 ? 1.8 : 0);
  const errors = [errA, errB, errC];

  let calibratedCount = 0;
  GAME_STATE.bridges.forEach((bridge, i) => {
    bridge.alignmentError = Number(errors[i].toFixed(2));
    bridge.swayOffset = Math.sin(t * 2.2 + i) * (1.5 + wind * 4);
    if (errors[i] <= tol) {
      bridge.status = "CALIBRATED";
      calibratedCount += 1;
    } else if (errors[i] <= tol * 2.9) {
      bridge.status = "ALIGNING";
    } else {
      bridge.status = "DRIFTING";
    }
  });

  GAME_STATE.progress.calibratedBridges = calibratedCount;
  if (calibratedCount > 0) {
    GAME_STATE.progress.percent = Math.min(
      100,
      GAME_STATE.progress.percent + dt * calibratedCount * 1.4
    );
  }
}

export function resetGameState() {
  const fresh = createInitialState();
  Object.assign(GAME_STATE, fresh);
}
