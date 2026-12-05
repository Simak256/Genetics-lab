# GENETICS LAB – медицината на бъдещето

Образователен сайт за проект по биология: „Биоинженери и ИТ специалисти – медицината на бъдещето".

> Състояние: **Стъпка 5 от 7.** Готови са началната страница, „ДНК и гени“, „Генетични мутации“, „Наследствени заболявания“, „Методи за генетична диагностика“ и „3D биопринтиране“. Готови са и компонентите за хромозома (3D) и кариотип, които се виждат на `dev/chromosomes.html`. Остават страницата „Лаборатория“ (с теста по генетика) и финалната проверка.

## Архитектура

Сайтът е **статичен** (HTML + CSS + Vanilla JavaScript + Three.js). Няма сървърна част и база данни.

| Папка | Предназначение |
|---|---|
| `public/` | Всичко, което се публикува (това е „коренът" на сайта) |
| `public/*.html` | Страниците на сайта |
| `public/css/` | Стилове: `main.css` (входна точка), `tokens.css` (цветове, шрифтове, разстояния), `base.css`, `layout.css`, `components.css`, `article.css`, `explorer.css`, `widgets.css`, `home.css`, `mutations.css`, `diseases.css`, `diagnostics.css`, `bioprinting.css`, `chromosomes.css` |
| `public/dev/design-system.html` | Справочна страница с всички цветове и компоненти |
| `public/js/core/` | Споделени неща: текстове и страници (`config.js`), хедър/навигация/футър (`layout.js`) |
| `public/js/three/` | Преизползваема 3D сцена (`viewer.js`) – въртене, мащабиране, нулиране на изгледа |
| `public/js/dna/` | ДНК: `dna-geometry.js` (чиста математика, без Three.js), `dna-model.js` (3D обекти), `dna-explorer.js` (интерфейсът около модела), упражненията |
| `public/js/data/` | Всички български текстове за съдържанието (панели, надписи, упражнения) |
| `public/js/mutations/` | Генетичен код и мутации: `genetic-code.js` (чиста логика), `mutation-simulator.js`, `rearrangements.js` |
| `public/js/diseases/` | Унаследяване: `punnett.js` (чиста логика), `punnett-square.js`, `disease-cards.js` |
| `public/js/diagnostics/` | Диагностика: `diagnostics-math.js` (чиста логика), `pcr-calculator.js`, `gel-electrophoresis.js`, `sequencing-trace.js`, `method-cards.js` |
| `public/js/bioprinting/` | Биопринтер: `print-paths.js` (чиста геометрия на пътя на дюзата), `bioprinter.js` (3D компонент с Three.js) |
| `public/js/chromosome/` | Хромозоми: `chromosome-model.js` (3D модел), `chromosome-explorer.js`, `karyotype.js` (чиста логика), `karyotype-explorer.js` |
| `public/js/pages/` | Скриптове за конкретни страници |
| `public/js/dev/`, `public/dev/` | Технически тестове (не са в менюто) |
| `public/assets/` | Изображения, 3D модели (GLB) и др. – добавят се при нужда |
| `tools/check-site.mjs` | Автоматична проверка за липсващи файлове и английски текст |

### Защо няма ASP.NET Core?

Всичко, което сайтът прави (3D модели, симулатор на мутации, тест), работи в браузъра.
Сървърът не е необходим, а статичният сайт може да се публикува безплатно в **Cloudflare Pages**,
което **не изпълнява C# код**. C# / ASP.NET Core ще добавим само ако се появи реална нужда от сървър.

## Стартиране на сайта локално

Сайтът трябва да се отвори през малък уеб сървър (не с двоен клик върху файла), защото браузърите
не разрешават JavaScript модули от `file://`.

Вариант 1 (Node.js): `npm start` → отворете http://localhost:5173

Вариант 2 (Python): `cd public && python -m http.server 5173`

Вариант 3 (Visual Studio Code): разширението **Live Server** → „Open with Live Server" върху `public/index.html`.

3D библиотеката Three.js се зарежда от интернет (CDN), затова за 3D сцените е нужна връзка с интернет.

## Проверка на проекта

- `npm run check` – липсващи файлове и английски текст за посетителите.
- `npm test` – проверява геометрията на ДНК модела, генетичния код и мутациите, решетката на Пенет, математиката на диагностиката, пътищата на биопринтера и данните за кариотипа.

Всяка страница с 3D модел съдържа в `<head>` блок `importmap`, който сочи към Three.js в CDN. При смяна на версията го променете във всички такива страници.

## Публикуване (Cloudflare Pages)

1. Качете проекта в GitHub.
2. Cloudflare Pages → Create project → Connect to Git.
3. Build command: *празно*. Build output directory: `public`.
