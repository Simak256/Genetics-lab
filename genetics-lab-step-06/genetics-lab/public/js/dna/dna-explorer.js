// DNA explorer: the 3D model plus everything around it
// (list of parts, information panel, labels, layer toggles, sequence strip).
//
// It is a reusable component: the DNA page uses it now and the Interactive
// Laboratory (Stage 7) will mount the very same explorer.
//
//   mountDnaExplorer(document.getElementById('dna-explorer'));
//
// Click / tap a part in the model, or choose it from the list, and the
// explanation appears. Parts that are not selected fade out.

import { createViewer, showMessage } from '../three/viewer.js';
import { UI } from '../core/config.js';
import { buildDnaModel } from './dna-model.js';
import { COMPLEMENT } from './dna-geometry.js';
import {
  MODEL_SEQUENCE,
  PARTS,
  PART_GROUPS,
  LABELS,
  TEXT,
  BASE_LETTER,
  pairNote,
  pairButtonLabel,
} from '../data/dna-info.js';

const DEMO_NUCLEOTIDE = '1-10'; // the nucleotide highlighted by the "Нуклеотид" button

const isBackbonePart = (p) =>
  p.kind === 'sugar' || p.kind === 'phosphate' || (p.kind === 'link' && p.role !== 'glycosidic');

// Selecting from the list: highlight EVERY part of that kind.
const CATEGORY_TESTS = {
  'base-A': (p) => p.kind === 'base' && p.base === 'A',
  'base-T': (p) => p.kind === 'base' && p.base === 'T',
  'base-G': (p) => p.kind === 'base' && p.base === 'G',
  'base-C': (p) => p.kind === 'base' && p.base === 'C',
  sugar: (p) => p.kind === 'sugar',
  phosphate: (p) => p.kind === 'phosphate',
  hbond: (p) => p.kind === 'hbond',
  backbone: isBackbonePart,
  nucleotide: (p) => p.nucleotide === DEMO_NUCLEOTIDE,
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountDnaExplorer(host, options = {}) {
  const sequence = options.sequence || MODEL_SEQUENCE;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  host.classList.add('explorer');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', TEXT.ariaExplorer);

  const stage = el('div', 'explorer__stage');
  const viewerBox = el('div', 'explorer__viewer');
  stage.append(viewerBox);
  host.append(stage);

  // ---- 3D scene ---------------------------------------------------------------
  const viewer = createViewer(viewerBox, {
    cameraPosition: [0, 1.2, 14],
    minDistance: 4,
    maxDistance: 30,
  });
  if (!viewer) return null; // viewer already shows a Bulgarian message

  let model;
  try {
    model = buildDnaModel(viewer.THREE, sequence);
    viewer.scene.add(model.root);
  } catch (error) {
    console.error(error);
    showMessage(viewerBox, UI.viewerError);
    return null;
  }

  const { THREE, camera, controls, renderer } = viewer;

  // ---- Labels and tooltip ------------------------------------------------------------
  const labelsLayer = el('div', 'explorer__labels');
  labelsLayer.setAttribute('aria-hidden', 'true');
  const labelItems = model.anchors.map((anchor) => {
    const node = el('span', 'explorer__label', LABELS[anchor.id]);
    labelsLayer.append(node);
    return { node, anchor };
  });
  const tooltip = el('div', 'explorer__tooltip');
  tooltip.hidden = true;
  // Always-visible name of the selected part (on phones the information panel can be off-screen)
  const selectedBadge = el('div', 'explorer__selected');
  selectedBadge.hidden = true;
  viewerBox.append(labelsLayer, tooltip, selectedBadge);

  let labelsOn = true;
  const projected = new THREE.Vector3();
  const fromTarget = new THREE.Vector3();
  const cameraFromTarget = new THREE.Vector3();

  viewer.onFrame(() => {
    if (!labelsOn) return;
    const width = viewerBox.clientWidth;
    const height = viewerBox.clientHeight;
    camera.updateMatrixWorld();
    cameraFromTarget.copy(camera.position).sub(controls.target);
    for (const { node, anchor } of labelItems) {
      const layerVisible = !anchor.layer || model.isLayerVisible(anchor.layer);
      projected.copy(anchor.position).project(camera);
      const visible = layerVisible && projected.z < 1;
      node.style.display = visible ? '' : 'none';
      if (!visible) continue;
      node.style.left = `${(projected.x * 0.5 + 0.5) * width}px`;
      node.style.top = `${(-projected.y * 0.5 + 0.5) * height}px`;
      fromTarget.copy(anchor.position).sub(controls.target);
      node.classList.toggle('is-back', fromTarget.dot(cameraFromTarget) < 0);
    }
  });

  // ---- Selection --------------------------------------------------------------------
  let current = null; // { key, test, note, pairIndex }

  /** What gets selected when the visitor clicks a part of the model. */
  function instanceSelection(part) {
    const samePair = (p) => (p.kind === 'base' || p.kind === 'hbond') && p.pair === part.pair;
    switch (part.kind) {
      case 'base':
        return {
          key: `base-${part.base}`,
          test: samePair,
          note: pairNote(sequence[part.pair], part.pair),
          pairIndex: part.pair,
        };
      case 'hbond':
        return { key: 'hbond', test: samePair, note: pairNote(sequence[part.pair], part.pair), pairIndex: part.pair };
      case 'sugar':
        return { key: 'sugar', test: (p) => p.kind === 'sugar' && p.strand === part.strand && p.pair === part.pair };
      case 'phosphate':
        return {
          key: 'phosphate',
          test: (p) => p.kind === 'phosphate' && p.strand === part.strand && p.pair === part.pair,
        };
      default:
        if (part.role === 'glycosidic') {
          return { key: 'nucleotide', test: (p) => p.nucleotide === part.nucleotide };
        }
        return { key: 'backbone', test: (p) => isBackbonePart(p) && p.strand === part.strand };
    }
  }

  function setSelection(selection) {
    current = selection;
    model.setSelection(selection ? selection.test : null);
    renderInfo();
    updateChips();
    updateLetters();
  }

  function selectCategory(key) {
    if (current && current.scope === 'all' && current.key === key) {
      setSelection(null); // choosing the same button again clears the selection
      return;
    }
    setSelection({ key, test: CATEGORY_TESTS[key], scope: 'all' });
  }

  function selectPair(index) {
    if (current && current.pairIndex === index) {
      setSelection(null);
      return;
    }
    const part = model.parts.find((p) => p.kind === 'base' && p.strand === 1 && p.pair === index);
    setSelection(instanceSelection(part));
  }

  // ---- Toolbar (layers, rotation, labels) ----------------------------------------------
  const toolbar = el('div', 'explorer__toolbar');
  function toggle(text, checked, onChange) {
    const label = el('label', 'toggle');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.addEventListener('change', () => onChange(input.checked));
    label.append(input, el('span', 'toggle__text', text));
    return { label, input };
  }

  const rotateToggle = toggle(TEXT.toggleRotate, !reduceMotion, (on) => {
    controls.autoRotate = on;
  });
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 1.2;
  // As soon as the visitor grabs the model, stop turning it by itself.
  controls.addEventListener('start', () => {
    if (rotateToggle.input.checked) {
      rotateToggle.input.checked = false;
      controls.autoRotate = false;
    }
  });

  const labelsToggle = toggle(TEXT.toggleLabels, true, (on) => {
    labelsOn = on;
    labelsLayer.hidden = !on;
  });

  const layerGroup = el('div', 'explorer__layers');
  layerGroup.append(el('span', 'explorer__layers-title', TEXT.layersTitle));
  [
    ['backbone', TEXT.layerBackbone],
    ['bases', TEXT.layerBases],
    ['hbonds', TEXT.layerHbonds],
  ].forEach(([name, text]) => {
    layerGroup.append(toggle(text, true, (on) => model.setLayerVisible(name, on)).label);
  });

  toolbar.append(rotateToggle.label, labelsToggle.label, layerGroup);
  stage.append(toolbar);

  // ---- Sequence strip ---------------------------------------------------------------------
  const letterButtons = [];
  const sequenceBox = el('div', 'explorer__sequence');
  sequenceBox.append(el('p', 'explorer__sequence-title', TEXT.sequenceTitle));
  sequenceBox.append(el('p', 'explorer__sequence-hint', TEXT.sequenceHint));

  const scroller = el('div', 'explorer__sequence-scroll');
  const rows = [
    [TEXT.sequenceStrand1, (i) => sequence[i]],
    [TEXT.sequenceStrand2, (i) => COMPLEMENT[sequence[i]]],
  ];
  rows.forEach(([title, baseAt]) => {
    const row = el('div', 'seq-row');
    row.append(el('span', 'seq-row__title', title));
    const letters = el('div', 'seq-row__letters');
    for (let i = 0; i < sequence.length; i += 1) {
      const base = baseAt(i);
      const button = el('button', `seq-letter base--${base.toLowerCase()}`, BASE_LETTER[base]);
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', pairButtonLabel(sequence[i], i));
      button.addEventListener('click', () => selectPair(i));
      letters.append(button);
      letterButtons.push({ button, index: i }); // both rows light up for the selected pair
    }
    row.append(letters);
    scroller.append(row);
  });
  sequenceBox.append(scroller);
  stage.append(sequenceBox);

  function updateLetters() {
    for (const { button, index } of letterButtons) {
      const on = !!current && current.pairIndex === index;
      button.setAttribute('aria-pressed', String(on));
    }
  }

  // ---- Sidebar: list of parts + information -----------------------------------------------------
  const sidebar = el('aside', 'explorer__sidebar');

  const partsBox = el('section', 'explorer__parts');
  partsBox.append(el('h3', 'explorer__heading', TEXT.partsTitle));
  const chips = [];
  for (const group of PART_GROUPS) {
    const wrap = el('div', 'explorer__group');
    wrap.append(el('p', 'explorer__group-title', group.title));
    const list = el('div', 'chips');
    for (const key of group.keys) {
      const chip = el('button', 'chip');
      chip.type = 'button';
      chip.setAttribute('aria-pressed', 'false');
      const dot = el('span', 'chip__dot');
      dot.style.background = PARTS[key].color;
      chip.append(dot, el('span', 'chip__text', PARTS[key].short));
      chip.addEventListener('click', () => selectCategory(key));
      list.append(chip);
      chips.push({ chip, key });
    }
    wrap.append(list);
    partsBox.append(wrap);
  }

  const info = el('section', 'explorer__info panel');
  info.setAttribute('aria-live', 'polite');
  info.setAttribute('aria-label', TEXT.infoTitle);

  sidebar.append(partsBox, info);
  host.append(sidebar);

  function updateChips() {
    for (const { chip, key } of chips) {
      chip.setAttribute('aria-pressed', String(!!current && current.key === key));
    }
  }

  function renderInfo() {
    info.replaceChildren();
    selectedBadge.hidden = !current;
    if (current) selectedBadge.textContent = `${TEXT.selectedLabel} ${PARTS[current.key].title}`;
    if (!current) {
      info.style.setProperty('--panel-color', 'var(--line-strong)');
      info.append(el('p', 'explorer__empty', TEXT.emptyInfo));
      return;
    }
    const data = PARTS[current.key];
    info.style.setProperty('--panel-color', data.color);

    const title = el('h3', 'explorer__info-title', data.title);
    info.append(title, el('p', 'explorer__summary', data.summary));

    const facts = el('dl', 'facts');
    for (const [term, value] of data.facts) {
      const row = el('div', 'facts__row');
      row.append(el('dt', 'facts__term', term), el('dd', 'facts__value', value));
      facts.append(row);
    }
    info.append(facts, el('p', 'explorer__role', data.role));

    if (current.note) info.append(el('p', 'explorer__note', current.note));

    const clear = el('button', 'button button--ghost button--small', TEXT.clearSelection);
    clear.type = 'button';
    clear.addEventListener('click', () => setSelection(null));
    info.append(clear);
  }

  // ---- Pointer interaction: click, hover ---------------------------------------------------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const canvas = renderer.domElement;

  function partAt(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return model.pick(raycaster);
  }

  // A "click" is a short press that did not move (otherwise it was a rotation).
  const activePointers = new Set();
  let press = null;

  canvas.addEventListener('pointerdown', (event) => {
    activePointers.add(event.pointerId);
    press = activePointers.size === 1 ? { x: event.clientX, y: event.clientY, time: performance.now() } : null;
    hideHover();
  });
  const release = (event) => {
    activePointers.delete(event.pointerId);
  };
  canvas.addEventListener('pointercancel', (event) => {
    release(event);
    press = null;
  });
  canvas.addEventListener('pointerup', (event) => {
    release(event);
    if (!press) return;
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    const duration = performance.now() - press.time;
    press = null;
    if (moved > 6 || duration > 600) return;
    const part = partAt(event);
    setSelection(part ? instanceSelection(part) : null);
  });

  let hoverQueued = false;
  let lastMove = null;

  function hideHover() {
    tooltip.hidden = true;
    canvas.style.cursor = '';
    model.setHover(null);
  }

  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
    lastMove = event;
    if (hoverQueued) return;
    hoverQueued = true;
    requestAnimationFrame(() => {
      hoverQueued = false;
      const part = partAt(lastMove);
      if (!part) {
        hideHover();
        return;
      }
      const selection = instanceSelection(part);
      model.setHover(selection.test);
      canvas.style.cursor = 'pointer';
      const rect = viewerBox.getBoundingClientRect();
      tooltip.textContent = PARTS[selection.key].short;
      tooltip.style.left = `${lastMove.clientX - rect.left + 14}px`;
      tooltip.style.top = `${lastMove.clientY - rect.top + 14}px`;
      tooltip.hidden = false;
    });
  });
  canvas.addEventListener('pointerleave', hideHover);

  host.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && current) setSelection(null);
  });

  renderInfo();

  return {
    viewer,
    model,
    selectCategory,
    selectPair,
    clearSelection: () => setSelection(null),
  };
}
