// "В този раздел": a row of links to the sections of a long page.
// Reads every <h2 id="..." data-toc="Short name"> inside <main> and highlights the
// section that is currently on screen.

import { UI } from './config.js';

export function buildToc(nav) {
  if (!nav) return;
  const headings = [...document.querySelectorAll('main h2[id][data-toc]')];
  if (!headings.length) return;

  nav.setAttribute('aria-label', UI.tocTitle);

  const title = document.createElement('p');
  title.className = 'toc__title';
  title.textContent = UI.tocTitle;

  const list = document.createElement('ul');
  list.className = 'toc__list';

  const links = new Map();
  for (const heading of headings) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'toc__link';
    link.href = `#${heading.id}`;
    link.textContent = heading.dataset.toc;
    item.append(link);
    list.append(item);
    links.set(heading.id, link);
  }
  nav.append(title, list);

  // Scroll-spy: mark the link of the section nearest to the top of the screen.
  if (!('IntersectionObserver' in window)) return;
  let activeId = null;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) activeId = entry.target.id;
      }
      for (const [id, link] of links) {
        if (id === activeId) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      }
    },
    { rootMargin: '-15% 0px -70% 0px' },
  );
  headings.forEach((heading) => observer.observe(heading));
}
