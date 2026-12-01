// Shared page layout: builds the header, navigation and footer on every page.
// Each HTML page only needs:
//   <body data-page="dna"> ... <main id="main"></main> ...
//   <script type="module" src="js/core/layout.js"></script>

import { SITE, UI, PAGES } from './config.js';

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) node.append(child);
  return node;
}

function buildHeader(currentId) {
  const brand = el('a', { class: 'brand', href: 'index.html' }, [
    el('span', { class: 'brand__name', text: SITE.brand }),
    el('span', { class: 'brand__tagline', text: SITE.tagline }),
  ]);

  const toggle = el('button', {
    class: 'nav-toggle',
    type: 'button',
    'aria-expanded': 'false',
    'aria-controls': 'site-nav',
    'aria-label': UI.menuOpen,
  }, [el('span', { class: 'nav-toggle__bar' })]);

  const list = el('ul', { class: 'nav__list' });
  for (const page of PAGES) {
    const link = el('a', { class: 'nav__link', href: page.href, text: page.navLabel });
    if (page.id === currentId) link.setAttribute('aria-current', 'page');
    list.append(el('li', {}, [link]));
  }

  const nav = el('nav', { class: 'nav', id: 'site-nav', 'aria-label': UI.mainNavLabel }, [list]);

  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('nav--open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? UI.menuClose : UI.menuOpen);
  });

  return el('header', { class: 'site-header' }, [
    el('div', { class: 'container site-header__inner' }, [brand, toggle, nav]),
  ]);
}

function buildFooter() {
  return el('footer', { class: 'site-footer' }, [
    el('div', { class: 'container' }, [
      el('p', { class: 'site-footer__title', text: `${SITE.brand} – ${SITE.tagline}` }),
      el('p', { class: 'site-footer__text', text: SITE.footerText }),
    ]),
  ]);
}

function init() {
  const currentId = document.body.dataset.page || '';
  const page = PAGES.find((p) => p.id === currentId);
  if (page) document.title = `${page.title} – ${SITE.brand}`;

  document.body.prepend(
    el('a', { class: 'skip-link', href: '#main', text: UI.skipToContent }),
    buildHeader(currentId),
  );
  document.body.append(buildFooter());
}

init();
