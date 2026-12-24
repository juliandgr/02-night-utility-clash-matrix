/**
 * Conceptual ASCE 38-22 Subsurface Utility Engineering (SUE) & Vertical Clash Matrix
 * (educational visualization only).
 *
 * Models a proposed 24-in (2.0 ft OD) RCP storm drain trench advancing longitudinally
 * across 5 perpendicular APWA color-coded urban utilities:
 *   - Red:    13.8 kV Electric Duct Bank (shallow, 3.2 ft crown cover)
 *   - Orange: Fiber Optic Telecom Conduit (4.1 ft crown cover)
 *   - Yellow: 6-in High-Pressure Steel Gas Main (5.2 ft crown cover)
 *   - Blue:   12-in Ductile Iron Water Main (6.4 ft crown cover)
 *   - Green:  15-in VCP Sanitary Sewer (8.6 ft crown cover)
 *
 * SUE Quality Levels (ASCE 38-22):
 *   - QL-D: Records only (vertical uncertainty ±1.5 ft, horizontal ±2.5 ft)
 *   - QL-B: 811 Surface geophysics / paint marks (horizontal ±1.0 ft, vertical still ±1.1 ft!)
 *   - QL-A: Hydrovac potholing / test holes (exact daylighted depth, ±0.1 ft)
 */

export const UTILITIES = [
  {
    id: 'electric',
    name: '13.8 kV Electric',
    apwaColor: '#E54238',
    xWorld: -12.0,
    stationPct: 18,
    crownDepthFt: 2.6,
    diameterFt: 0.9,
    hazardType: 'arc',
  },
  {
    id: 'telecom',
    name: 'Fiber Telecom',
    apwaColor: '#F0882C',
    xWorld: -6.0,
    stationPct: 35,
    crownDepthFt: 3.6,
    diameterFt: 0.6,
    hazardType: 'cut',
  },
  {
    id: 'gas',
    name: '6" HP Gas Main',
    apwaColor: '#F2C529',
    xWorld: 0.0,
    stationPct: 52,
    crownDepthFt: 4.5,
    diameterFt: 0.55,
    hazardType: 'gas',
  },
  {
    id: 'water',
    name: '12" Water Main',
    apwaColor: '#2E8CE6',
    xWorld: 6.2,
    stationPct: 70,
    crownDepthFt: 5.5,
    diameterFt: 1.0,
    hazardType: 'geyser',
  },
  {
    id: 'sewer',
    name: '15" Sanitary Sewer',
    apwaColor: '#36B368',
    xWorld: 12.2,
    stationPct: 86,
    crownDepthFt: 11.2,
    diameterFt: 1.25,
    hazardType: 'sewer',
  },
];

export const SUE_META = {
  'QL-D': { label: 'QL-D (Records Only)', vertUncFt: 1.5, horizUncFt: 2.4, verified: false },
  'QL-B': { label: 'QL-B (811 Paint)', vertUncFt: 1.1, horizUncFt: 1.0, verified: false },
  'QL-A': { label: 'QL-A (Hydrovac)', vertUncFt: 0.1, horizUncFt: 0.15, verified: true },
};

export function evaluateUtilityMatrix(state) {
  const sue = SUE_META[state.sueLevel] || SUE_META['QL-B'];
  const rcpDiaFt = 2.0; // Proposed 24-in RCP storm drain OD
  const rcpInvertFt = state.pipeInvertFt;
  const rcpCrownFt = rcpInvertFt - rcpDiaFt;

  // Trench excavation front reaches up to stationPct
  const activeStation = state.excavationPct;

  const results = UTILITIES.map((u) => {
    const uTop = u.crownDepthFt;
    const uBot = u.crownDepthFt + u.diameterFt;

    // Exact clear vertical separation between outer walls of new 24-in RCP and crossing utility
    // Positive = separated; Negative = direct physical intersection (CLASH!)
    let clearFt;
    if (rcpCrownFt >= uBot) {
      // New storm pipe passes BELOW crossing utility
      clearFt = rcpCrownFt - uBot;
    } else if (uTop >= rcpInvertFt) {
      // New storm pipe passes ABOVE crossing utility
      clearFt = uTop - rcpInvertFt;
    } else {
      // Direct physical overlap!
      const overlap = Math.min(rcpInvertFt, uBot) - Math.max(rcpCrownFt, uTop);
      clearFt = -overlap;
    }

    const reached = activeStation >= u.stationPct - 4;
    const exposedInTrench = reached && rcpInvertFt >= uTop;

    // Conservative clearance accounting for SUE vertical uncertainty envelope
    const worstCaseClearFt = clearFt - sue.vertUncFt;

    let status = 'ok';
    if (clearFt < 0 && reached) {
      status = 'strike'; // active physical strike!
    } else if (clearFt < 0) {
      status = 'clash'; // planned grade clashes ahead of excavator
    } else if (clearFt < state.minClearanceFt) {
      status = 'tight';
    } else if (!sue.verified && worstCaseClearFt < state.minClearanceFt) {
      status = 'unverified';
    }

    // Check if an exposed crossing pipe overhead lacks hanger support
    const needsSupport = exposedInTrench && clearFt >= 0 && !state.shoringSupport;

    return {
      ...u,
      uTop,
      uBot,
      clearFt,
      worstCaseClearFt,
      reached,
      exposedInTrench,
      needsSupport,
      status,
    };
  });

  // Find worst / governing utility conflict
  const struck = results.find((r) => r.status === 'strike') || null;
  const clashed = results.find((r) => r.status === 'clash') || null;
  const tight = results.find((r) => r.status === 'tight') || null;
  const unsupported = results.find((r) => r.needsSupport) || null;
  const unverified = results.find((r) => r.status === 'unverified') || null;

  // Closest utility vertically across the corridor
  const closest = results.reduce((best, r) => (r.clearFt < best.clearFt ? r : best), results[0]);

  let overallStatus = 'ok';
  let statusLabel = 'Clear & Verified';
  let advisory = `All 5 APWA crossings maintain ≥ ${state.minClearanceFt.toFixed(1)} ft vertical separation under QL-A hydrovac verification with OSHA shoring active.`;

  if (struck) {
    overallStatus = 'fail';
    statusLabel = `STRIKE: ${struck.name}`;
    advisory = `Active trench at ${rcpInvertFt.toFixed(1)} ft invert directly struck ${struck.name} (${struck.uTop.toFixed(1)}–${struck.uBot.toFixed(1)} ft). Stop digging, adjust storm grade, and pothole to QL-A.`;
  } else if (clashed) {
    overallStatus = 'fail';
    statusLabel = `CLASH AHEAD: ${clashed.name}`;
    advisory = `Proposed 24" RCP grade (${rcpCrownFt.toFixed(1)}–${rcpInvertFt.toFixed(1)} ft) directly intersects ${clashed.name} ahead. Lower or raise pipe invert before advancing trench.`;
  } else if (unsupported) {
    overallStatus = 'warn';
    statusLabel = 'Unsupported Crossing';
    advisory = `${unsupported.name} is exposed spanning the open trench without overhead steel hanger support. Enable OSHA Shoring & Hangers.`;
  } else if (tight) {
    overallStatus = 'warn';
    statusLabel = 'Tight Clearance';
    advisory = `Vertical separation to ${tight.name} is ${tight.clearFt.toFixed(2)} ft (< ${state.minClearanceFt.toFixed(1)} ft ref). Review concrete cradle or utility relocation with EOR.`;
  } else if (unverified) {
    overallStatus = 'warn';
    statusLabel = `Blind Dig (${state.sueLevel})`;
    advisory = `${sue.label} carries ±${sue.vertUncFt.toFixed(1)} ft vertical uncertainty overlapping ${unverified.name}. Switch to QL-A Hydrovac Potholing to verify exact depth.`;
  }

  return {
    sue,
    rcpCrownFt,
    rcpInvertFt,
    rcpDiaFt,
    utilities: results,
    struck,
    clashed,
    closest,
    overallStatus,
    statusLabel,
    advisory,
  };
}
