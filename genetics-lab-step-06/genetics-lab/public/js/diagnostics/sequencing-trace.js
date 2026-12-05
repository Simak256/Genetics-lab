// A simulated sequencing trace (Sanger). Every base has its own colour; the height of a peak
// shows the strength of the signal. At a position where the two copies of a gene differ
// (a carrier), two lower peaks overlap. The curves are drawn as SVG paths.

import { BASE_LETTER } from '../data/dna-info.js';
import { TRACE_TEXT as T, TRACE_SEQUENCE, TRACE_VARIANT_INDEX } from '../data/diagnostics-page.js';
import { traceHeight } from './diagnostics-math.js';

const NS = 'http://www.w3.org/2000/svg';
const COLORS = { A: 'var(--base-a)', T: 'var(--base-t)', G: 'var(--base-g)', C: 'var(--base-c)' };
const STEP = 40; // px between two bases
const LEFT = 30;
const HEIGHT = 150;
const BASELINE = 128;
const PEAK = 88;
// Fixed, slightly uneven heights: real peaks are never all equal. No randomness, so every visit looks the same.
const HEIGHTS = [0.9, 0.75, 1, 0.82, 0.7, 0.95, 0.8, 1, 0.72, 0.9, 0.78, 0.96, 0.85, 0.74, 0.92, 0.8];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svg(tag, attrs = {}) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

function buildSvg(variantBases) {
  const width = LEFT * 2 + STEP * (TRACE_SEQUENCE.length - 1);
  const root = svg('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, class: 'trace__svg', role: 'img' });
  root.setAttribute('aria-label', T.ariaLabel);

  // At the variant position the two bases of a carrier are read together: two lower peaks,
  // moved apart by a few pixels so that both can be seen.
  const calls = [...TRACE_SEQUENCE].map((base, i) => {
    const x = LEFT + i * STEP;
    if (i !== TRACE_VARIANT_INDEX) return { x, bases: [{ base, height: HEIGHTS[i] }] };
    const shift = variantBases.length === 1 ? [0] : [-4, 4];
    return {
      x,
      bases: variantBases.map((b) => ({ base: b, height: HEIGHTS[i] / variantBases.length })),
      peaks: variantBases.map((b, k) => ({ x: x + shift[k], bases: [{ base: b, height: HEIGHTS[i] / variantBases.length }] })),
    };
  });
  const peakCalls = calls.flatMap((call) => call.peaks || [call]);

  // highlight of the examined position
  const hx = LEFT + TRACE_VARIANT_INDEX * STEP;
  root.append(svg('rect', { x: hx - STEP / 2, y: 4, width: STEP, height: HEIGHT - 8, rx: 6, class: 'trace__highlight' }));
  root.append(svg('line', { x1: 8, x2: width - 8, y1: BASELINE, y2: BASELINE, class: 'trace__baseline' }));

  for (const base of ['A', 'T', 'G', 'C']) {
    let d = '';
    for (let x = 6; x <= width - 6; x += 2) {
      const y = BASELINE - traceHeight(base, x, peakCalls) * PEAK;
      d += `${d ? 'L' : 'M'}${x},${y.toFixed(1)}`;
    }
    root.append(svg('path', { d, fill: 'none', stroke: COLORS[base], 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  }

  calls.forEach((call, i) => {
    const text = svg('text', { x: call.x, y: 20, 'text-anchor': 'middle', class: 'trace__letter' });
    const letters = call.bases.map((b) => BASE_LETTER[b.base]);
    text.textContent = letters.join('/');
    root.append(text);
    if (i === TRACE_VARIANT_INDEX) text.classList.add('is-variant');
  });
  return root;
}

export function mountSequencingTrace(host) {
  host.classList.add('trace');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  const title = el('p', 'sim__group-title', T.modeTitle);
  const chips = el('div', 'chips');
  const scroll = el('div', 'trace__scroll');
  const caption = el('p', 'trace__caption');
  caption.setAttribute('aria-live', 'polite');
  const summary = el('p', 'text-muted text-small', `${T.summary} ${T.position}: ${TRACE_VARIANT_INDEX + 1}.`);
  host.append(title, chips, scroll, caption, summary);

  const buttons = T.modes.map((mode) => {
    const chip = el('button', 'chip', mode.title);
    chip.type = 'button';
    chip.addEventListener('click', () => show(mode.id));
    chips.append(chip);
    return { id: mode.id, chip };
  });

  function show(id) {
    const mode = T.modes.find((m) => m.id === id);
    for (const b of buttons) b.chip.setAttribute('aria-pressed', String(b.id === id));
    scroll.replaceChildren(buildSvg(mode.bases));
    caption.textContent = mode.text;
  }

  show(T.modes[0].id);
}
