// Home page (foundation version).
// Builds the navigation cards from the shared page list in config.js.
// The full visual design of this page is part of Stage 2.

import { PAGES } from '../core/config.js';

const grid = document.getElementById('topic-cards');

if (grid) {
  for (const page of PAGES.filter((p) => p.id !== 'home')) {
    const card = document.createElement('a');
    card.className = 'card';
    card.href = page.href;

    const title = document.createElement('h3');
    title.className = 'card__title';
    title.textContent = page.title;

    const text = document.createElement('p');
    text.className = 'card__text';
    text.textContent = page.description;

    card.append(title, text);
    grid.append(card);
  }
}
