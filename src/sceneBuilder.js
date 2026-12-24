import * as THREE from 'three';

function matteMat(color, roughness = 0.88, metalness = 0.05, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness,
    metalness,
    ...extra,
  });
}

/**
 * Builds the Nighttime Urban Corridor / Floodlit Light Drizzle diorama.
 * Scale: 1 scene unit === 1 ft vertically & horizontally inside the excavation zone.
 * Ground asphalt top surface is y = 0.0 so depth readings match subsurface -y cleanly!
 */
export function buildNightUtilityDiorama(scene, options = {}) {
  const isMobile = Boolean(options.isMobile);

  // Nighttime Urban Slate-Indigo Palette (radically distinct from App 01 Coastal Morning)
  scene.background = new THREE.Color('#101926');
  scene.fog = new THREE.Fog('#121C2A', 62, 145);

  // Cool moonlight / urban sky ambient fill (shadows stay indigo-slate, never pure black)
  const hemiLight = new THREE.HemisphereLight('#5C7FA8', '#1F2530', 0.92);
  scene.add(hemiLight);

  const moonKey = new THREE.DirectionalLight('#93B7DE', 0.72);
  moonKey.position.set(-22, 34, -20);
  scene.add(moonKey);

  // Warm portable work-zone light tower key sun (shadow-caster, cached!)
  const workSun = new THREE.DirectionalLight('#FFD293', 2.05);
  workSun.position.set(16, 26, 14);
  workSun.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  workSun.shadow.mapSize.set(shadowSize, shadowSize);
  workSun.shadow.camera.near = 4;
  workSun.shadow.camera.far = 75;
  const sd = 24;
  workSun.shadow.camera.left = -sd;
  workSun.shadow.camera.right = sd;
  workSun.shadow.camera.top = sd;
  workSun.shadow.camera.bottom = -sd;
  workSun.shadow.bias = -0.0005;
  workSun.shadow.normalBias = 0.04;
  scene.add(workSun);

  // Subtle warm local fill pools over the open excavation cut (non-shadow-casting for 60 FPS)
  const poolLeft = new THREE.PointLight('#FFC97A', 1.85, 32, 1.35);
  poolLeft.position.set(-8.5, 10.5, 6.5);
  scene.add(poolLeft);

  const poolRight = new THREE.PointLight('#FFE2B0', 1.4, 28, 1.35);
  poolRight.position.set(9.5, 10.2, -5.5);
  scene.add(poolRight);

  // =========================================================================
  // 1. THICK URBAN CUTAWAY SLAB (ASPHALT TOP AT y = 0.0, SUBSURFACE TO y = -12)
  // =========================================================================
  const SLAB_W = 34;
  const SLAB_D = 28;
  const SLAB_DEPTH = 12.0;

  // Solid base bedrock floor
  const bedrock = new THREE.Mesh(
    new THREE.BoxGeometry(SLAB_W, 1.4, SLAB_D),
    matteMat('#232A34', 0.95, 0.05)
  );
  bedrock.position.set(0, -SLAB_DEPTH - 0.5, 0);
  bedrock.receiveShadow = true;
  scene.add(bedrock);

  // Translucent subsoil volume (toggles X-ray opacity so utilities pop crisply)
  const soilMat = new THREE.MeshStandardMaterial({
    color: '#4F4236',
    flatShading: true,
    roughness: 0.94,
    metalness: 0.02,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const soilVolume = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W - 0.06, SLAB_DEPTH - 0.8, SLAB_D - 0.06), soilMat);
  soilVolume.position.set(0, -SLAB_DEPTH * 0.5 - 0.35, 0);
  scene.add(soilVolume);

  // Crisp wireframe cutaway edge frame so the subsurface volume reads architecturally
  const slabFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(SLAB_W, SLAB_DEPTH, SLAB_D)),
    new THREE.LineBasicMaterial({ color: '#4B637E', transparent: true, opacity: 0.48 })
  );
  slabFrame.position.set(0, -SLAB_DEPTH * 0.5, 0);
  scene.add(slabFrame);

  // Thin depth-tick elevation stripes along the front-left cutaway corner (every 2 ft)
  const tickMat = new THREE.LineBasicMaterial({ color: '#7090B5', transparent: true, opacity: 0.55 });
  for (let d = 2; d <= 10; d += 2) {
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-SLAB_W / 2 - 0.02, -d, SLAB_D / 2 + 0.02),
      new THREE.Vector3(-SLAB_W / 2 + 1.2, -d, SLAB_D / 2 + 0.02),
      new THREE.Vector3(-SLAB_W / 2 - 0.02, -d, SLAB_D / 2 + 0.02),
      new THREE.Vector3(-SLAB_W / 2 - 0.02, -d, SLAB_D / 2 - 1.2),
    ]);
    scene.add(new THREE.Line(g, tickMat));
  }

  // Wet Asphalt Pavement Top Slab (sits flush at y = 0.0, X-ray semi-transparent when toggled)
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: '#2D343E',
    flatShading: true,
    roughness: 0.36, // wet drizzle sheen
    metalness: 0.14,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const asphaltSlab = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 0.72, SLAB_D), asphaltMat);
  asphaltSlab.position.set(0, -0.36, 0);
  asphaltSlab.receiveShadow = true;
  scene.add(asphaltSlab);

  // Crisp pavement surface markings (double yellow centerlines + crosswalk bars)
  const markYellowMat = new THREE.MeshBasicMaterial({ color: '#D9A735', transparent: true, opacity: 0.8 });
  const markWhiteMat = new THREE.MeshBasicMaterial({ color: '#CBD4DF', transparent: true, opacity: 0.72 });

  [-0.35, 0.35].forEach((zOff) => {
    const line = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W - 1, 0.04, 0.22), markYellowMat);
    line.position.set(0, 0.02, -8.5 + zOff);
    scene.add(line);
  });

  // Crosswalk stripes along the far-west intersection edge
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.7), markWhiteMat);
    bar.position.set(-12.2, 0.02, -8.5 + i * 1.45);
    scene.add(bar);
  }

  // Concrete north sidewalk & generic urban corner massing (anonymized dark-slate skyline)
  const concMat = matteMat('#6E747E', 0.88, 0.04);
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(SLAB_W, 0.48, 4.4), concMat);
  sidewalk.position.set(0, 0.24, -11.8);
  sidewalk.receiveShadow = true;
  sidewalk.castShadow = true;
  scene.add(sidewalk);

  const bldgMat = matteMat('#2A3342', 0.9, 0.08);
  const winMat = new THREE.MeshBasicMaterial({ color: '#E8BC72' });
  const winCoolMat = new THREE.MeshBasicMaterial({ color: '#8BB5DC' });

  function addBuilding(x, z, w, h, d) {
    const g = new THREE.Group();
    g.position.set(x, 0.48, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const rows = Math.floor(h / 2.6);
    const cols = Math.floor(w / 2.3);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r * 7 + c * 13) % 3 === 0) continue;
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.15, 0.08),
          (r + c) % 4 === 0 ? winCoolMat : winMat
        );
        win.position.set(-w / 2 + 1.3 + c * 2.1, 1.8 + r * 2.5, d / 2 + 0.04);
        g.add(win);
      }
    }
    scene.add(g);
  }
  addBuilding(-11.5, -12.6, 8.6, 8.2, 2.8);
  addBuilding(1.0, -12.6, 11.2, 10.6, 2.8);
  addBuilding(12.2, -12.6, 7.6, 6.8, 2.8);

  // Two portable work-zone light towers flanking the night excavation cut
  const towerFrameMat = matteMat('#353B45', 0.8, 0.25);
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: '#FFF0C2' });
  const yellowMat = matteMat('#E0A92B', 0.78, 0.14);

  function addLightTower(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0.0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.15, 2.2), yellowMat);
    base.position.y = 0.65;
    base.castShadow = true;
    g.add(base);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 10.5, 6), towerFrameMat);
    mast.position.y = 5.9;
    mast.castShadow = true;
    g.add(mast);

    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.38, 0.45), towerFrameMat);
    bar.position.set(0, 11.1, 0);
    g.add(bar);

    [-0.52, 0.52].forEach((ox) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.22), lampHeadMat);
      lamp.position.set(ox, 11.05, 0.26);
      lamp.rotation.x = 0.35;
      g.add(lamp);
    });
    scene.add(g);
  }
  addLightTower(-10.8, 8.8, 2.2);
  addLightTower(11.6, -4.6, -0.8);

  // Work-zone safety drums around excavation perimeter (instanced)
  const drumGeo = new THREE.CylinderGeometry(0.38, 0.44, 1.15, 8);
  const drumMat = matteMat('#D96B27', 0.78, 0.06);
  const drumCoords = [
    [-9.5, 9.8], [-5.2, 9.8], [0, 9.8], [5.2, 9.8], [9.5, 9.8],
    [10.2, 4.5], [10.2, -0.5], [10.2, -5.0],
    [-10.2, 4.5], [-10.2, -0.5],
  ];
  const drums = new THREE.InstancedMesh(drumGeo, drumMat, drumCoords.length);
  drums.castShadow = true;
  const dummy = new THREE.Object3D();
  drumCoords.forEach(([dx, dz], i) => {
    dummy.position.set(dx, 0.58, dz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    drums.setMatrixAt(i, dummy.matrix);
  });
  scene.add(drums);

  // Active cut-zone outline on asphalt surface
  const pitFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(17.5, 0.08, 13.5)),
    new THREE.LineBasicMaterial({ color: '#F5B83D', transparent: true, opacity: 0.75 })
  );
  pitFrame.position.set(0, 0.05, 1.2);
  scene.add(pitFrame);

  // =========================================================================
  // 2. CRISSCROSSING 5-LINE APWA SUBSURFACE UTILITY MATRIX
  // =========================================================================
  const utilityDefs = [
    {
      id: 'fiber',
      name: 'Fiber Duct',
      shortName: 'FIBER',
      color: '#F28336',
      depthFt: 2.6,
      radiusFt: 0.36,
      start: new THREE.Vector3(-16.5, -2.6, -2.2),
      end: new THREE.Vector3(16.5, -2.6, 4.8),
      potholePt: new THREE.Vector3(-4.0, -2.6, 0.4),
    },
    {
      id: 'gas',
      name: 'Gas Main',
      shortName: 'GAS',
      color: '#F5C542',
      depthFt: 3.6,
      radiusFt: 0.44,
      start: new THREE.Vector3(-16.5, -3.6, 3.8),
      end: new THREE.Vector3(16.5, -3.6, -1.8),
      potholePt: new THREE.Vector3(-1.5, -3.6, 1.3),
    },
    {
      id: 'elec',
      name: 'Electric 15kV',
      shortName: 'ELEC',
      color: '#EF4444',
      depthFt: 4.6,
      radiusFt: 0.48,
      start: new THREE.Vector3(2.8, -4.6, -13.6),
      end: new THREE.Vector3(1.2, -4.6, 13.6),
      potholePt: new THREE.Vector3(2.0, -4.6, 0.6),
    },
    {
      id: 'water',
      name: 'Water Main',
      shortName: 'WATER',
      color: '#3898EC',
      depthFt: 6.2,
      radiusFt: 0.68,
      start: new THREE.Vector3(-16.5, -6.2, 1.4),
      end: new THREE.Vector3(16.5, -6.2, 1.4),
      potholePt: new THREE.Vector3(-2.6, -6.2, 1.4),
    },
    {
      id: 'sewer',
      name: 'Force Main',
      shortName: 'SEWER',
      color: '#37B86A',
      depthFt: 8.4,
      radiusFt: 0.78,
      start: new THREE.Vector3(-4.2, -8.4, -13.6),
      end: new THREE.Vector3(6.2, -8.4, 13.6),
      potholePt: new THREE.Vector3(1.2, -8.4, 0.9),
    },
  ];

  const utilities = [];
  const potholeGroup = new THREE.Group();
  const _dirTmp = new THREE.Vector3();
  const _upY = new THREE.Vector3(0, 1, 0);

  utilityDefs.forEach((def) => {
    _dirTmp.subVectors(def.end, def.start);
    const len = _dirTmp.length();
    const mid = new THREE.Vector3().addVectors(def.start, def.end).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(_upY, _dirTmp.clone().normalize());

    const pipeMat = new THREE.MeshStandardMaterial({
      color: def.color,
      flatShading: true,
      roughness: 0.55,
      metalness: 0.12,
      emissive: def.color,
      emissiveIntensity: 0.22,
    });
    const pipeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(def.radiusFt, def.radiusFt, len, 10),
      pipeMat
    );
    pipeMesh.position.copy(mid);
    pipeMesh.quaternion.copy(quat);
    pipeMesh.castShadow = false;
    pipeMesh.receiveShadow = false;
    scene.add(pipeMesh);

    // Translucent tolerance buffer sleeve (radius dynamically scaled to pipeOD/2 + bufferFt)
    const bufMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    });
    const bufMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, len, 10, 1, true),
      bufMat
    );
    bufMesh.position.copy(mid);
    bufMesh.quaternion.copy(quat);
    scene.add(bufMesh);

    // Hydrovac pothole inspection shaft dropping from street down to top of utility
    const shaftH = Math.abs(def.potholePt.y) - def.radiusFt;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, shaftH, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#DCE7F2',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    shaft.position.set(def.potholePt.x, -shaftH / 2, def.potholePt.z);
    potholeGroup.add(shaft);

    const collar = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.85, 16).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#E8F1FA', side: THREE.DoubleSide })
    );
    collar.position.set(def.potholePt.x, 0.04, def.potholePt.z);
    potholeGroup.add(collar);

    utilities.push({
      id: def.id,
      name: def.name,
      shortName: def.shortName,
      color: def.color,
      baseColor: new THREE.Color(def.color),
      radiusUnits: def.radiusFt,
      start: def.start,
      end: def.end,
      pipeMat,
      bufMesh,
      bufMat,
      lastBufferFt: -1,
    });
  });
  scene.add(potholeGroup);

  // =========================================================================
  // 3. ARTICULATED MINI-EXCAVATOR (TRACKS, HOUSE, STROBE, BOOM, STICK, BUCKET)
  // =========================================================================
  const excRoot = new THREE.Group();
  excRoot.position.set(0, 0.0, 7.6); // sits cleanly on south asphalt edge facing north (-Z)
  scene.add(excRoot);

  const trackMat = matteMat('#2D323A', 0.85, 0.22);
  [-1.35, 1.35].forEach((tx) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 3.9), trackMat);
    t.position.set(tx, 0.36, 0);
    t.castShadow = true;
    t.receiveShadow = true;
    excRoot.add(t);
  });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 2.5), trackMat);
  chassis.position.set(0, 0.78, 0);
  excRoot.add(chassis);

  const house = new THREE.Group();
  house.position.set(0, 1.0, 0);
  excRoot.add(house);

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.45, 3.1), yellowMat);
  body.position.set(0, 0.72, 0.35);
  body.castShadow = true;
  house.add(body);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.65, 1.45), trackMat);
  cab.position.set(-0.55, 1.85, -0.05);
  cab.castShadow = true;
  house.add(cab);

  const cabWin = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 1.1, 1.32),
    new THREE.MeshBasicMaterial({ color: '#6E99C2', transparent: true, opacity: 0.42 })
  );
  cabWin.position.set(-0.55, 1.9, -0.08);
  house.add(cabWin);

  // Amber safety strobe beacon
  const strobeMat = new THREE.MeshBasicMaterial({ color: '#FFB82E' });
  const strobe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.34, 8), strobeMat);
  strobe.position.set(-0.55, 2.84, -0.05);
  house.add(strobe);

  // Dynamic boom / stick / toothed bucket drawn directly in world coordinates via reusable bars
  const armMat = yellowMat;
  const boomBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.0, 0.62), armMat);
  boomBar.castShadow = true;
  const stickBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.48), armMat);
  stickBar.castShadow = true;
  const bucketGroup = new THREE.Group();
  const bucketBody = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 1.15), trackMat);
  bucketBody.position.set(0, 0.42, 0);
  bucketBody.castShadow = true;
  bucketGroup.add(bucketBody);
  const cuttingEdge = new THREE.Mesh(
    new THREE.BoxGeometry(1.95, 0.14, 0.32),
    new THREE.MeshBasicMaterial({ color: '#E8F2FA' })
  );
  cuttingEdge.position.set(0, 0.0, 0);
  bucketGroup.add(cuttingEdge);
  scene.add(boomBar, stickBar, bucketGroup);

  // Shortest-gap measurement indicator line & markers
  const measLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(),
  ]);
  const measLineMat = new THREE.LineBasicMaterial({ color: '#42D0DD', transparent: true, opacity: 0.9 });
  const measLine = new THREE.Line(measLineGeo, measLineMat);
  scene.add(measLine);
  const markerGeo = new THREE.SphereGeometry(0.24, 8, 8);
  const markerMat = new THREE.MeshBasicMaterial({ color: '#42D0DD' });
  const markerA = new THREE.Mesh(markerGeo, markerMat);
  const markerB = new THREE.Mesh(markerGeo, markerMat);
  scene.add(markerA, markerB);

  // Zero-allocation reusable hazard plume particles (water geyser / gas vapor / electric sparks)
  const VFX_COUNT = 26;
  const vfxGeo = new THREE.IcosahedronGeometry(0.26, 0);
  const vfxMat = new THREE.MeshBasicMaterial({
    color: '#3898EC',
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const vfxInst = new THREE.InstancedMesh(vfxGeo, vfxMat, VFX_COUNT);
  vfxInst.visible = false;
  scene.add(vfxInst);
  const vfxSeeds = Array.from({ length: VFX_COUNT }, (_, i) => ({
    phase: i / VFX_COUNT,
    angle: (i * 2.3999) % (Math.PI * 2),
    spread: 0.4 + ((i * 37) % 10) * 0.12,
    speed: 1.0 + ((i * 19) % 10) * 0.12,
  }));

  // Zero-allocation falling night drizzle streaks (instanced)
  const RAIN_COUNT = isMobile ? 55 : 95;
  const rainGeo = new THREE.BoxGeometry(0.035, 1.4, 0.035);
  const rainMat = new THREE.MeshBasicMaterial({
    color: '#A9CBE8',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const rainInst = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
  scene.add(rainInst);
  const rainSeeds = Array.from({ length: RAIN_COUNT }, (_, i) => ({
    x: -17 + ((i * 73.1) % 34),
    z: -13 + ((i * 41.7) % 26),
    y: (i * 13.3) % 18,
    spd: 14 + (i % 5) * 2.2,
  }));

  // Reusable scratch vectors
  const _shoulder = new THREE.Vector3();
  const _bucketEdge = new THREE.Vector3();
  const _elbow = new THREE.Vector3();
  const _segVec = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  let _lastTime = 0;
  let _rainAccum = 0;

  function placeBar(mesh, a, b) {
    _segVec.subVectors(b, a);
    const len = _segVec.length();
    _mid.addVectors(a, b).multiplyScalar(0.5);
    mesh.position.copy(_mid);
    mesh.scale.set(1, Math.max(0.1, len), 1);
    if (len > 1e-4) {
      _segVec.divideScalar(len);
      mesh.quaternion.setFromUnitVectors(_upY, _segVec);
    }
  }

  return {
    utilities,
    bucketEdge: _bucketEdge,
    bucketHalfWidth: 0.95,
    update(state, timeSec) {
      const dt = Math.min(0.1, Math.max(0, timeSec - _lastTime));
      _lastTime = timeSec;

      // X-ray slab & asphalt opacity
      soilMat.opacity = state.xraySlab ? 0.19 : 0.78;
      asphaltMat.opacity = state.xraySlab ? 0.34 : 0.92;
      potholeGroup.visible = state.hydrovac;

      // Subtle flashing amber beacon on excavator cab
      strobeMat.color.set(Math.sin(timeSec * 8.0) > 0 ? '#FFD058' : '#855A16');

      // Update excavator position along trench station (X) & bucket target (Z, Y)
      excRoot.position.x = state.stationFt;
      _bucketEdge.set(state.stationFt, -state.depthFt, 1.2 + state.offsetFt * 0.68);
      bucketGroup.position.copy(_bucketEdge);

      // House rotates smoothly toward bucket horizontal line
      house.rotation.y = Math.atan2(
        -(_bucketEdge.x - excRoot.position.x),
        -(_bucketEdge.z - excRoot.position.z)
      );

      // Simple raised knuckle elbow above ground so boom/stick never clip weirdly
      _shoulder.set(excRoot.position.x, 2.35, excRoot.position.z - 0.65);
      _elbow.lerpVectors(_shoulder, _bucketEdge, 0.48);
      _elbow.y = Math.max(3.6, _shoulder.y + 3.2 - state.depthFt * 0.18);

      placeBar(boomBar, _shoulder, _elbow);
      placeBar(stickBar, _elbow, _bucketEdge);

      // Update APWA tolerance buffer sleeves only when buffer slider changes
      for (let i = 0; i < utilities.length; i++) {
        const u = utilities[i];
        u.bufMesh.visible = state.showBuffers;
        if (Math.abs(u.lastBufferFt - state.bufferFt) > 0.01) {
          u.bufMesh.geometry.dispose();
          const len = u.start.distanceTo(u.end);
          u.bufMesh.geometry = new THREE.CylinderGeometry(
            u.radiusUnits + state.bufferFt,
            u.radiusUnits + state.bufferFt,
            len,
            10,
            1,
            true
          );
          u.lastBufferFt = state.bufferFt;
        }
      }

      // Throttled night drizzle animation (~30 Hz upload, silky smooth)
      rainInst.visible = state.showRain;
      _rainAccum += dt;
      if (state.showRain && _rainAccum >= 0.032) {
        for (let i = 0; i < RAIN_COUNT; i++) {
          const rs = rainSeeds[i];
          rs.y -= rs.spd * _rainAccum;
          if (rs.y < 0.2) rs.y = 18.0;
          dummy.position.set(rs.x, rs.y, rs.z);
          dummy.rotation.set(0.08, 0, 0.06);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          rainInst.setMatrixAt(i, dummy.matrix);
        }
        rainInst.instanceMatrix.needsUpdate = true;
        _rainAccum = 0;
      }
    },

    applyClashVisuals(result, state, timeSec) {
      const isStrike = result.minGapFt <= 0.18;
      const isWarn = !isStrike && result.minGapFt <= state.bufferFt;
      const nearest = result.nearest;

      // Update shortest-gap laser indicator
      const mArr = measLineGeo.attributes.position.array;
      mArr[0] = result.closestBucketPt.x;
      mArr[1] = result.closestBucketPt.y;
      mArr[2] = result.closestBucketPt.z;
      mArr[3] = result.closestUtilPt.x;
      mArr[4] = result.closestUtilPt.y;
      mArr[5] = result.closestUtilPt.z;
      measLineGeo.attributes.position.needsUpdate = true;

      const statusHex = isStrike ? '#F25A4B' : isWarn ? '#F5B83D' : '#42D0DD';
      measLineMat.color.set(statusHex);
      markerMat.color.set(statusHex);
      markerA.position.copy(result.closestBucketPt);
      markerB.position.copy(result.closestUtilPt);

      // Highlight nearest utility pipe & sleeve when inside tolerance buffer or struck
      for (let i = 0; i < utilities.length; i++) {
        const u = utilities[i];
        const isHit = u === nearest && isStrike;
        const isClose = u === nearest && isWarn;
        if (isHit) {
          u.pipeMat.emissiveIntensity = 0.72 + Math.sin(timeSec * 16) * 0.25;
          u.bufMat.opacity = 0.28 + Math.sin(timeSec * 12) * 0.08;
        } else if (isClose) {
          u.pipeMat.emissiveIntensity = 0.48;
          u.bufMat.opacity = 0.22;
        } else {
          u.pipeMat.emissiveIntensity = state.hydrovac ? 0.22 : 0.09;
          u.bufMat.opacity = state.hydrovac ? 0.1 : 0.05;
        }
      }

      // Reusable hazard plume VFX on direct strike
      vfxInst.visible = isStrike;
      if (isStrike) {
        vfxMat.color.set(nearest.color);
        vfxMat.opacity = nearest.id === 'gas' ? 0.45 : 0.85;
        for (let i = 0; i < VFX_COUNT; i++) {
          const vs = vfxSeeds[i];
          const life = (timeSec * vs.speed + vs.phase) % 1.0;
          const rise = nearest.id === 'elec' ? life * 2.8 : life * 8.5;
          const spread = vs.spread * (nearest.id === 'gas' ? life * 3.8 : life * 2.2);
          dummy.position.set(
            result.closestUtilPt.x + Math.cos(vs.angle + timeSec) * spread,
            result.closestUtilPt.y + rise,
            result.closestUtilPt.z + Math.sin(vs.angle + timeSec) * spread
          );
          const sc = nearest.id === 'gas' ? 0.8 + life * 2.1 : 0.45 + (1 - life) * 0.85;
          dummy.scale.set(sc, sc, sc);
          dummy.rotation.set(timeSec + i, i * 0.7, 0);
          dummy.updateMatrix();
          vfxInst.setMatrixAt(i, dummy.matrix);
        }
        vfxInst.instanceMatrix.needsUpdate = true;
      }

      return { isStrike, isWarn };
    },
  };
}
