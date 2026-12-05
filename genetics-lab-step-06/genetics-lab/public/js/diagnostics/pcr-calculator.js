// PCR calculator: sliders for the number of cycles and the efficiency,
// and the resulting number of copies. Maths in diagnostics-math.js.

import { PCR_CALC_TEXT as T } from '../data/diagnostics-page.js';
import { pcrCopies } from './diagnostics-math.js';

const MAX_CYCLES = 40;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function slider(label, min, max, value, step) {
  const wrap = el('label', 'range');
  const title = el('span', 'range__title', label);
  const output = el('output', 'range__value');
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  wrap.append(title, input, output);
  return { wrap, input, output };
}

export function mountPcrCalculator(host) {
  host.classList.add('pcr-calc');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  const cycles = slider(T.cycles, 0, MAX_CYCLES, 30, 1);
  const efficiency = slider(T.efficiency, 70, 100, 100, 5);

  const resultLabel = el('p', 'pcr-calc__label', T.copies);
  const result = el('p', 'pcr-calc__result');
  result.setAttribute('aria-live', 'polite');
  const meter = el('div', 'meter');
  meter.setAttribute('aria-hidden', 'true');
  const bar = el('div', 'meter__bar');
  meter.append(bar);
  const note = el('p', 'pcr-calc__note text-muted text-small', T.note);

  host.append(cycles.wrap, efficiency.wrap, resultLabel, result, meter, note);

  const maxLog = Math.log10(pcrCopies(MAX_CYCLES, 1));

  function update() {
    const n = Number(cycles.input.value);
    const e = Number(efficiency.input.value) / 100;
    cycles.output.textContent = T.cyclesValue(n);
    efficiency.output.textContent = T.percent(efficiency.input.value);
    const copies = pcrCopies(n, e);
    result.textContent = T.formatCopies(copies);
    bar.style.width = `${(Math.log10(copies) / maxLog) * 100}%`;
  }
  cycles.input.addEventListener('input', update);
  efficiency.input.addEventListener('input', update);
  update();
}
