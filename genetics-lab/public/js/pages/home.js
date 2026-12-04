// Home page: builds the topic index from the shared page list in config.js
// and starts the decorative hero helix.

import { PAGES, UI, ROOT } from '../core/config.js';
import { startHeroHelix } from './hero-helix.js';

const list = document.getElementById('topic-index');

if (list) {
  for (const page of PAGES.filter((p) => p.id !== 'home')) {
    const item = document.createElement('li');

    const row = document.createElement('a');
    row.className = 'index-row';
    row.href = ROOT + page.href;

    const title = document.createElement('h3');
    title.className = 'index-row__title';
    title.textContent = page.title;

    const text = document.createElement('p');
    text.className = 'index-row__text';
    text.textContent = page.description;

    const ready = page.status === 'ready';
    const badge = document.createElement('span');
    badge.className = `badge ${ready ? 'badge--ready' : 'badge--soon'}`;
    badge.textContent = ready ? UI.statusReady : UI.statusSoon;

    row.append(title, text, badge);
    item.append(row);
    list.append(item);
  }
}

const canvas = document.getElementById('hero-helix');
if (canvas) startHeroHelix(canvas);
