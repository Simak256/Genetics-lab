// Cards with examples of hereditary diseases, filtered by kind of inheritance.
// All texts are in data/diseases-page.js.

import { DISEASES, GROUPS, GROUP_LABEL, CARDS_TEXT as T } from '../data/diseases-page.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountDiseaseCards(host) {
  host.classList.add('diseases');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  const filterTitle = el('p', 'sim__group-title', T.filterTitle);
  const chips = el('div', 'chips');
  const status = el('p', 'text-small text-muted diseases__count');
  status.setAttribute('aria-live', 'polite');
  const grid = el('ul', 'grid grid--2 diseases__grid');
  host.append(filterTitle, chips, status, grid);

  const cards = DISEASES.map((disease) => {
    const item = el('li');
    const card = el('article', 'card disease');
    const head = el('div', 'disease__head');
    head.append(el('h3', 'card__title', disease.title), el('span', 'badge', GROUP_LABEL[disease.group]));
    const facts = el('dl', 'facts');
    for (const [term, value] of disease.facts) {
      const row = el('div', 'facts__row');
      row.append(el('dt', 'facts__term', term), el('dd', 'facts__value', value));
      facts.append(row);
    }
    card.append(head, el('p', 'card__text', disease.summary), facts);
    item.append(card);
    grid.append(item);
    return { disease, item };
  });

  const buttons = GROUPS.map((group) => {
    const chip = el('button', 'chip', group.title);
    chip.type = 'button';
    chip.addEventListener('click', () => filter(group.id));
    chips.append(chip);
    return { id: group.id, chip };
  });

  function filter(groupId) {
    let shown = 0;
    for (const { disease, item } of cards) {
      const visible = groupId === 'all' || disease.group === groupId;
      item.hidden = !visible;
      if (visible) shown += 1;
    }
    for (const b of buttons) b.chip.setAttribute('aria-pressed', String(b.id === groupId));
    status.textContent = T.shown(shown);
  }

  filter('all');
}
