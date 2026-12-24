import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';

import { buildNightUtilityDiorama } from './sceneBuilder.js';
import { evaluateUtilityClashes } from './utilityMath.js';
import { formatLength, formatSignedLength } from './units.js';
import { ShowcaseRecorder } from './recorder.js';

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const isMobileViewport = () => window.innerWidth <= 780;

// =========================================================================
// 1. STATE & PRESETS
// =========================================================================
const PRESETS = {
  pothole: { depthFt: 2.5, offsetFt: -3.0, stationFt: 0.0, bufferFt: 2.0, hydrovac: true, xraySlab: true },
  tight:   { depthFt: 5.0, offsetFt: 0.25, stationFt: -2.0, bufferFt: 2.0, hydrovac: true, xraySlab: true },
  strike:  { depthFt: 6.25, offsetFt: 0.25, stationFt: -2.5, bufferFt: 2.0, hydrovac: false, xraySlab: true },
};

const state = {
  ...PRESETS.pothole,
  showBuffers: true,
  showRain: true,
  unitSystem: 'us',
};

// =========================================================================
// 2. RENDERER, SCENE & ORTHOGRAPHIC ISOMETRIC CAMERA
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const BASE_FRUSTUM = 36;
function getEffectiveFrustum(aspect) {
  return aspect < 1 ? BASE_FRUSTUM / Math.max(0.62, aspect) : BASE_FRUSTUM;
}

const initAspect = window.innerWidth / window.innerHeight;
const initFrustum = getEffectiveFrustum(initAspect);
const camera = new THREE.OrthographicCamera(
  (-initFrustum * initAspect) / 2,
  (initFrustum * initAspect) / 2,
  initFrustum / 2,
  -initFrustum / 2,
  0.1,
  240
);
camera.position.set(34, 24, 36);

function updateFrustum(aspect) {
  const f = getEffectiveFrustum(aspect);
  camera.left = (-f * aspect) / 2;
  camera.right = (f * aspect) / 2;
  camera.top = f / 2;
  camera.bottom = -f / 2;
  camera.updateProjectionMatrix();
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2.08;
controls.minPolarAngle = 0.22;
controls.minZoom = 0.65;
controls.maxZoom = 2.6;
controls.target.set(0.0, -2.5, 0.0);
controls.update();

// Loading screen + scene build + shader warm-up
const elLoadingScreen = document.getElementById('loading-screen');
const elLoadingSub = document.getElementById('loading-sub');
if (elLoadingSub) elLoadingSub.textContent = 'Building urban cutaway…';

const diorama = buildNightUtilityDiorama(scene, { isMobile: isCoarsePointer });

if (elLoadingSub) elLoadingSub.textContent = 'Compiling shaders…';
renderer.compile(scene, camera);

// =========================================================================
// 3. DOM BINDINGS
// =========================================================================
const elStatusPill = document.getElementById('status-pill');
const elStatusText = document.getElementById('status-text');
const elMetricGap = document.getElementById('metric-gap');
const elMetricUtil = document.getElementById('metric-utility');
const elMetricDepth = document.getElementById('metric-depth');
const elMetricBuffer = document.getElementById('metric-buffer');
const elMetricVac = document.getElementById('metric-vac');
const elAdvisory = document.getElementById('panel-advisory');

const ctrlDepth = document.getElementById('ctrl-depth');
const ctrlOffset = document.getElementById('ctrl-offset');
const ctrlStation = document.getElementById('ctrl-station');
const ctrlBuffer = document.getElementById('ctrl-buffer');

const valDepth = document.getElementById('val-depth');
const valOffset = document.getElementById('val-offset');
const valStation = document.getElementById('val-station');
const valBuffer = document.getElementById('val-buffer');

const chkXray = document.getElementById('chk-xray');
const chkPothole = document.getElementById('chk-pothole');
const chkBuffers = document.getElementById('chk-buffers');
const chkRain = document.getElementById('chk-rain');

const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));
const unitBtns = Array.from(document.querySelectorAll('.unit-toggle button'));
const controlPanel = document.getElementById('control-panel');
const btnPanelToggle = document.getElementById('btn-panel-toggle');

if (isMobileViewport()) {
  controlPanel.classList.add('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', 'false');
}

btnPanelToggle.addEventListener('click', () => {
  const collapsed = controlPanel.classList.toggle('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', String(!collapsed));
});

function syncReadouts() {
  valDepth.textContent = formatLength(state.depthFt, state.unitSystem, 2);
  valOffset.textContent = formatSignedLength(state.offsetFt, state.unitSystem, 2);
  valStation.textContent = formatSignedLength(state.stationFt, state.unitSystem, 2);
  valBuffer.textContent = formatLength(state.bufferFt, state.unitSystem, 2);
  elMetricDepth.textContent = formatLength(state.depthFt, state.unitSystem, 1);
  elMetricBuffer.textContent = formatLength(state.bufferFt, state.unitSystem, 1);
  elMetricVac.textContent = state.hydrovac ? 'ON' : 'OFF';
}

function clearPresets() {
  presetBtns.forEach((b) => b.classList.remove('is-active'));
}

function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  Object.assign(state, p);
  ctrlDepth.value = String(state.depthFt);
  ctrlOffset.value = String(state.offsetFt);
  ctrlStation.value = String(state.stationFt);
  ctrlBuffer.value = String(state.bufferFt);
  chkPothole.checked = state.hydrovac;
  chkXray.checked = state.xraySlab;
  presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === name));
  renderer.shadowMap.needsUpdate = true;
  syncReadouts();
}

presetBtns.forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));

ctrlDepth.addEventListener('input', () => {
  state.depthFt = Number(ctrlDepth.value);
  renderer.shadowMap.needsUpdate = true;
  clearPresets();
  syncReadouts();
});
ctrlOffset.addEventListener('input', () => {
  state.offsetFt = Number(ctrlOffset.value);
  renderer.shadowMap.needsUpdate = true;
  clearPresets();
  syncReadouts();
});
ctrlStation.addEventListener('input', () => {
  state.stationFt = Number(ctrlStation.value);
  renderer.shadowMap.needsUpdate = true;
  clearPresets();
  syncReadouts();
});
ctrlBuffer.addEventListener('input', () => {
  state.bufferFt = Number(ctrlBuffer.value);
  clearPresets();
  syncReadouts();
});

chkXray.addEventListener('change', () => (state.xraySlab = chkXray.checked));
chkPothole.addEventListener('change', () => {
  state.hydrovac = chkPothole.checked;
  syncReadouts();
});
chkBuffers.addEventListener('change', () => (state.showBuffers = chkBuffers.checked));
chkRain.addEventListener('change', () => (state.showRain = chkRain.checked));

unitBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.unitSystem = btn.dataset.unit;
    unitBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncReadouts();
  });
});

syncReadouts();

// =========================================================================
// 4. DISCREET VIDEO RECORDER & FPS PILL
// =========================================================================
const fpsPill = document.getElementById('fps-pill');
const fpsDot = document.getElementById('fps-dot');
const fpsText = document.getElementById('fps-text');
fpsPill.addEventListener('click', () => fpsPill.classList.toggle('is-minimized'));

const recordModal = document.getElementById('record-modal');
const recordBanner = document.getElementById('record-banner');
const recordStatusText = document.getElementById('record-status-text');
const mobileRecHint = document.getElementById('mobile-rec-hint');
const btnFooterRec = document.getElementById('btn-footer-rec');
const btnRecordClose = document.getElementById('btn-record-close');
const btnRecordCancel = document.getElementById('btn-record-cancel');
const btnRecordStart = document.getElementById('btn-record-start');
const btnRecordStop = document.getElementById('btn-record-stop');
const aspectBtns = Array.from(document.querySelectorAll('.aspect-btn'));
const resBtns = Array.from(document.querySelectorAll('.res-btn'));
const lblAspect1x1 = document.getElementById('lbl-aspect-1x1');
const lblAspect16x9 = document.getElementById('lbl-aspect-16x9');

let selectedAspect = '1:1';
let selectedRes = '2k';
if (isCoarsePointer) mobileRecHint.hidden = false;

const recorder = new ShowcaseRecorder({
  renderer,
  onProgress(p) {
    recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… ${Math.round(p * 100)}%`;
  },
  onComplete() {
    recordBanner.hidden = true;
  },
  onError(msg) {
    recordBanner.hidden = true;
    elAdvisory.textContent = msg;
  },
});

function syncAspectLabels() {
  const c1 = recorder.getPresetConfig('1:1', selectedRes);
  const c16 = recorder.getPresetConfig('16:9', selectedRes);
  lblAspect1x1.textContent = `${c1.w} × ${c1.h}`;
  lblAspect16x9.textContent = `${c16.w} × ${c16.h}`;
}
syncAspectLabels();

function openRecordModal() {
  if (recorder.recording) {
    recorder.stop({ camera, controls, updateFrustum });
    recordBanner.hidden = true;
    return;
  }
  recordModal.hidden = false;
}
function closeRecordModal() {
  recordModal.hidden = true;
}

aspectBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAspect = btn.dataset.aspect;
    aspectBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
  });
});
resBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRes = btn.dataset.res;
    resBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncAspectLabels();
  });
});

btnFooterRec?.addEventListener('click', openRecordModal);
btnRecordClose.addEventListener('click', closeRecordModal);
btnRecordCancel.addEventListener('click', closeRecordModal);
recordModal.addEventListener('click', (ev) => {
  if (ev.target === recordModal) closeRecordModal();
});
btnRecordStart.addEventListener('click', () => {
  closeRecordModal();
  recordBanner.hidden = false;
  recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… 0%`;
  recorder.start({ aspectMode: selectedAspect, resMode: selectedRes, camera, controls, updateFrustum });
});
btnRecordStop.addEventListener('click', () => {
  recorder.stop({ camera, controls, updateFrustum });
  recordBanner.hidden = true;
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'r' || ev.key === 'R') {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    openRecordModal();
  } else if (ev.key === 'Escape' && !recordModal.hidden) {
    closeRecordModal();
  }
});

window.addEventListener('resize', () => {
  if (recorder.recording) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  updateFrustum(w / h);
  if (!isMobileViewport() && controlPanel.classList.contains('is-collapsed')) {
    controlPanel.classList.remove('is-collapsed');
    btnPanelToggle.setAttribute('aria-expanded', 'true');
  }
});

// =========================================================================
// 5. MAIN LOOP (ZERO PER-FRAME ALLOCATION)
// =========================================================================
const clashResult = {
  minGapFt: 99,
  nearest: diorama.utilities[0],
  closestBucketPt: new THREE.Vector3(),
  closestUtilPt: new THREE.Vector3(),
  _tmpPt: new THREE.Vector3(),
  _dir: new THREE.Vector3(),
};

let lastHudTick = 0;
let fpsFrames = 0;
let fpsSampleStart = performance.now();
let warmupFrames = 0;
let latestTelemetry = {
  minGapFt: 5,
  nearestName: 'FIBER',
  isStrike: false,
  isWarn: false,
};

function animate(nowMs) {
  requestAnimationFrame(animate);
  const timeSec = nowMs * 0.001;

  fpsFrames++;
  const fpsElapsed = nowMs - fpsSampleStart;
  if (fpsElapsed >= 500) {
    const fps = Math.round((fpsFrames * 1000) / fpsElapsed);
    fpsFrames = 0;
    fpsSampleStart = nowMs;
    fpsText.textContent = `${fps} FPS`;
    fpsDot.classList.toggle('is-warn', fps >= 30 && fps < 50);
    fpsDot.classList.toggle('is-low', fps < 30);
  }

  diorama.update(state, timeSec);
  evaluateUtilityClashes(
    diorama.bucketEdge,
    diorama.bucketHalfWidth,
    diorama.utilities,
    clashResult
  );
  const status = diorama.applyClashVisuals(clashResult, state, timeSec);

  latestTelemetry.minGapFt = clashResult.minGapFt;
  latestTelemetry.nearestName = clashResult.nearest.shortName;
  latestTelemetry.isStrike = status.isStrike;
  latestTelemetry.isWarn = status.isWarn;

  if (nowMs - lastHudTick > 80) {
    lastHudTick = nowMs;
    elMetricGap.textContent = formatLength(clashResult.minGapFt, state.unitSystem, 1);
    elMetricUtil.textContent = clashResult.nearest.shortName;

    elStatusPill.classList.remove('is-clear', 'is-caution', 'is-danger');
    if (status.isStrike) {
      elStatusPill.classList.add('is-danger');
      elStatusText.textContent = `Strike Risk · ${clashResult.nearest.name}`;
      elAdvisory.textContent = `Bucket cutting edge contacted the ${clashResult.nearest.name} (${formatLength(clashResult.minGapFt, state.unitSystem)} gap). Stop excavation and coordinate with the utility owner / 811.`;
    } else if (status.isWarn) {
      elStatusPill.classList.add('is-caution');
      elStatusText.textContent = `Inside Buffer · ${clashResult.nearest.shortName}`;
      elAdvisory.textContent = `Within ${formatLength(state.bufferFt, state.unitSystem)} conceptual tolerance buffer of ${clashResult.nearest.name}. ${state.hydrovac ? 'Hydrovac exposure active — hand dig / vacuum only.' : 'Hydrovac OFF — blind excavation risk elevated.'}`;
    } else {
      elStatusPill.classList.add('is-clear');
      elStatusText.textContent = 'Clear of Tolerance Zone';
      elAdvisory.textContent = state.hydrovac
        ? 'Bucket remains outside APWA tolerance sleeves with hydrovac pothole verification active.'
        : 'Hydrovac potholing is OFF. Underground line locations are conceptual only — verify via 811/vacuum excavation.';
    }
  }

  if (recorder.recording) {
    recorder.tick({
      camera,
      controls,
      scene,
      state,
      telemetry: latestTelemetry,
      updateFrustum,
    });
  } else {
    controls.update();
    renderer.render(scene, camera);
  }

  if (warmupFrames < 3) {
    warmupFrames++;
    if (warmupFrames === 2 && elLoadingScreen) {
      elLoadingScreen.classList.add('is-hidden');
    }
  }
}

requestAnimationFrame(animate);
