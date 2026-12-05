// Mutation simulator: the visitor changes bases of a short gene and immediately sees how
// the codons, the amino acids and the protein change.
//
// It is a reusable component: the "Генетични мутации" page uses it now and the
// Interactive Laboratory mounts the very same simulator.
//
//   mountMutationSimulator(document.getElementById('mutation-simulator'));
//
// The scientific logic (genetic code, edits, classification) is in genetic-code.js.

import { BASES, applyOp, applyOps, classify, translateAll, splitCodons } from './genetic-code.js';
import { BASE_LETTER, BASE_NAME } from '../data/dna-info.js';
import { EXAMPLE_GENE, AMINO, MODES, SIM_TEXT as T, KIND_TEXT, PRESETS } from '../data/mutations-page.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function aminoLabel(aa) {
  if (aa === null) return { short: '–', full: T.noAmino };
  return { short: AMINO[aa].short, full: AMINO[aa].name };
}

/** Draws a sequence as groups of three bases with the amino acid under every group. */
function renderCodons(container, sequence, options = {}) {
  const { reference = null, selected = null, onSelect = null, showEnd = false } = options;
  const amino = translateAll(sequence);
  const referenceAmino = reference ? translateAll(reference) : null;
  const codons = splitCodons(sequence);
  container.replaceChildren();

  let afterStop = false;
  codons.forEach((codon, codonIndex) => {
    const group = el('div', 'sim-codon');
    const letters = el('div', 'sim-codon__letters');
    [...codon].forEach((base, offset) => {
      const index = codonIndex * 3 + offset;
      const label = `${index + 1}: ${BASE_NAME[base]}`;
      let node;
      if (onSelect) {
        node = el('button', `seq-letter base--${base.toLowerCase()}`, BASE_LETTER[base]);
        node.type = 'button';
        node.setAttribute('aria-pressed', String(selected === index));
        node.setAttribute('aria-label', label);
        node.addEventListener('click', () => onSelect(index));
      } else {
        node = el('span', `seq-letter seq-letter--static base--${base.toLowerCase()}`, BASE_LETTER[base]);
        node.title = label;
      }
      letters.append(node);
    });

    const aa = amino[codonIndex];
    const info = aminoLabel(aa);
    const chip = el('span', 'sim-amino', afterStop ? '·' : aa === '*' ? T.stop : info.short);
    if (afterStop) chip.classList.add('is-after-stop');
    if (aa === '*' && !afterStop) chip.classList.add('is-stop');
    if (!afterStop) chip.title = info.full;
    chip.setAttribute('aria-label', afterStop ? 'след стоп кодона' : info.full);
    if (referenceAmino && !afterStop && referenceAmino[codonIndex] !== aa) chip.classList.add('is-changed');
    if (aa === '*') afterStop = true;

    group.append(letters, chip);
    container.append(group);
  });

  if (showEnd && onSelect) {
    const end = el('button', 'seq-letter seq-letter--end', '+');
    end.type = 'button';
    end.setAttribute('aria-label', T.endOfSequence);
    end.setAttribute('aria-pressed', String(selected === sequence.length));
    end.addEventListener('click', () => onSelect(sequence.length));
    const endBox = el('div', 'sim-codon sim-codon--end');
    endBox.append(end);
    container.append(endBox);
  }
}

export function mountMutationSimulator(host, options = {}) {
  const original = options.gene || EXAMPLE_GENE;

  host.classList.add('sim');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  let current = original;
  let ops = []; // recorded edits (each with the base it replaced, for the history list)
  let mode = 'sub';
  let selected = null;

  // ---- Controls --------------------------------------------------------------------
  const instruction = el('p', 'sim__instruction', T.instruction);

  const modeBox = el('div', 'sim__group');
  modeBox.append(el('p', 'sim__group-title', T.modeTitle));
  const modeChips = el('div', 'chips');
  const modeButtons = Object.entries(MODES).map(([key, text]) => {
    const chip = el('button', 'chip', text);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      mode = key;
      selected = null;
      render();
    });
    modeChips.append(chip);
    return { key, chip };
  });
  modeBox.append(modeChips);

  const presetBox = el('div', 'sim__group');
  presetBox.append(el('p', 'sim__group-title', T.presetsTitle));
  const presetChips = el('div', 'chips');
  for (const preset of PRESETS) {
    const chip = el('button', 'chip', preset.short);
    chip.type = 'button';
    chip.addEventListener('click', () => applyPreset(preset));
    presetChips.append(chip);
  }
  presetBox.append(presetChips);

  // ---- Sequences ---------------------------------------------------------------------
  const originalBlock = el('section', 'sim__block');
  originalBlock.append(el('h3', 'sim__block-title', T.originalTitle));
  const originalGrid = el('div', 'sim-codons');
  originalBlock.append(originalGrid);
  renderCodons(originalGrid, original);

  const currentBlock = el('section', 'sim__block');
  currentBlock.append(el('h3', 'sim__block-title', T.currentTitle));
  const currentGrid = el('div', 'sim-codons');
  currentBlock.append(currentGrid);
  const hint = el('p', 'sim__hint text-small text-muted', T.codonHint);
  currentBlock.append(hint);

  // ---- Actions --------------------------------------------------------------------------
  const actions = el('div', 'sim__actions');
  const chooseLabel = el('span', 'practice__choose-label', T.chooseBase);
  const baseButtons = BASES.map((base) => {
    const button = el('button', `practice__button base--${base.toLowerCase()}`, BASE_LETTER[base]);
    button.type = 'button';
    button.setAttribute('aria-label', BASE_NAME[base]);
    button.addEventListener('click', () => applyBase(base));
    return button;
  });
  const deleteButton = el('button', 'button button--secondary', T.deleteSelected);
  deleteButton.type = 'button';
  deleteButton.addEventListener('click', applyDelete);
  const undoButton = el('button', 'button button--ghost button--small', T.undo);
  undoButton.type = 'button';
  undoButton.addEventListener('click', undo);
  const resetButton = el('button', 'button button--secondary button--small', T.reset);
  resetButton.type = 'button';
  resetButton.addEventListener('click', reset);
  actions.append(chooseLabel, ...baseButtons, deleteButton, undoButton, resetButton);

  const message = el('p', 'sim__message');
  message.setAttribute('aria-live', 'polite');

  const result = el('section', 'sim__result panel');
  result.setAttribute('aria-live', 'polite');

  const history = el('div', 'sim__history');

  host.append(instruction, modeBox, presetBox, originalBlock, currentBlock, actions, message, result, history);

  // ---- Behaviour -------------------------------------------------------------------------
  function select(index) {
    selected = selected === index ? null : index;
    message.textContent =
      selected === null ? '' : T.selectedInfo(selected + 1, current[selected], mode);
    render();
  }

  function record(op) {
    const full = { ...op, from: current[op.position] };
    current = applyOp(current, op);
    ops.push(full);
    selected = null;
    message.textContent = '';
    render();
  }

  function applyBase(base) {
    if (selected === null) {
      message.textContent = T.pickPosition;
      return;
    }
    if (mode === 'sub' && current[selected] === base) {
      message.textContent = T.sameBase;
      return;
    }
    record({ type: mode, position: selected, base });
  }

  function applyDelete() {
    if (selected === null || selected >= current.length) {
      message.textContent = T.pickPosition;
      return;
    }
    if (current.length < 4) {
      message.textContent = T.tooShort;
      return;
    }
    record({ type: 'del', position: selected });
  }

  function replay(list) {
    current = original;
    ops = [];
    for (const op of list) {
      ops.push({ ...op, from: current[op.position] });
      current = applyOp(current, op);
    }
  }

  function applyPreset(preset) {
    replay(preset.ops);
    mode = preset.ops.at(-1).type;
    selected = null;
    message.textContent = T.presetApplied(preset.title);
    render();
  }

  function undo() {
    replay(ops.slice(0, -1).map(({ from, ...op }) => op));
    selected = null;
    message.textContent = '';
    render();
  }

  function reset() {
    replay([]);
    selected = null;
    message.textContent = '';
    render();
  }

  // ---- Rendering ---------------------------------------------------------------------------
  function renderResult() {
    const info = classify(original, current);
    const kind = KIND_TEXT[info.kind];
    result.className = `sim__result panel panel--${kind.severity}`;
    result.replaceChildren();
    result.append(el('h3', 'panel__title', kind.title), el('p', '', kind.text(info)));

    const facts = el('dl', 'facts');
    const row = (term, value) => {
      const r = el('div', 'facts__row');
      r.append(el('dt', 'facts__term', term), el('dd', 'facts__value', value));
      facts.append(r);
    };
    row(T.proteinLength, `${T.aminoUnit(info.before.length)} → ${T.aminoUnit(info.after.length)}`);
    if (info.kind === 'missense' || info.kind === 'nonsense' || info.kind === 'frameshift') {
      const i = info.firstDifference;
      const before = info.before[i] === undefined ? AMINO['*'].name : AMINO[info.before[i]].name;
      const after = info.after[i] === undefined ? AMINO['*'].name : AMINO[info.after[i]].name;
      row(T.firstChange, `№ ${i + 1}: ${before} → ${after}`);
    }
    if (info.kind !== 'none') result.append(facts);
  }

  function renderHistory() {
    history.replaceChildren(el('h3', 'sim__block-title', T.historyTitle));
    if (!ops.length) {
      history.append(el('p', 'text-muted text-small', T.noHistory));
      return;
    }
    const list = el('ol', 'sim__history-list');
    ops.forEach((op) => list.append(el('li', '', T.opText(op, op.position))));
    history.append(list);
  }

  function render() {
    for (const { key, chip } of modeButtons) chip.setAttribute('aria-pressed', String(key === mode));
    renderCodons(currentGrid, current, {
      reference: original,
      selected,
      onSelect: select,
      showEnd: mode === 'ins',
    });
    const needsBase = mode === 'sub' || mode === 'ins';
    chooseLabel.hidden = !needsBase;
    baseButtons.forEach((b) => (b.hidden = !needsBase));
    deleteButton.hidden = needsBase;
    undoButton.disabled = ops.length === 0;
    resetButton.disabled = ops.length === 0;
    renderResult();
    renderHistory();
  }

  render();
  return { reset, applyPreset, getSequence: () => current };
}
