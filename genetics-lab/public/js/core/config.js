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
  skipToContent: 'Към съдържанието',
  loading: 'Зареждане...',
  resetCamera: 'Нулиране на изгледа',
  viewerHint: 'Завърти с влачене · Приближи със скролиране или щипване',
  webglUnsupported:
    'Вашият браузър или устройство не поддържа 3D графика (WebGL). Опитайте с друг браузър.',
  viewerError: 'Възникна грешка при зареждането на 3D сцената.',
  comingSoonTitle: 'Разделът се изгражда',
  comingSoonText:
    'Съдържанието и интерактивните елементи на този раздел ще бъдат добавени на следващ етап от разработката.',
  backHome: 'Към началната страница',
};

// All main pages. `id` must match <body data-page="..."> in each HTML file.
export const PAGES = [
  {
    id: 'home',
    href: 'index.html',
    title: 'Начало',
    navLabel: 'Начало',
    description: 'Добре дошли във виртуалната генетична лаборатория.',
  },
  {
    id: 'dna',
    href: 'dna-and-genes.html',
    title: 'ДНК и гени',
    navLabel: 'ДНК и гени',
    description: 'Изследвай структурата на ДНК, гените и хромозомите.',
  },
  {
    id: 'mutations',
    href: 'mutations.html',
    title: 'Генетични мутации',
    navLabel: 'Мутации',
    description: 'Как се променя генетичният код и какви са последствията.',
  },
  {
    id: 'diseases',
    href: 'hereditary-diseases.html',
    title: 'Наследствени заболявания',
    navLabel: 'Заболявания',
    description: 'Как генетичните промени са свързани с наследствените болести.',
  },
  {
    id: 'diagnostics',
    href: 'diagnostics.html',
    title: 'Методи за генетична диагностика',
    navLabel: 'Диагностика',
    description: 'Как съвременната медицина открива генетични промени.',
  },
  {
    id: 'bioprinting',
    href: 'bioprinting.html',
    title: '3D биопринтиране',
    navLabel: '3D биопринтиране',
    description: 'Как се изграждат тъкани слой по слой.',
  },
  {
    id: 'lab',
    href: 'laboratory.html',
    title: 'Интерактивна лаборатория',
    navLabel: 'Лаборатория',
    description: 'Симулатори, модели и тест за самопроверка.',
  },
];
