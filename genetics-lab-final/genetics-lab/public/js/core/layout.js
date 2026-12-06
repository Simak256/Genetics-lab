// Shared page layout: builds the header, navigation and footer on every page,
// and loads the web fonts. Each HTML page only needs:
//   <body data-page="dna"> ... <main id="main"></main> ...
//   <script type="module" src="js/core/layout.js"></script>

import { SITE, UI, PAGES, ROOT } from './config.js';

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) node.append(child);
  return node;
}

// Fonts: Unbounded (display), Golos Text (body), JetBrains Mono (DNA sequences).
// All three include Cyrillic. If the network blocks them, system fonts are used.
function loadFonts() {
  if (document.querySelector('link[data-fonts]')) return;
  document.head.append(
    el('link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }),
    el('link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }),
    el('link', {
      rel: 'stylesheet',
      'data-fonts': '',
      href:
        'https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700' +
        '&family=Unbounded:wght@400;600;700&family=JetBrains+Mono:wght@500&display=swap',
    }),
  );
}

function buildHeader(currentId) {
  const brand = el('a', { class: 'brand', href: ROOT + 'index.html' }, [
    el('img', { class: 'brand__logo', src: ROOT + 'favicon.svg', alt: '', width: '36', height: '36' }),
    el('span', { class: 'brand__text' }, [
      el('span', { class: 'brand__name', text: SITE.brand }),
      el('span', { class: 'brand__tagline', text: SITE.tagline }),
    ]),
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
    const link = el('a', { class: 'nav__link', href: ROOT + page.href, text: page.navLabel });
    if (page.id === currentId) link.setAttribute('aria-current', 'page');
    list.append(el('li', {}, [link]));
  }

  const nav = el('nav', { class: 'nav', id: 'site-nav', 'aria-label': UI.mainNavLabel }, [list]);

  function setOpen(open) {
    nav.classList.toggle('nav--open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? UI.menuClose : UI.menuOpen);
  }
  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('nav--open')));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('nav--open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  return el('header', { class: 'site-header' }, [
    el('div', { class: 'container site-header__inner' }, [brand, toggle, nav]),
  ]);
}

function buildFooter() {
  const links = el('ul', { class: 'site-footer__links' });
  for (const page of PAGES) {
    links.append(el('li', {}, [el('a', { href: ROOT + page.href, text: page.navLabel })]));
  }

  return el('footer', { class: 'site-footer' }, [
    el('div', { class: 'container site-footer__inner' }, [
      el('div', {}, [
        el('p', { class: 'site-footer__brand', text: `${SITE.brand} – ${SITE.tagline}` }),
        el('p', { class: 'site-footer__text', text: SITE.footerText }),
      ]),
      el('nav', { 'aria-label': UI.footerNavLabel }, [links]),
    ]),
  ]);
}

function init() {
  loadFonts();

  const currentId = document.body.dataset.page || '';
  const page = PAGES.find((p) => p.id === currentId);
  if (page && page.id !== 'home') document.title = `${page.title} – ${SITE.brand}`;

  document.body.prepend(
    el('a', { class: 'skip-link', href: '#main', text: UI.skipToContent }),
    buildHeader(currentId),
  );
  document.body.append(buildFooter());
}

init();
