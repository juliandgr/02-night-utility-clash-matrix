import { initLiveInsightCard } from './insightCard.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';

import { buildUtilityClashDiorama } from './sceneBuilder.js';
import { evaluateUtilityMatrix } from './utilityMath.js';
import { formatFt } from './units.js';
import { ShowcaseRecorder } from './recorder.js';

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const isMobileViewport = () => window.innerWidth <= 780;

// =========================================================================
// 1. STATE & PRESETS
// =========================================================================
const PRESETS = {
  qla:    { sueLevel: 'QL-A', pipeInvertFt: 9.8, excavationPct: 74, minClearanceFt: 1.0, shoringSupport: true,  xraySoil: true },
  blind:  { sueLevel: 'QL-B', pipeInvertFt: 9.4, excavationPct: 58, minClearanceFt: 1.2, shoringSupport: false, xraySoil: true },
  strike: { sueLevel: 'QL-D', pipeInvertFt: 7.2, excavationPct: 78, minClearanceFt: 1.0, shoringSupport: false, xraySoil: true },
};

const state = {
  ...PRESETS.qla,
  showTags: true,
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

const BASE_FRUSTUM = 37;
function getEffectiveFrustum(aspect) {
  return aspect < 1 ? BASE_FRUSTUM / Math.max(0.56, aspect) : BASE_FRUSTUM;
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
camera.position.set(24, 22, 38);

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
controls.maxPolarAngle = Math.PI / 2.04;
controls.minPolarAngle = 0.18;
controls.minZoom = 0.65;
controls.maxZoom = 2.6;
controls.target.set(1.5, -1.8, 0.0);
controls.update();

const elLoadingScreen = document.getElementById('loading-screen');
const elLoadingSub = document.getElementById('loading-sub');
if (elLoadingSub) elLoadingSub.textContent = 'Building nighttime SUE corridor…';

const diorama = buildUtilityClashDiorama(scene, { isMobile: isCoarsePointer });
diorama.update(state, evaluateUtilityMatrix(state), 0);
renderer.shadowMap.needsUpdate = true;

if (elLoadingSub) elLoadingSub.textContent = 'Compiling shaders…';
renderer.compile(scene, camera);

// =========================================================================
// 3. DOM BINDINGS & 3D PROJECTED TAGS
// =========================================================================
const elStatusPill = document.getElementById('status-pill');
const elStatusText = document.getElementById('status-text');
const elMetricSue = document.getElementById('metric-sue');
const elMetricInvert = document.getElementById('metric-invert');
const elMetricClosest = document.getElementById('metric-closest');
const elMetricUnc = document.getElementById('metric-unc');
const elMetricSta = document.getElementById('metric-sta');
const elAdvisory = document.getElementById('panel-advisory');

const calloutLayer = document.getElementById('callout-layer');
const tags = {
  sue: document.getElementById('tag-sue'),
  invert: document.getElementById('tag-invert'),
  closest: document.getElementById('tag-closest'),
  status: document.getElementById('tag-status'),
};

const ctrlSue = document.getElementById('ctrl-sue');
const ctrlInvert = document.getElementById('ctrl-invert');
const ctrlSta = document.getElementById('ctrl-sta');
const ctrlClear = document.getElementById('ctrl-clear');

const valSue = document.getElementById('val-sue');
const valInvert = document.getElementById('val-invert');
const valSta = document.getElementById('val-sta');
const valClear = document.getElementById('val-clear');

const chkXray = document.getElementById('chk-xray');
const chkShoring = document.getElementById('chk-shoring');
const chkTags = document.getElementById('chk-tags');

const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));
const camBtns = Array.from(document.querySelectorAll('.cam-btn'));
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

const CAM_VIEWS = {
  overview: { pos: new THREE.Vector3(24, 22, 38), target: new THREE.Vector3(1.5, -1.8, 0.0), zoom: 1.0 },
  profile:  { pos: new THREE.Vector3(0, -1.5, 44), target: new THREE.Vector3(0.0, -3.2, 0.0), zoom: 1.38 },
  trench:   { pos: new THREE.Vector3(18, 12, 18), target: new THREE.Vector3(3.0, -2.8, 0.2), zoom: 1.6 },
};
let camTransition = null;
controls.addEventListener('start', () => { camTransition = null; });
camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = CAM_VIEWS[btn.dataset.cam];
    if (!view) return;
    camBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    camTransition = view;
  });
});

function syncReadouts() {
  const evalRes = evaluateUtilityMatrix(state);
  valSue.textContent = state.sueLevel;
  valInvert.textContent = formatFt(state.pipeInvertFt, state.unitSystem);
  valSta.textContent = `${Math.round(state.excavationPct)}%`;
  valClear.textContent = formatFt(state.minClearanceFt, state.unitSystem);

  elMetricSue.textContent = state.sueLevel;
  elMetricInvert.textContent = formatFt(state.pipeInvertFt, state.unitSystem);
  const cVal = evalRes.closest.clearFt;
  elMetricClosest.textContent = `${cVal >= 0 ? '+' : ''}${formatFt(cVal, state.unitSystem)}`;
  elMetricUnc.textContent = `±${formatFt(evalRes.sue.vertUncFt, state.unitSystem)}`;
  elMetricSta.textContent = `${Math.round(state.excavationPct)}%`;
}

function clearPresets() { presetBtns.forEach((b) => b.classList.remove('is-active')); }
function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  Object.assign(state, p);
  ctrlSue.value = state.sueLevel;
  ctrlInvert.value = String(state.pipeInvertFt);
  ctrlSta.value = String(state.excavationPct);
  ctrlClear.value = String(state.minClearanceFt);
  chkShoring.checked = state.shoringSupport;
  chkXray.checked = state.xraySoil;
  presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === name));
  renderer.shadowMap.needsUpdate = true;
  syncReadouts();
}

presetBtns.forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
ctrlSue.addEventListener('change', () => { state.sueLevel = ctrlSue.value; clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlInvert.addEventListener('input', () => { state.pipeInvertFt = Number(ctrlInvert.value); clearPresets(); syncReadouts(); });
ctrlSta.addEventListener('input', () => { state.excavationPct = Number(ctrlSta.value); clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlClear.addEventListener('input', () => { state.minClearanceFt = Number(ctrlClear.value); clearPresets(); syncReadouts(); });
chkXray.addEventListener('change', () => { state.xraySoil = chkXray.checked; });
chkShoring.addEventListener('change', () => { state.shoringSupport = chkShoring.checked; clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
chkTags.addEventListener('change', () => {
  state.showTags = chkTags.checked;
  calloutLayer.style.display = state.showTags ? 'block' : 'none';
});

unitBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.unitSystem = btn.dataset.unit;
    unitBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncReadouts();
  });
});

syncReadouts();

// =========================================================================
// 4. FPS PILL & DISCREET VIDEO RECORDER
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
let selectedRes = '1080p';
if (isCoarsePointer) mobileRecHint.hidden = false;

const recorder = new ShowcaseRecorder({
  renderer,
  onProgress(p) {
    recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… ${Math.round(p * 100)}%`;
  },
  onComplete() { recordBanner.hidden = true; },
  onError(msg) { recordBanner.hidden = true; elAdvisory.textContent = msg; },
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
function closeRecordModal() { recordModal.hidden = true; }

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
recordModal.addEventListener('click', (ev) => { if (ev.target === recordModal) closeRecordModal(); });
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
// 5. MAIN LOOP + PROJECTED 3D TAGS
// =========================================================================
const _proj = new THREE.Vector3();
function updateTag(el, anchor, text, status) {
  if (!el || !state.showTags) return;
  _proj.copy(anchor).project(camera);
  const x = (_proj.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-_proj.y * 0.5 + 0.5) * window.innerHeight;
  el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  el.textContent = text;
  el.classList.toggle('is-warn', status === 'warn');
  el.classList.toggle('is-fail', status === 'fail');
}

let lastHudTick = 0;
let fpsFrames = 0;
let fpsSampleStart = performance.now();
let warmupFrames = 0;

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

  const evalRes = evaluateUtilityMatrix(state);
  diorama.update(state, evalRes, timeSec);

  if (nowMs - lastHudTick > 90) {
    lastHudTick = nowMs;
    elStatusPill.classList.remove('is-clear', 'is-caution', 'is-danger');
    if (evalRes.overallStatus === 'fail') elStatusPill.classList.add('is-danger');
    else if (evalRes.overallStatus === 'warn') elStatusPill.classList.add('is-caution');
    else elStatusPill.classList.add('is-clear');
    elStatusText.textContent = evalRes.statusLabel;
    elAdvisory.textContent = evalRes.advisory;
  }

  if (recorder.recording) {
    recorder.tick({ camera, controls, scene, state, evalRes, updateFrustum });
  } else {
    if (camTransition) {
      camera.position.lerp(camTransition.pos, 0.12);
      controls.target.lerp(camTransition.target, 0.12);
      camera.zoom = THREE.MathUtils.lerp(camera.zoom, camTransition.zoom, 0.12);
      camera.updateProjectionMatrix();
      if (camera.position.distanceTo(camTransition.pos) < 0.12 && Math.abs(camera.zoom - camTransition.zoom) < 0.02) {
        camTransition = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);

    const cl = evalRes.closest;
    const clSign = cl.clearFt >= 0 ? '+' : '';
    updateTag(tags.sue, diorama.anchors.sue, evalRes.sue.label, evalRes.sue.verified ? 'ok' : 'warn');
    updateTag(tags.invert, diorama.anchors.invert, `24" RCP Inv ${formatFt(state.pipeInvertFt, state.unitSystem)}`, evalRes.overallStatus);
    updateTag(tags.closest, diorama.anchors.closest, `${cl.name} ${clSign}${formatFt(cl.clearFt, state.unitSystem)}`, cl.status === 'strike' || cl.status === 'clash' ? 'fail' : cl.status === 'ok' ? 'ok' : 'warn');
    updateTag(tags.status, diorama.anchors.status, `Trench ${Math.round(state.excavationPct)}%`, evalRes.overallStatus);
  }

  if (warmupFrames < 3) {
    warmupFrames++;
    if (warmupFrames === 2 && elLoadingScreen) elLoadingScreen.classList.add('is-hidden');
  }
}

requestAnimationFrame(animate);

initLiveInsightCard();
