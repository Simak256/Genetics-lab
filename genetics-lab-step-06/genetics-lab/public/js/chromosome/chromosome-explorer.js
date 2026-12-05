// Chromosome explorer: the 3D model plus the list of parts and the information panel.
//
// It is a reusable component: the preview page uses it now and the Interactive
// Laboratory mounts the very same explorer.
//
//   mountChromosomeExplorer(document.getElementById('chromosome-explorer'));
//
// The layout uses the same classes as the DNA explorer (css/explorer.css).

import { createViewer } from '../three/viewer.js';
import { buildChromosomeModel } from './chromosome-model.js';
import { CHROMO_TEXT as T, CHROMO_PARTS as PARTS, CHROMO_PART_ORDER } from '../data/chromosome-info.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountChromosomeExplorer(host) {
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  host.classList.add('explorer');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaExplorer);

  const stage = el('div', 'explorer__stage');
  const viewerBox = el('div', 'explorer__viewer');
  stage.append(viewerBox);
  host.append(stage);

  const viewer = createViewer(viewerBox, {
    cameraPosition: [0, -0.3, 11],
    target: [0, -0.55, 0],
    minDistance: 4,
    maxDistance: 22,
  });
  if (!viewer) return null; // createViewer has already shown the Bulgarian message

  const { THREE, scene, camera, controls, renderer } = viewer;
  const model = buildChromosomeModel(THREE);
  scene.add(model.root);

  const selectedBadge = el('div', 'explorer__selected');
  selectedBadge.hidden = true;
  viewerBox.append(selectedBadge);

  // ---- Selection -----------------------------------------------------------------------
  let current = null;
  const chips = [];
  const info = el('section', 'explorer__info panel');
  info.setAttribute('aria-live', 'polite');
  info.setAttribute('aria-label', T.infoTitle);

  function select(key) {
    current = key === current ? null : key;
    // Some parts can only be seen in a certain state of the model: switch to it.
    if (current === 'bands' && !bandsToggle.input.checked) {
      bandsToggle.input.checked = true;
      model.setBands(true);
    }
    if (current === 'chromatids' && !duplicatedToggle.input.checked) {
      duplicatedToggle.input.checked = true;
      model.setDuplicated(true);
    }
    model.setSelection(current);
    renderInfo();
    for (const { chip, key: k } of chips) chip.setAttribute('aria-pressed', String(k === current));
  }

  function renderInfo() {
    info.replaceChildren();
    selectedBadge.hidden = !current;
    if (!current) {
      info.style.setProperty('--panel-color', 'var(--line-strong)');
      info.append(el('p', 'explorer__empty', T.emptyInfo), el('p', 'explorer__note', T.note));
      return;
    }
    const data = PARTS[current];
    selectedBadge.textContent = `${T.selectedLabel} ${data.title}`;
    info.style.setProperty('--panel-color', data.color);
    info.append(el('h3', 'explorer__info-title', data.title), el('p', 'explorer__summary', data.summary));
    const facts = el('dl', 'facts');
    for (const [term, value] of data.facts) {
      const row = el('div', 'facts__row');
      row.append(el('dt', 'facts__term', term), el('dd', 'facts__value', value));
      facts.append(row);
    }
    info.append(facts, el('p', 'explorer__role', data.role));
    const clear = el('button', 'button button--ghost button--small', T.clearSelection);
    clear.type = 'button';
    clear.addEventListener('click', () => select(current));
    info.append(clear);
  }

  // ---- Toolbar -----------------------------------------------------------------------------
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
  const rotateToggle = toggle(T.toggleRotate, !reduceMotion, (on) => {
    controls.autoRotate = on;
  });
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 1.2;
  controls.addEventListener?.('start', () => {
    if (rotateToggle.input.checked) {
      rotateToggle.input.checked = false;
      controls.autoRotate = false;
    }
  });
  const duplicatedToggle = toggle(T.toggleDuplicated, true, (on) => {
    model.setDuplicated(on);
    if (!on && current === 'chromatids') select('chromatids');
  });
  const bandsToggle = toggle(T.toggleBands, false, (on) => {
    model.setBands(on);
    if (!on && current === 'bands') select('bands');
  });
  toolbar.append(rotateToggle.label, duplicatedToggle.label, bandsToggle.label);
  stage.append(toolbar);

  // ---- Sidebar: list of parts and information --------------------------------------------------
  const sidebar = el('aside', 'explorer__sidebar');
  const partsBox = el('section', 'explorer__parts');
  partsBox.append(el('h3', 'explorer__heading', T.partsTitle));
  const list = el('div', 'chips');
  for (const key of CHROMO_PART_ORDER) {
    const chip = el('button', 'chip');
    chip.type = 'button';
    const dot = el('span', 'chip__dot');
    dot.style.background = PARTS[key].color;
    chip.append(dot, el('span', 'chip__text', PARTS[key].short));
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', () => select(key));
    list.append(chip);
    chips.push({ chip, key });
  }
  partsBox.append(list);
  sidebar.append(partsBox, info);
  host.append(sidebar);
  renderInfo();

  // ---- Click on the model (a short press that did not move is a click, otherwise a rotation) ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const canvas = renderer.domElement;
  let press = null;

  function pickAt(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    return model.pick(raycaster);
  }
  canvas.addEventListener('pointerdown', (event) => {
    press = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!press) return;
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5;
    press = null;
    if (moved) return;
    const key = pickAt(event);
    if (key) select(key);
    else if (current) select(current);
  });
  canvas.addEventListener('pointermove', (event) => {
    canvas.style.cursor = !press && pickAt(event) ? 'pointer' : '';
  });

  return {
    viewer,
    model,
    select,
    dispose() {
      model.dispose();
      viewer.dispose();
    },
  };
}
