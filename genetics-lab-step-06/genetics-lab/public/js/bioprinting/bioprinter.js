// 3D bioprinter simulator: a nozzle builds a structure layer by layer.
//
// It is a reusable component: the "3D биопринтиране" page uses it now and the
// Interactive Laboratory mounts the very same simulator.
//
//   mountBioprinter(document.getElementById('bioprinter'));
//
// The geometry of the nozzle path is in print-paths.js (pure, tested in Node).
// Strands are drawn as ONE InstancedMesh of cylinders, so even thousands of
// segments are a single draw call. The texts are in data/bioprinting-page.js.

import { createViewer } from '../three/viewer.js';
import { UI } from '../core/config.js';
import { SHAPES, BIOINKS, BIOPRINTER_TEXT as T } from '../data/bioprinting-page.js';
import {
  buildPath,
  positionAt,
  layerAt,
  estimateSeconds,
  BED_SIZE,
  MIN_LAYERS,
  MAX_LAYERS,
} from './print-paths.js';

// The four base colours of the whole site (css/tokens.css)
const INK_COLORS = { a: 0x4ade80, c: 0x4d9fff, g: 0xffd23f, t: 0xff5d5d };
const ANIMATION_SPEED_PER_STEP = 40; // mm/s of nozzle travel for every step of the speed slider

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function slider(label, min, max, value, step) {
  const wrap = el('label', 'range');
  const output = el('output', 'range__value');
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  wrap.append(el('span', 'range__title', label), input, output);
  return { wrap, input, output };
}

export function mountBioprinter(host) {
  host.classList.add('bioprinter');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  // ---- Layout: 3D stage on the left, controls on the right ------------------------------
  const stage = el('div', 'bioprinter__stage');
  const viewerBox = el('div', 'bioprinter__viewer');
  stage.append(viewerBox, el('p', 'text-small text-muted bioprinter__scale', T.scaleNote));

  const side = el('div', 'bioprinter__side');
  host.append(stage, side);

  const viewer = createViewer(viewerBox, {
    cameraPosition: [14, 11, 17],
    target: [0, 2, 0],
    minDistance: 8,
    maxDistance: 60,
  });
  if (!viewer) {
    side.append(el('p', 'text-muted', UI.webglUnsupported));
    return null;
  }
  const { THREE, scene } = viewer;
  const disposables = [];

  // ---- Static scene: build plate, scale grid, nozzle ------------------------------------
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(BED_SIZE, 0.6, BED_SIZE),
    new THREE.MeshStandardMaterial({ color: 0x1a2b49, roughness: 0.8 }),
  );
  plate.position.y = -0.3;
  scene.add(plate);
  const grid = new THREE.GridHelper(BED_SIZE, BED_SIZE, 0x36507c, 0x243756);
  grid.position.y = 0.01;
  scene.add(grid);
  disposables.push(plate.geometry, plate.material, grid.geometry, grid.material);

  const nozzle = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xcfd8e8, roughness: 0.35, metalness: 0.6 });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 20), metal);
  tip.rotation.x = Math.PI; // the point faces down
  tip.position.y = 0.7;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 5, 20), metal);
  body.position.y = 3.9;
  nozzle.add(tip, body);
  scene.add(nozzle);
  disposables.push(tip.geometry, body.geometry, metal);

  // ---- State -------------------------------------------------------------------------------
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const state = {
    shape: SHAPES[0].id,
    ink: BIOINKS[0].id,
    layers: 14,
    nozzle: 0.4,
    speed: 4,
  };
  let path = null;
  let mesh = null;
  let distance = 0;
  let finishedSegments = 0; // all segments before this index are drawn in full
  let playing = false;
  let done = false;

  const strandGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, 1);
  const strandMaterial = new THREE.MeshStandardMaterial({ color: INK_COLORS.c, roughness: 0.55, metalness: 0.05 });
  disposables.push(strandGeometry, strandMaterial);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();

  function setStrand(segment, fraction) {
    const { a, b } = segment;
    direction.set(b.x - a.x, b.y - a.y, b.z - a.z);
    const length = segment.len * fraction;
    direction.normalize();
    const r = path.strandRadius * 1.05;
    dummy.position.set(a.x + (direction.x * length) / 2, a.y + (direction.y * length) / 2, a.z + (direction.z * length) / 2);
    dummy.quaternion.setFromUnitVectors(up, direction);
    // a little extra length so that neighbouring segments overlap and leave no gaps
    dummy.scale.set(r, length + r * 0.6, r);
    dummy.updateMatrix();
    mesh.setMatrixAt(segment.index, dummy.matrix);
  }

  function rebuild() {
    if (mesh) {
      scene.remove(mesh);
      mesh.dispose();
    }
    path = buildPath(state.shape, { layers: state.layers, nozzle: state.nozzle });
    mesh = new THREE.InstancedMesh(strandGeometry, strandMaterial, Math.max(1, path.extrudeCount));
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
    distance = 0;
    finishedSegments = 0;
    done = false;
    placeNozzle();
    updateReadouts(true);
  }

  function placeNozzle() {
    const p = positionAt(path, distance);
    // the tip of the nozzle touches the strand that is being laid
    nozzle.position.set(p.x, p.y + path.strandRadius, p.z);
  }

  /** Brings the drawn strands up to date with the distance the nozzle has travelled. */
  function syncStrands() {
    const { segments } = path;
    const position = positionAt(path, distance);
    while (finishedSegments < position.segment) {
      const s = segments[finishedSegments];
      if (s.extrude) setStrand(s, 1);
      finishedSegments += 1;
    }
    const s = segments[position.segment];
    if (s.extrude) setStrand(s, position.t);
    // after a travel move only the strands before it exist
    mesh.count = s.extrude ? s.index + 1 : s.before;
    mesh.instanceMatrix.needsUpdate = true;
  }

  // ---- Controls ------------------------------------------------------------------------------
  const shapeBox = el('div', 'bioprinter__group');
  shapeBox.append(el('p', 'sim__group-title', T.shapeTitle));
  const shapeChips = el('div', 'chips');
  const shapeText = el('p', 'bioprinter__shape-text text-small text-muted');
  const shapeButtons = SHAPES.map((shape) => {
    const chip = el('button', 'chip', shape.title);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      state.shape = shape.id;
      refreshChips();
      rebuild();
      play();
    });
    shapeChips.append(chip);
    return { id: shape.id, chip };
  });
  shapeBox.append(shapeChips, shapeText);

  const inkBox = el('div', 'bioprinter__group');
  inkBox.append(el('p', 'sim__group-title', T.inkTitle));
  const inkChips = el('div', 'chips');
  const inkButtons = BIOINKS.map((ink) => {
    const chip = el('button', 'chip');
    const dot = el('span', 'chip__dot');
    dot.style.background = `#${INK_COLORS[ink.color].toString(16).padStart(6, '0')}`;
    chip.append(dot, document.createTextNode(ink.title));
    chip.type = 'button';
    chip.addEventListener('click', () => {
      state.ink = ink.id;
      strandMaterial.color.setHex(INK_COLORS[ink.color]);
      refreshChips();
    });
    inkChips.append(chip);
    return { id: ink.id, chip };
  });
  inkBox.append(inkChips, el('p', 'text-small text-muted', T.inkNote));

  const layers = slider(T.layers, MIN_LAYERS, MAX_LAYERS, state.layers, 1);
  const nozzleSlider = slider(T.nozzle, 0.2, 0.6, state.nozzle, 0.1);
  const speed = slider(T.speed, 1, 10, state.speed, 1);
  const nozzleNote = el('p', 'text-small text-muted bioprinter__nozzle-note');
  nozzleNote.setAttribute('aria-live', 'polite');

  const toggle = el('button', 'button button--primary', T.start);
  toggle.type = 'button';
  const restart = el('button', 'button button--secondary button--small', T.restart);
  restart.type = 'button';
  const finish = el('button', 'button button--ghost button--small', T.finish);
  finish.type = 'button';
  const buttons = el('div', 'cluster');
  buttons.append(toggle, restart, finish);

  const readouts = el('section', 'bioprinter__readouts panel');
  readouts.append(el('h3', 'panel__title', T.readouts));
  const facts = el('dl', 'facts');
  const factValues = {};
  for (const [key, label] of [['layer', T.layer], ['height', T.height], ['time', T.time]]) {
    const row = el('div', 'facts__row');
    factValues[key] = el('dd', 'facts__value');
    row.append(el('dt', 'facts__term', label), factValues[key]);
    facts.append(row);
  }
  const progressLabel = el('p', 'bioprinter__progress-label text-small text-muted', T.progress);
  const meter = el('div', 'meter');
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-label', T.progress);
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', '100');
  const bar = el('div', 'meter__bar');
  meter.append(bar);
  const status = el('p', 'bioprinter__status');
  status.setAttribute('aria-live', 'polite');
  readouts.append(facts, progressLabel, meter, status);

  side.append(shapeBox, inkBox, layers.wrap, nozzleSlider.wrap, nozzleNote, speed.wrap, buttons, readouts);

  // ---- Behaviour ----------------------------------------------------------------------------------
  function refreshChips() {
    for (const b of shapeButtons) b.chip.setAttribute('aria-pressed', String(b.id === state.shape));
    for (const b of inkButtons) b.chip.setAttribute('aria-pressed', String(b.id === state.ink));
    shapeText.textContent = SHAPES.find((s) => s.id === state.shape).text;
  }

  let lastShown = '';
  function updateReadouts(force = false) {
    const percent = Math.round((distance / path.totalLength) * 100);
    const layer = layerAt(path, distance);
    const key = `${layer}|${percent}|${state.layers}|${playing}|${done}`;
    if (!force && key === lastShown) return;
    lastShown = key;
    factValues.layer.textContent = T.layerValue(layer, path.layers);
    factValues.height.textContent = T.mm(path.height);
    factValues.time.textContent = T.timeValue(estimateSeconds(path));
    bar.style.width = `${percent}%`;
    meter.setAttribute('aria-valuenow', String(percent));
    status.textContent = done ? T.status.done : playing ? T.status.printing : distance > 0 ? T.status.paused : T.status.idle;
    toggle.textContent = done ? T.again : playing ? T.pause : distance > 0 ? T.resume : T.start;
  }

  function play() {
    playing = true;
    done = false;
    updateReadouts(true);
  }

  toggle.addEventListener('click', () => {
    if (done) {
      rebuild();
      play();
    } else if (playing) {
      playing = false;
      updateReadouts(true);
    } else {
      play();
    }
  });
  restart.addEventListener('click', () => {
    rebuild();
    play();
  });
  finish.addEventListener('click', () => {
    distance = path.totalLength;
    syncStrands();
    placeNozzle();
    playing = false;
    done = true;
    updateReadouts(true);
  });

  layers.input.addEventListener('input', () => {
    state.layers = Number(layers.input.value);
    layers.output.textContent = String(state.layers);
    rebuild();
    play();
  });
  nozzleSlider.input.addEventListener('input', () => {
    state.nozzle = Number(nozzleSlider.input.value);
    nozzleSlider.output.textContent = T.nozzleValue(state.nozzle);
    nozzleNote.textContent = T.nozzleNote(state.nozzle);
    rebuild();
    play();
  });
  speed.input.addEventListener('input', () => {
    state.speed = Number(speed.input.value);
    speed.output.textContent = String(state.speed);
  });

  viewer.onFrame((delta) => {
    if (!playing || done) return;
    distance = Math.min(path.totalLength, distance + state.speed * ANIMATION_SPEED_PER_STEP * Math.min(delta, 0.1));
    syncStrands();
    placeNozzle();
    if (distance >= path.totalLength) {
      playing = false;
      done = true;
    }
    updateReadouts();
  });

  // ---- Start -----------------------------------------------------------------------------------------
  layers.output.textContent = String(state.layers);
  nozzleSlider.output.textContent = T.nozzleValue(state.nozzle);
  speed.output.textContent = String(state.speed);
  nozzleNote.textContent = T.nozzleNote(state.nozzle);
  strandMaterial.color.setHex(INK_COLORS[BIOINKS[0].color]);
  refreshChips();
  rebuild();
  if (!reducedMotion) play();

  return {
    viewer,
    dispose() {
      viewer.dispose();
      for (const d of disposables) d.dispose();
      if (mesh) mesh.dispose();
    },
  };
}

