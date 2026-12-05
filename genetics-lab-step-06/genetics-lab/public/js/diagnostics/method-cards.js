// Cards that summarise the diagnostic methods (texts in data/diagnostics-page.js).

import { METHODS, METHODS_TEXT as T } from '../data/diagnostics-page.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountMethodCards(host) {
  const list = el('ul', 'grid grid--3 methods');
  list.setAttribute('aria-label', T.ariaLabel);
  for (const method of METHODS) {
    const item = el('li');
    const card = el('article', 'card method');
    card.append(el('h3', 'card__title', method.title), el('span', 'badge', method.level), el('p', 'card__text', method.summary));
    const facts = el('dl', 'facts');
    for (const [term, value] of [[T.finds, method.finds], [T.example, method.example], [T.limit, method.limit]]) {
      const row = el('div', 'facts__row');
      row.append(el('dt', 'facts__term', term), el('dd', 'facts__value', value));
      facts.append(row);
    }
    card.append(facts);
    item.append(card);
    list.append(item);
  }
  host.append(list);
}
