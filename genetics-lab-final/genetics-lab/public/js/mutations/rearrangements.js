// Viewer of chromosome mutations (deletion, duplication, inversion, translocation).
// Every chromosome is a row of coloured segments; the "after" row marks what changed.

import { REARRANGEMENTS, REARRANGE_TEXT as T } from '../data/mutations-page.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function chromosomeRow(segments) {
  const row = el('div', 'chromo-row');
  for (const s of segments) {
    const node = el('span', `seg seg--${s.c}`, s.missing ? '' : s.n);
    if (s.missing) {
      node.classList.add('is-missing');
      node.setAttribute('aria-label', T.missingLabel);
    }
    if (s.flip) node.classList.add('is-flipped');
    if (s.changed) node.classList.add('is-changed');
    row.append(node);
  }
  return row;
}

export function mountRearrangements(host) {
  host.classList.add('rearr');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  const title = el('p', 'sim__group-title', T.typeTitle);
  const chips = el('div', 'chips');
  const stage = el('div', 'rearr__stage');
  const caption = el('div', 'rearr__caption');
  caption.setAttribute('aria-live', 'polite');
  host.append(title, chips, stage, caption);

  const buttons = REARRANGEMENTS.map((type) => {
    const chip = el('button', 'chip', type.title);
    chip.type = 'button';
    chip.addEventListener('click', () => show(type.id));
    chips.append(chip);
    return { id: type.id, chip };
  });

  function show(id) {
    const type = REARRANGEMENTS.find((t) => t.id === id);
    for (const b of buttons) b.chip.setAttribute('aria-pressed', String(b.id === id));
    stage.replaceChildren();
    for (const [label, rows] of [[T.before, type.before], [T.after, type.after]]) {
      const block = el('div', 'rearr__block');
      block.append(el('p', 'rearr__label', label));
      rows.forEach((segments, i) => {
        const line = el('div', 'rearr__line');
        if (rows.length > 1) line.append(el('span', 'rearr__name', i === 0 ? T.chromosome1 : T.chromosome2));
        line.append(chromosomeRow(segments));
        block.append(line);
      });
      stage.append(block);
    }
    caption.replaceChildren(el('h3', 'repl__caption-title', type.title), el('p', 'repl__caption-text', type.text));
  }

  show(REARRANGEMENTS[0].id);
}
