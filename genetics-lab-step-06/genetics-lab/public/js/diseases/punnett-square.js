// Interactive Punnett square. The visitor chooses a kind of inheritance and sees the
// parents, the four possible children and the probability of every outcome.
// The logic is in punnett.js, the texts and the four modes are in data/diseases-page.js.

import { PUNNETT_TEXT as T, PUNNETT_MODES } from '../data/diseases-page.js';
import { cross, summarize } from './punnett.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** One allele or chromosome. "ХА" is drawn as Х with a small А above it. */
function tokenNode(token) {
  const node = el('span', 'allele');
  if (token.length === 2 && token[0] === 'Х') {
    node.append('Х', el('sup', '', token[1]));
  } else {
    node.textContent = token;
  }
  return node;
}

function genotypeNode(tokens) {
  const node = el('span', 'genotype');
  // Genotypes are written with the capital letter first (Аа, not аА; ХАХа, not ХаХА).
  // A genotype with the Y chromosome keeps the order mother's gamete, father's gamete.
  const sorted = tokens.includes('Y') ? tokens : [...tokens].sort();
  for (const token of sorted) node.append(tokenNode(token));
  return node;
}

export function mountPunnettSquare(host) {
  host.classList.add('punnett');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  const modeTitle = el('p', 'sim__group-title', T.modeTitle);
  const chips = el('div', 'chips');
  const intro = el('p', 'punnett__intro');
  intro.setAttribute('aria-live', 'polite');

  const parents = el('div', 'punnett__parents');
  const tableWrap = el('div', 'punnett__table-wrap');
  const legend = el('ul', 'punnett__legend');
  const resultTitle = el('h3', 'punnett__title', T.resultTitle);
  const results = el('ul', 'punnett__results');
  const note = el('p', 'punnett__note');

  host.append(modeTitle, chips, intro, parents, tableWrap, legend, resultTitle, results, note);

  const buttons = PUNNETT_MODES.map((mode) => {
    const chip = el('button', 'chip', mode.title);
    chip.type = 'button';
    chip.addEventListener('click', () => show(mode.id));
    chips.append(chip);
    return { id: mode.id, chip };
  });

  for (const outcome of ['healthy', 'carrier', 'affected']) {
    const item = el('li', `punnett__legend-item punnett__legend-item--${outcome}`);
    item.append(el('span', 'punnett__swatch'), document.createTextNode(T.outcomes[outcome]));
    legend.append(item);
  }
  legend.prepend(el('li', 'punnett__legend-title', T.legendTitle));

  function parentBox(role, parent) {
    const box = el('div', 'punnett__parent');
    box.append(el('span', 'punnett__role', role), genotypeNode(parent.genotype), el('span', 'punnett__status', `(${parent.status})`));
    return box;
  }

  function show(id) {
    const mode = PUNNETT_MODES.find((m) => m.id === id);
    for (const b of buttons) b.chip.setAttribute('aria-pressed', String(b.id === id));
    intro.textContent = mode.intro;

    parents.replaceChildren(parentBox(T.mother, mode.mother), parentBox(T.father, mode.father));

    const cells = cross(mode.mother.gametes, mode.father.gametes);
    const table = el('table', 'punnett__table');
    table.setAttribute('aria-label', T.tableLabel);

    const head = el('tr');
    const corner = el('td', 'punnett__corner');
    corner.append(el('span', 'visually-hidden', `${T.gametesMother} / ${T.gametesFather}`));
    head.append(corner);
    for (const gamete of mode.father.gametes) {
      const th = el('th', 'punnett__gamete');
      th.scope = 'col';
      th.title = T.gametesFather;
      th.append(tokenNode(gamete));
      head.append(th);
    }
    table.append(head);

    cells.forEach((row, r) => {
      const tr = el('tr');
      const th = el('th', 'punnett__gamete');
      th.scope = 'row';
      th.title = T.gametesMother;
      th.append(tokenNode(mode.mother.gametes[r]));
      tr.append(th);
      for (const [a, b] of row) {
        const { outcome, label } = mode.classify(a, b);
        const td = el('td', `punnett__cell punnett__cell--${outcome}`);
        td.append(genotypeNode([a, b]));
        td.append(el('span', 'punnett__cell-label', label));
        tr.append(td);
      }
      table.append(tr);
    });
    tableWrap.replaceChildren(table);

    results.replaceChildren();
    for (const group of summarize(cells, mode.classify)) {
      const item = el('li', `punnett__result punnett__result--${group.outcome}`);
      item.append(el('strong', '', T.percent(group.percent)), document.createTextNode(` ${group.label}`));
      results.append(item);
    }
    note.textContent = mode.note;
  }

  show(PUNNETT_MODES[0].id);
}
