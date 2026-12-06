// Central site configuration.
// Every page title, navigation label and shared text lives here, so the
// Bulgarian wording is edited in ONE place and reused everywhere.

export const SITE = {
  brand: 'GENETICS LAB',
  tagline: 'Медицината на бъдещето',
  projectTitle: 'Биоинженери и ИТ специалисти – медицината на бъдещето',
  footerText:
    'Образователен проект по биология. Съдържанието е с учебна цел и не представлява медицински съвет.',
};

// Shared interface strings (buttons, messages, states).
export const UI = {
  menuOpen: 'Отвори менюто',
  menuClose: 'Затвори менюто',
  mainNavLabel: 'Основна навигация',
  footerNavLabel: 'Страници на сайта',
  skipToContent: 'Към съдържанието',
  tocTitle: 'В този раздел',
  loading: 'Зареждане...',
  resetCamera: 'Нулиране на изгледа',
  viewerHint: 'Завърти с влачене · Приближи със скролиране или щипване',
  webglUnsupported:
    'Вашият браузър или устройство не поддържа 3D графика (WebGL). Опитайте с друг браузър.',
  viewerError: 'Възникна грешка при зареждането на 3D сцената.',
  statusReady: 'Достъпно',
  statusSoon: 'Очаквайте скоро',
  comingSoonTitle: 'Разделът се изгражда',
  comingSoonText:
    'Съдържанието и интерактивните елементи на този раздел ще бъдат добавени на следващ етап от разработката.',
  backHome: 'Към началната страница',
};

// All main pages. `id` must match <body data-page="..."> in each HTML file.
// `status` is 'ready' once the section is fully built, otherwise 'soon'.
// Change it to 'ready' at the end of the stage that completes the page.
export const PAGES = [
  {
    id: 'home',
    href: 'index.html',
    title: 'Начало',
    navLabel: 'Начало',
    description: 'Добре дошли във виртуалната генетична лаборатория.',
    status: 'ready',
  },
  {
    id: 'dna',
    href: 'dna-and-genes.html',
    title: 'ДНК и гени',
    navLabel: 'ДНК и гени',
    description: 'Структурата на ДНК, гените и хромозомите, с 3D модел на двойната спирала.',
    status: 'ready',
  },
  {
    id: 'mutations',
    href: 'mutations.html',
    title: 'Генетични мутации',
    navLabel: 'Мутации',
    description: 'Как се променя генетичният код и какви са последствията, със симулатор.',
    status: 'ready',
  },
  {
    id: 'diseases',
    href: 'hereditary-diseases.html',
    title: 'Наследствени заболявания',
    navLabel: 'Заболявания',
    description: 'Муковисцидоза, сърповидноклетъчна анемия, хемофилия и други примери.',
    status: 'ready',
  },
  {
    id: 'diagnostics',
    href: 'diagnostics.html',
    title: 'Методи за генетична диагностика',
    navLabel: 'Диагностика',
    description: 'Как се откриват генетични промени: PCR, секвениране и анализ на хромозоми.',
    status: 'ready',
  },
  {
    id: 'bioprinting',
    href: 'bioprinting.html',
    title: '3D биопринтиране',
    navLabel: '3D биопринтиране',
    description: 'Как се изграждат тъкани слой по слой и докъде е стигнала науката.',
    status: 'ready',
  },
  {
    id: 'lab',
    href: 'laboratory.html',
    title: 'Интерактивна лаборатория',
    navLabel: 'Лаборатория',
    description: 'Симулатори, 3D модели и тест за самопроверка на едно място.',
    status: 'ready',
  },
];

// Absolute URL of the site root (the folder that contains index.html), so links
// work from any folder depth (for example from /dev/).
export const ROOT = new URL('../../', import.meta.url).href;
