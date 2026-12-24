import * as THREE from 'three';
import { UTILITIES } from './utilityMath.js';

function matteMat(color, roughness = 0.88, metalness = 0.04, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness,
    metalness,
    ...extra,
  });
}

// Vertical depth scale: 1.0 ft below road surface = 0.85 scene units
const DEPTH_SCALE = 0.85;
const Y_ROAD = 0.0;
const Y_WALK = 0.48;

export function depthToY(depthFt) {
  return Y_ROAD - depthFt * DEPTH_SCALE;
}

/**
 * Ground-Up Redesign — Floodlit Nighttime Urban Corridor SUE & Utility Clash Cutaway Diorama.
 * Features:
 * - Architectural midnight framing + 4-layer geological cutaway slab with toggleable X-Ray front soil wall
 * - 4 detailed nighttime downtown storefronts (warm lit display windows, awnings, rooftop HVAC, streetlamps)
 * - Wet dark asphalt corridor with APWA 811 spray-paint marks, MUTCD barrels, glowing Arrow Board & 2 Light Towers
 * - 5 perpendicular APWA color-coded buried utilities (Electric, Telecom, HP Gas, Water Main, Sanitary Sewer)
 *   with live ASCE 38-22 SUE uncertainty clouds, QL-A hydrovac daylighting pothole shafts & steel hanger beams
 * - Longitudinal 24-in concrete RCP storm pipe + laser alignment preview + crushed stone bedding + OSHA trench box
 * - Detailed tracked excavator + Hydrovac vacuum truck (QL-A) + distinct physical strike VFX (arc, gas plume, water geyser)
 */
export function buildUtilityClashDiorama(scene, options = {}) {
  const isMobile = Boolean(options.isMobile);

  // Crisp midnight architectural framing
  scene.background = new THREE.Color('#151D27');
  scene.fog = new THREE.Fog('#151D27', 95, 225);

  // Cool blue-indigo moonlight fill + warm sodium/LED work-zone key light
  const hemiLight = new THREE.HemisphereLight('#7CA1C4', '#2A231E', 0.85);
  scene.add(hemiLight);

  const workKey = new THREE.DirectionalLight('#FFE4BD', 2.15);
  workKey.position.set(24, 38, 28);
  workKey.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  workKey.shadow.mapSize.set(shadowSize, shadowSize);
  workKey.shadow.camera.near = 8;
  workKey.shadow.camera.far = 135;
  const sd = 30;
  workKey.shadow.camera.left = -sd;
  workKey.shadow.camera.right = sd;
  workKey.shadow.camera.top = sd;
  workKey.shadow.camera.bottom = -sd;
  workKey.shadow.bias = -0.00045;
  workKey.shadow.normalBias = 0.04;
  scene.add(workKey);

  const moonRim = new THREE.DirectionalLight('#6A98CC', 0.72);
  moonRim.position.set(-28, 22, -24);
  scene.add(moonRim);

  // =========================================================================
  // 1. LAYERED GEOLOGICAL CUTAWAY SLAB (SOLID BACK + X-RAY FRONT CUTAWAY!)
  // =========================================================================
  const SLAB_W = 46;
  const Z_NORTH = -13.5;
  const Z_TRENCH_N = -1.6;
  const Z_TRENCH_S = 2.0;
  const Z_SOUTH = 11.2;

  // Solid deep bedrock floor across entire slab (y from -11.2 to -9.6)
  const bedrock = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 1.6, Z_SOUTH - Z_NORTH),
    matteMat('#2E343C', 0.96, 0.02)
  );
  bedrock.position.set(0, -10.4, (Z_NORTH + Z_SOUTH) * 0.5);
  scene.add(bedrock);

  // Solid North Subsurface Mass (behind the trench: z from Z_NORTH to Z_TRENCH_N)
  const northD = Z_TRENCH_N - Z_NORTH;
  const northZ = (Z_NORTH + Z_TRENCH_N) * 0.5;
  const strataDefs = [
    { yTop: -0.20, yBot: -1.35, color: '#7D8287' }, // Crushed stone aggregate base
    { yTop: -1.35, yBot: -4.40, color: '#785A43' }, // Urban sandy fill
    { yTop: -4.40, yBot: -9.60, color: '#524034' }, // Dense clay subgrade
  ];
  strataDefs.forEach(({ yTop, yBot, color }) => {
    const h = yTop - yBot;
    const m = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, h, northD), matteMat(color, 0.94, 0.02));
    m.position.set(0, (yTop + yBot) * 0.5, northZ);
    m.receiveShadow = true;
    scene.add(m);
  });

  // Front Cutaway Soil Wall (south of trench: z from Z_TRENCH_S to Z_SOUTH) — toggles X-Ray transparency!
  const southD = Z_SOUTH - Z_TRENCH_S;
  const southZ = (Z_TRENCH_S + Z_SOUTH) * 0.5;
  const xrayMats = [];
  strataDefs.forEach(({ yTop, yBot, color }) => {
    const h = yTop - yBot;
    const mat = new THREE.MeshStandardMaterial({
      color,
      flatShading: true,
      roughness: 0.92,
      metalness: 0.02,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    xrayMats.push(mat);
    const m = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, h, southD), mat);
    m.position.set(0, (yTop + yBot) * 0.5, southZ);
    scene.add(m);
  });

  // Wet Nighttime Asphalt Road Surface (north lane solid, south lane X-ray-aware, open slot over trench!)
  const wetAsphaltMat = matteMat('#2C333B', 0.36, 0.14); // glossy wet drizzle sheen!
  const roadNorth = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 0.22, 4.4), wetAsphaltMat);
  roadNorth.position.set(0, -0.10, -3.8);
  roadNorth.receiveShadow = true;
  scene.add(roadNorth);

  const roadSouthMat = new THREE.MeshStandardMaterial({
    color: '#2C333B',
    flatShading: true,
    roughness: 0.36,
    metalness: 0.14,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  xrayMats.push(roadSouthMat);
  const roadSouth = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 0.22, southD), roadSouthMat);
  roadSouth.position.set(0, -0.10, southZ);
  scene.add(roadSouth);

  // Unexcavated asphalt cover strip over the trench AHEAD of the excavator!
  const unexcavatedCover = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, Z_TRENCH_S - Z_TRENCH_N), wetAsphaltMat);
  unexcavatedCover.position.set(0, -0.10, (Z_TRENCH_N + Z_TRENCH_S) * 0.5);
  unexcavatedCover.receiveShadow = true;
  scene.add(unexcavatedCover);

  // Crisp painted road lane lines & double yellow centerline
  const stripeWhite = new THREE.MeshBasicMaterial({ color: '#DCE4EC' });
  const stripeYellow = new THREE.MeshBasicMaterial({ color: '#E6B635' });
  const centerY = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W - 0.5, 0.025, 0.16), stripeYellow);
  centerY.position.set(0, 0.02, -1.85);
  scene.add(centerY);

  for (let x = -20; x <= 20; x += 4.5) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.025, 0.14), stripeWhite);
    dash.position.set(x, 0.02, -5.2);
    scene.add(dash);
  }

  // =========================================================================
  // 2. NORTH URBAN SIDEWALK, 4 WARM-LIT DOWNTOWN STOREFRONTS & STREETLAMPS
  // =========================================================================
  const concMat = matteMat('#9FA5AC', 0.86, 0.04);
  const darkMetal = matteMat('#272E36', 0.58, 0.48);
  const creamMat = matteMat('#CFC7B4', 0.88, 0.03);
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: '#FFD98E',
    emissive: '#E59D3B',
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.15,
    flatShading: true,
  });
  const dimWindowMat = matteMat('#2C4359', 0.30, 0.35);

  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 0.50, 7.5), concMat);
  sidewalk.position.set(0, 0.23, -9.75);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  function addNightBuilding(x, w, h, wallHex, awningHex, seed) {
    const g = new THREE.Group();
    g.position.set(x, Y_WALK, -11.2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4.2), matteMat(wallHex, 0.9, 0.02));
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.34, 4.56), creamMat);
    cornice.position.y = h + 0.14;
    g.add(cornice);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(w - 1.0, 0.20, 1.35), matteMat(awningHex, 0.78, 0.05));
    awning.position.set(0, 2.7, 2.7);
    awning.rotation.x = 0.28;
    g.add(awning);

    const bays = Math.max(2, Math.floor(w / 3.1));
    for (let i = 0; i < bays; i++) {
      const wx = -w / 2 + (w / bays) * (i + 0.5);
      const shopWin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.65, 0.12), warmWindowMat);
      shopWin.position.set(wx, 1.35, 2.12);
      g.add(shopWin);

      const upWin = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 1.5, 0.12),
        (i + seed) % 2 === 0 ? warmWindowMat : dimWindowMat
      );
      upWin.position.set(wx, 4.75, 2.12);
      g.add(upWin);
    }

    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 1.4), matteMat('#6E767E', 0.8, 0.25));
    hvac.position.set(w * 0.2, h + 0.45, -0.3);
    g.add(hvac);
    scene.add(g);
  }

  addNightBuilding(-16.5, 10.6, 6.8, '#6B4339', '#24524C', 1);
  addNightBuilding( -5.2, 10.2, 8.2, '#7D766B', '#8C3B31', 2);
  addNightBuilding(  5.6, 10.4, 7.2, '#516270', '#2B4E70', 3);
  addNightBuilding( 16.8, 10.6, 6.4, '#6A564A', '#3B5C47', 4);

  // Warm streetlamps & city trees along the north sidewalk
  const glowLampMat = new THREE.MeshBasicMaterial({ color: '#FFEBB3' });
  [-19, -8.5, 2.5, 13.5, 21].forEach((lx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.8, 6), darkMetal);
    pole.position.set(lx, Y_WALK + 2.4, -6.5);
    scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.30, 8, 6), glowLampMat);
    bulb.position.set(lx, Y_WALK + 4.95, -6.5);
    scene.add(bulb);
  });

  // =========================================================================
  // 3. 5 PERPENDICULAR APWA UTILITIES + SUE UNCERTAINTY CLOUDS + HYDROVAC SHAFTS
  // =========================================================================
  const utilityVisuals = UTILITIES.map((u) => {
    const yCenter = depthToY(u.crownDepthFt + u.diameterFt * 0.5);
    const radius = (u.diameterFt * DEPTH_SCALE) * 0.5;
    const pipeLen = Z_SOUTH - Z_TRENCH_N + 1.8;
    const pipeZ = (Z_TRENCH_N + Z_SOUTH) * 0.5 - 0.6;

    const pipeMat = matteMat(u.apwaColor, 0.42, 0.26);
    let pipeMesh;
    if (u.id === 'electric') {
      // Concrete-encased red 13.8kV duct bank (rectangular profile!)
      pipeMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, u.diameterFt * DEPTH_SCALE, pipeLen), pipeMat);
    } else {
      pipeMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, pipeLen, 12).rotateX(Math.PI / 2),
        pipeMat
      );
    }
    pipeMesh.position.set(u.xWorld, yCenter, pipeZ);
    scene.add(pipeMesh);

    // Glowing APWA 811 paint stripe & locator pin flag on the asphalt (visible in QL-B & QL-A, hidden in QL-D!)
    const paintGroup = new THREE.Group();
    const paintMat = new THREE.MeshBasicMaterial({ color: u.apwaColor });
    const paintMark = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 5.2), paintMat);
    paintMark.position.set(u.xWorld, 0.03, -3.8);
    paintGroup.add(paintMark);

    const flagPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 4), matteMat('#C8D0D8'));
    flagPost.position.set(u.xWorld + 0.32, 0.38, -5.6);
    paintGroup.add(flagPost);
    const flagRect = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.04), paintMat);
    flagRect.position.set(u.xWorld + 0.52, 0.62, -5.6);
    paintGroup.add(flagRect);
    scene.add(paintGroup);

    // Translucent SUE Uncertainty Cloud (scales vertically with ASCE 38-22 QL-D / QL-B / QL-A!)
    const uncMat = new THREE.MeshBasicMaterial({
      color: u.apwaColor,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const uncCloud = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, pipeLen - 1.2), uncMat);
    uncCloud.position.set(u.xWorld, yCenter, pipeZ);
    scene.add(uncCloud);

    // QL-A Circular Hydrovac Pothole Daylighting Shaft (vertical test hole down to pipe crown!)
    const potGroup = new THREE.Group();
    const shaftH = Math.max(0.5, u.crownDepthFt * DEPTH_SCALE);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, shaftH, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#45E0A8', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    shaft.position.set(u.xWorld, -shaftH * 0.5, 0.2);
    potGroup.add(shaft);
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.08, 6, 14).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#45E0A8' })
    );
    collar.position.set(u.xWorld, 0.05, 0.2);
    potGroup.add(collar);
    scene.add(potGroup);

    // Overhead Steel I-Beam Utility Support Hanger + Nylon Slings (when exposed in trench & shoring ON)
    const hangerGroup = new THREE.Group();
    const iBeam = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 5.4), matteMat('#D9A226', 0.55, 0.38));
    iBeam.position.set(u.xWorld, 0.24, 0.2);
    hangerGroup.add(iBeam);
    const slingH = Math.max(0.5, u.crownDepthFt * DEPTH_SCALE);
    [-1.1, 1.1].forEach((sz) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.10, slingH, 0.14), matteMat('#E65B3A'));
      strap.position.set(u.xWorld, -slingH * 0.5 + 0.15, 0.2 + sz);
      hangerGroup.add(strap);
    });
    hangerGroup.visible = false;
    scene.add(hangerGroup);

    // Pulsing Conflict / Strike Halo Ring around the crossing at trench centerline
    const haloMat = new THREE.MeshBasicMaterial({ color: '#F04E40', transparent: true, opacity: 0.0, side: THREE.DoubleSide });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.55, 0.12, 6, 16), haloMat);
    halo.position.set(u.xWorld, yCenter, 0.2);
    scene.add(halo);

    return { u, yCenter, radius, pipeMesh, paintGroup, uncCloud, uncMat, potGroup, hangerGroup, halo, haloMat };
  });

  // =========================================================================
  // 4. PROPOSED 24-IN RCP STORM DRAIN, CRUSHED STONE BEDDING & OSHA TRENCH BOX
  // =========================================================================
  const Z_PIPE = 0.2;
  const rcpDiaU = 2.0 * DEPTH_SCALE; // 1.70 units OD

  // Crushed stone trench bedding layer (dynamically extends from x = -18.5 to xExcavator)
  const beddingMesh = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.36, 3.2), matteMat('#8E949A', 0.94, 0.03));
  scene.add(beddingMesh);

  // Installed Concrete 24-in RCP Storm Drain Pipe (behind excavator)
  const rcpInstalled = new THREE.Mesh(
    new THREE.CylinderGeometry(rcpDiaU * 0.5, rcpDiaU * 0.5, 1.0, 14).rotateZ(Math.PI / 2),
    matteMat('#C8CDD1', 0.84, 0.06)
  );
  scene.add(rcpInstalled);

  // Planned Grade Laser Alignment Preview Tube (ahead of excavator — turns RED if clash ahead!)
  const rcpPreviewMat = new THREE.MeshBasicMaterial({
    color: '#4CE0B3',
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const rcpPreview = new THREE.Mesh(
    new THREE.CylinderGeometry(rcpDiaU * 0.5, rcpDiaU * 0.5, 1.0, 14).rotateZ(Math.PI / 2),
    rcpPreviewMat
  );
  scene.add(rcpPreview);

  // Yellow OSHA Steel Trench Shield Box (slides behind excavator!)
  const trenchBox = new THREE.Group();
  const boxYellow = matteMat('#E5AC22', 0.62, 0.24);
  [-1.55, 1.55].forEach((sz) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.4, 0.22), boxYellow);
    panel.position.set(0, 0, sz);
    trenchBox.add(panel);
  });
  [-2.0, 2.0].forEach((sx) => {
    [-1.2, 1.2].forEach((sy) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.1, 6).rotateX(Math.PI / 2), darkMetal);
      strut.position.set(sx, sy, 0);
      trenchBox.add(strut);
    });
  });
  scene.add(trenchBox);

  // =========================================================================
  // 5. HERO NIGHTTIME WORK-ZONE EQUIPMENT (EXCAVATOR, HYDROVAC, LIGHT TOWERS, MOT)
  // =========================================================================
  const excYellow = matteMat('#E5A624', 0.60, 0.22);
  const whitePaint = matteMat('#EBF0F4', 0.70, 0.12);
  const strobeMat = new THREE.MeshBasicMaterial({ color: '#FFC933' });
  const hlMat = new THREE.MeshBasicMaterial({ color: '#FFF6C8' });

  // A. Tracked Excavator positioned at active excavation station
  const excGroup = new THREE.Group();
  [-1.15, 1.15].forEach((tz) => {
    const trk = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.72, 0.65), darkMetal);
    trk.position.set(0, 0.36, tz);
    trk.castShadow = true;
    excGroup.add(trk);
  });
  const excHouse = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.32, 2.3), excYellow);
  excHouse.position.set(0.3, 1.32, 0);
  excHouse.castShadow = true;
  excGroup.add(excHouse);
  const excCab = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.48, 1.05), warmWindowMat);
  excCab.position.set(-0.65, 2.05, 0.55);
  excGroup.add(excCab);
  const excStrobe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.25, 8), strobeMat);
  excStrobe.position.set(0.8, 2.12, 0);
  excGroup.add(excStrobe);
  const excBoomPivot = new THREE.Group();
  excBoomPivot.position.set(-1.1, 1.55, 0);
  const excBoom = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.44, 0.40), excYellow);
  excBoom.position.set(-1.6, 1.25, 0);
  excBoom.rotation.z = -0.62;
  excBoomPivot.add(excBoom);
  const excStick = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.34, 0.34), excYellow);
  excStick.position.set(-3.1, 0.25, 0);
  excStick.rotation.z = 1.28;
  excBoomPivot.add(excStick);
  const excBucket = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 1.15), darkMetal);
  excBucket.position.set(-3.6, -1.65, 0);
  excBoomPivot.add(excBucket);
  excGroup.add(excBoomPivot);
  scene.add(excGroup);

  // B. Hydrovac Vacuum Excavation Truck (visible on north lane when QL-A is active!)
  const hydroGroup = new THREE.Group();
  hydroGroup.position.set(-13.5, 0.02, -4.1);
  const hChassis = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.58, 2.2), darkMetal);
  hChassis.position.y = 0.65;
  hydroGroup.add(hChassis);
  const hCab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 2.15), whitePaint);
  hCab.position.set(2.6, 1.62, 0);
  hCab.castShadow = true;
  hydroGroup.add(hCab);
  const hTank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 4.4, 12).rotateZ(Math.PI / 2), matteMat('#2C7BB6', 0.55, 0.22));
  hTank.position.set(-1.1, 1.95, 0);
  hTank.castShadow = true;
  hydroGroup.add(hTank);
  const hBoom = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 4.4), matteMat('#45E0A8', 0.5, 0.3));
  hBoom.position.set(0.4, 3.15, 2.0);
  hydroGroup.add(hBoom);
  const hTube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 8), darkMetal);
  hTube.position.set(0.4, 1.55, 4.1);
  hydroGroup.add(hTube);
  scene.add(hydroGroup);

  // C. 2 Portable Night Work-Zone Light Towers + MUTCD Barrels + Glowing Arrow Board
  [-17.5, 16.5].forEach((lx) => {
    const lt = new THREE.Group();
    lt.position.set(lx, 0.02, -5.6);
    const gen = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.95), excYellow);
    gen.position.y = 0.45;
    gen.castShadow = true;
    lt.add(gen);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.10, 5.8, 6), darkMetal);
    mast.position.y = 3.3;
    lt.add(mast);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 1.6), hlMat);
    head.position.y = 6.2;
    lt.add(head);
    scene.add(lt);
  });

  // MUTCD Orange/White Channelizing Drums along the active work zone
  const drumMat = matteMat('#E66B22', 0.72, 0.05);
  for (let dx = -20; dx <= 20; dx += 4.2) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.88, 8), drumMat);
    drum.position.set(dx, 0.46, -2.15);
    drum.castShadow = true;
    scene.add(drum);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.305, 0.22, 8), stripeWhite);
    band.position.set(dx, 0.56, -2.15);
    scene.add(band);
  }

  // =========================================================================
  // 6. DISTINCT PHYSICAL STRIKE VFX (ELECTRIC ARC, GAS PLUME, WATER GEYSER)
  // =========================================================================
  // A. Electric Arc-Flash Bolt (Red 13.8kV strike)
  const arcGroup = new THREE.Group();
  const arcMat = new THREE.MeshBasicMaterial({ color: '#9BE8FF' });
  const arcSegs = [];
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 5), arcMat);
    arcGroup.add(seg);
    arcSegs.push(seg);
  }
  arcGroup.visible = false;
  scene.add(arcGroup);

  // B. Pressurized Yellow Gas Vapor Plume (Yellow 6" HP Gas strike)
  const gasGroup = new THREE.Group();
  const gasMat = new THREE.MeshBasicMaterial({ color: '#F5D042', transparent: true, opacity: 0.42, depthWrite: false });
  const gasPuffs = [];
  for (let i = 0; i < 8; i++) {
    const gp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65 + (i % 3) * 0.25, 0), gasMat);
    gasGroup.add(gp);
    gasPuffs.push({ mesh: gp, phase: i * 0.78 });
  }
  gasGroup.visible = false;
  scene.add(gasGroup);

  // C. Pressurized Blue Water-Main Geyser (Blue 12" Water strike)
  const geyserGroup = new THREE.Group();
  const geyserMat = new THREE.MeshBasicMaterial({ color: '#64C4FF', transparent: true, opacity: 0.72, depthWrite: false });
  const geyserCore = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.22, 9.5, 10), geyserMat);
  geyserCore.position.y = 4.5;
  geyserGroup.add(geyserCore);
  const geyserTop = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 0), geyserMat);
  geyserTop.position.y = 9.2;
  geyserGroup.add(geyserTop);
  geyserGroup.visible = false;
  scene.add(geyserGroup);

  // Lightweight Nighttime Drizzle Streaks (single LineSegments draw call!)
  const rainCount = isMobile ? 120 : 240;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 48;
    const ry = Math.random() * 22;
    const rz = (Math.random() - 0.5) * 28;
    rainPos[i * 6 + 0] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.25;
    rainPos[i * 6 + 4] = ry - 1.3;
    rainPos[i * 6 + 5] = rz + 0.1;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: '#9CBAD6', transparent: true, opacity: 0.24 })
  );
  scene.add(rainLines);

  // Projected 3D Callout Anchors (cleanly separated across all views!)
  const anchors = {
    sue: new THREE.Vector3(-13.5, 4.4, -4.1),
    invert: new THREE.Vector3(-8.0, -3.5, 3.2),
    closest: new THREE.Vector3(0.0, -3.8, 4.8),
    status: new THREE.Vector3(9.5, 2.8, 0.2),
  };

  let _lastTime = 0;

  return {
    anchors,
    update(state, evalRes, timeSec) {
      const dt = Math.min(0.05, Math.max(0, timeSec - _lastTime));
      _lastTime = timeSec;

      // 1. Toggle X-Ray Front Soil Transparency
      const soilOp = state.xraySoil ? 0.20 : 0.92;
      const roadOp = state.xraySoil ? 0.30 : 0.96;
      for (let i = 0; i < xrayMats.length; i++) {
        xrayMats[i].opacity = i === xrayMats.length - 1 ? roadOp : soilOp;
      }

      // 2. Position Excavator, Open Trench Slot, Bedding, 24" RCP Storm Pipe & OSHA Trench Box
      const xStart = -19.5;
      const xEnd = 19.5;
      const xExc = THREE.MathUtils.lerp(-14.5, 16.5, state.excavationPct / 100);

      excGroup.position.set(xExc + 3.4, 0.02, Z_PIPE);
      // Dip boom gently as excavator digs toward invert depth
      const digWave = Math.sin(timeSec * 1.8) * 0.12;
      excBoomPivot.rotation.z = digWave;
      strobeMat.color.set(Math.sin(timeSec * 9.5) > 0 ? '#FFD43B' : '#6E4E12');

      // Unexcavated asphalt cover ahead of excavator
      const aheadLen = Math.max(0.2, xEnd - xExc);
      unexcavatedCover.visible = aheadLen > 0.3;
      unexcavatedCover.scale.set(aheadLen, 1, 1);
      unexcavatedCover.position.x = xExc + aheadLen * 0.5;

      // Installed 24-in RCP Storm Pipe + Crushed Stone Bedding (from xStart up to xExc - 1.2)
      const rcpCenterY = depthToY(evalRes.rcpInvertFt - evalRes.rcpDiaFt * 0.5);
      const rcpBotY = depthToY(evalRes.rcpInvertFt);
      const laidLen = Math.max(0.5, xExc - 1.2 - xStart);

      rcpInstalled.scale.set(laidLen, 1, 1);
      rcpInstalled.position.set(xStart + laidLen * 0.5, rcpCenterY, Z_PIPE);

      beddingMesh.scale.set(laidLen + 2.2, 1, 1);
      beddingMesh.position.set(xStart + (laidLen + 2.2) * 0.5, rcpBotY - 0.18, Z_PIPE);

      // Planned Grade Laser Alignment Preview Tube ahead of excavator
      const prevLen = Math.max(0.5, xEnd - (xExc - 1.2));
      rcpPreview.scale.set(prevLen, 1, 1);
      rcpPreview.position.set(xExc - 1.2 + prevLen * 0.5, rcpCenterY, Z_PIPE);
      rcpPreviewMat.color.set(
        evalRes.struck || evalRes.clashed ? '#F04E40' : evalRes.overallStatus === 'warn' ? '#F2B83B' : '#4CE0B3'
      );

      // OSHA Steel Trench Shield Box sliding behind excavator
      trenchBox.visible = state.shoringSupport;
      trenchBox.position.set(xExc - 2.6, Math.min(-2.1, rcpCenterY + 0.6), Z_PIPE);

      // Hydrovac Truck visible on north staging lane when QL-A is active
      hydroGroup.visible = state.sueLevel === 'QL-A';

      // 3. Update all 5 APWA Utilities (811 Paint Marks, Uncertainty Clouds, Pothole Shafts, Hangers, Conflict Halos)
      evalRes.utilities.forEach((ur, idx) => {
        const vis = utilityVisuals[idx];

        // APWA 811 paint marks & flags only exist in QL-B and QL-A (NOT QL-D records-only!)
        vis.paintGroup.visible = state.sueLevel !== 'QL-D';

        // Uncertainty Cloud scales directly with SUE vertical uncertainty (±1.5 ft QL-D, ±1.1 ft QL-B, hidden QL-A)
        const showCloud = !evalRes.sue.verified;
        vis.uncCloud.visible = showCloud;
        if (showCloud) {
          const uncH = (ur.diameterFt + evalRes.sue.vertUncFt * 2) * DEPTH_SCALE;
          vis.uncCloud.scale.set(1, uncH, 1);
          vis.uncMat.opacity = ur.status === 'unverified' ? 0.34 : 0.16;
        }

        // QL-A Hydrovac Daylighting Pothole Shafts
        vis.potGroup.visible = evalRes.sue.verified;

        // Overhead Steel Hanger Beam + Slings when crossing is exposed in open trench & support ON
        vis.hangerGroup.visible = ur.exposedInTrench && state.shoringSupport && ur.status !== 'strike';

        // Pulsing Conflict / Strike Halo
        const isHot = ur.status === 'strike' || ur.status === 'clash' || ur.status === 'tight';
        vis.haloMat.opacity = isHot ? 0.55 + Math.sin(timeSec * 8.0) * 0.35 : 0.0;
        vis.haloMat.color.set(ur.status === 'tight' ? '#F2B83B' : '#F04E40');
      });

      // 4. Trigger Distinct Physical Strike VFX!
      const struck = evalRes.struck;
      arcGroup.visible = Boolean(struck && struck.hazardType === 'arc');
      gasGroup.visible = Boolean(struck && struck.hazardType === 'gas');
      geyserGroup.visible = Boolean(struck && struck.hazardType === 'geyser');

      if (arcGroup.visible) {
        arcGroup.position.set(struck.xWorld, depthToY(struck.uTop + 0.4), Z_PIPE);
        arcSegs.forEach((seg, i) => {
          seg.position.set(
            Math.sin(timeSec * 36 + i * 2.1) * 0.65,
            i * 0.72,
            Math.cos(timeSec * 42 + i * 1.7) * 0.55
          );
          seg.rotation.set(Math.sin(timeSec * 30 + i), 0, Math.cos(timeSec * 28 + i) * 0.8);
        });
      }

      if (gasGroup.visible) {
        gasGroup.position.set(struck.xWorld, depthToY(struck.uTop), Z_PIPE);
        gasPuffs.forEach((gp) => {
          const cycle = (timeSec * 1.4 + gp.phase) % 4.5;
          gp.mesh.position.set(
            Math.sin(timeSec * 2.2 + gp.phase) * (0.3 + cycle * 0.25),
            cycle * 1.75,
            Math.cos(timeSec * 1.9 + gp.phase) * 0.45
          );
          const sc = 0.65 + cycle * 0.38;
          gp.mesh.scale.setScalar(sc);
        });
      }

      if (geyserGroup.visible) {
        geyserGroup.position.set(struck.xWorld, depthToY(struck.uTop), Z_PIPE);
        const pulse = 1 + Math.sin(timeSec * 14) * 0.12;
        geyserCore.scale.set(pulse, 1, pulse);
        geyserTop.scale.setScalar(0.95 + Math.sin(timeSec * 10) * 0.22);
      }

      // 5. Animate Light Nighttime Drizzle
      const rp = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        const o = i * 6;
        rp[o + 1] -= 18 * dt;
        rp[o + 4] -= 18 * dt;
        rp[o + 0] -= 3.2 * dt;
        rp[o + 3] -= 3.2 * dt;
        if (rp[o + 1] < -1.0) {
          const resetY = 20 + Math.random() * 5;
          const resetX = (Math.random() - 0.5) * 48;
          rp[o + 0] = resetX;
          rp[o + 1] = resetY;
          rp[o + 3] = resetX - 0.25;
          rp[o + 4] = resetY - 1.3;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;

      // 6. Update Projected 3D Callout Anchors (cleanly spaced!)
      anchors.sue.set(-13.5, 4.4, -4.1);
      anchors.invert.set(Math.max(-14, xExc - 5.5), rcpCenterY - 1.2, 4.2);
      anchors.closest.set(evalRes.closest.xWorld, depthToY(evalRes.closest.uTop) + 1.2, 6.2);
      anchors.status.set(xExc + 3.2, 3.6, 0.2);
    },
  };
}
