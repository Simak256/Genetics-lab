// Honest "section under construction" notice for pages that are not built yet.
// It is removed from a page as soon as that page's real content is implemented.

import { UI, PAGES, ROOT } from './config.js';

const main = document.getElementById('main');
const page = PAGES.find((p) => p.id === document.body.dataset.page);

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

if (main && page) {
  main.innerHTML = '';

  const container = make('div', 'container container--narrow section');

  const title = make('h1', '', page.title);
  const lead = make('p', 'lead', page.description);

  const panel = make('div', 'panel panel--info');
  panel.append(make('h2', 'panel__title', UI.comingSoonTitle), make('p', '', UI.comingSoonText));

  const actions = make('div', 'cluster');
  actions.style.marginTop = 'var(--space-6)';
  const back = make('a', 'button button--secondary', UI.backHome);
  back.href = ROOT + 'index.html';
  actions.append(back);

  container.append(title, lead, panel, actions);
  main.append(container);
}
