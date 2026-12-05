// Step-by-step animation of DNA replication.
// The animation itself is pure CSS (see css/widgets.css, rules keyed on
// data-step); this file builds the strands and handles the Previous/Next buttons.
//
// Scientific content shown:
//   step 0  one double-stranded molecule
//   step 1  helicase separates the strands
//   step 2  DNA polymerase builds a new strand along each old one (A–T, G–C)
//   step 3  two identical molecules, each = one old + one new strand
//           (semi-conservative replication)

import { BASE_LETTER } from '../data/dna-info.js';
import { REPLICATION_TEXT as T } from '../data/dna-page.js';
import { COMPLEMENT } from './dna-geometry.js';

const OLD_A = [...'ATGCCGTA'];
const OLD_B = OLD_A.map((b) => COMPLEMENT[b]);
const NEW_A = OLD_A.map((b) => COMPLEMENT[b]); // new strand built along old strand A
const NEW_B = OLD_B.map((b) => COMPLEMENT[b]); // new strand built along old strand B

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function strandRow(name, bases, isNew) {
  const row = el('div', `repl__row repl__row--${name}${isNew ? ' is-new' : ''}`);
  bases.forEach((base, index) => {
    const cell = el('span', `base-cell base--${base.toLowerCase()}`, BASE_LETTER[base]);
    cell.style.setProperty('--i', String(index));
    row.append(cell);
  });
  return row;
}

// `text` defaults to the replication texts. The PCR animation on the diagnostics page
// reuses the same component with its own texts (the strands behave the same way).
export function mountReplicationStepper(host, text = T) {
  host.classList.add('repl');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', text.ariaLabel);
  host.dataset.step = '0';

  const stage = el('div', 'repl__stage');

  const bonds = el('div', 'repl__row repl__row--bonds');
  bonds.setAttribute('aria-hidden', 'true');
  OLD_A.forEach(() => bonds.append(el('span', 'repl__bond')));

  const tag1 = el('span', 'repl__tag repl__tag--1', text.molecule1);
  const tag2 = el('span', 'repl__tag repl__tag--2', text.molecule2);
  stage.append(
    bonds,
    strandRow('old-a', OLD_A, false),
    strandRow('new-a', NEW_A, true),
    strandRow('new-b', NEW_B, true),
    strandRow('old-b', OLD_B, false),
    tag1,
    tag2,
  );

  const legend = el('ul', 'repl__legend');
  const legendOld = el('li', 'repl__legend-item');
  legendOld.append(el('span', 'repl__swatch'), document.createTextNode(text.legendOld));
  const legendNew = el('li', 'repl__legend-item');
  legendNew.append(el('span', 'repl__swatch repl__swatch--new'), document.createTextNode(text.legendNew));
  legend.append(legendOld, legendNew);

  const caption = el('div', 'repl__caption');
  caption.setAttribute('aria-live', 'polite');
  const captionTitle = el('h4', 'repl__caption-title');
  const captionText = el('p', 'repl__caption-text');
  caption.append(captionTitle, captionText);

  const controls = el('div', 'repl__controls');
  const prev = el('button', 'button button--secondary button--small', text.prev);
  prev.type = 'button';
  const indicator = el('span', 'repl__indicator');
  const next = el('button', 'button button--primary button--small', text.next);
  next.type = 'button';
  controls.append(prev, indicator, next);

  host.append(stage, legend, caption, controls);

  let step = 0;
  const last = text.steps.length - 1;

  function render() {
    host.dataset.step = String(step);
    captionTitle.textContent = text.steps[step].title;
    captionText.textContent = text.steps[step].text;
    indicator.textContent = text.stepOf(step + 1, text.steps.length);
    prev.disabled = step === 0;
    next.textContent = step === last ? text.restart : text.next;
  }

  prev.addEventListener('click', () => {
    if (step > 0) step -= 1;
    render();
  });
  next.addEventListener('click', () => {
    step = step === last ? 0 : step + 1;
    render();
  });

  render();
}
