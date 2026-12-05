// Bulgarian texts for the 3D bioprinter simulator (js/bioprinting/bioprinter.js).
// The page itself (methods, bioinks, applications) is written in bioprinting.html.

export const SHAPES = [
  {
    id: 'grid',
    title: 'Решетка',
    text: 'Скеле от пресичащи се линии. Всеки слой е завъртян на 90° спрямо предишния, затова се получават пори, през които могат да преминават хранителни вещества и клетки. Така изглеждат много скелета за тъкани.',
  },
  {
    id: 'tube',
    title: 'Тръба',
    text: 'Тръбичка с двойна стена, основа за модел на кръвоносен съд или друг тръбест орган. Всеки слой е две концентрични обиколки.',
  },
  {
    id: 'disk',
    title: 'Диск',
    text: 'Слоевете се редуват: единият е от концентрични кръгове, а следващият – от лъчи. Така се получава скеле, подобно на тези, които се изследват за хрущял и кост.',
  },
];

// Bioink colours are only illustrative; the key points to a base colour in bioprinter.js
export const BIOINKS = [
  { id: 'cartilage', title: 'Хрущял', color: 'c' },
  { id: 'skin', title: 'Кожа', color: 'g' },
  { id: 'muscle', title: 'Мускул', color: 't' },
  { id: 'nerve', title: 'Нерв', color: 'a' },
];

export const BIOPRINTER_TEXT = {
  ariaLabel: 'Симулатор на 3D биопринтер',
  shapeTitle: 'Какво да се отпечата',
  inkTitle: 'Биомастило',
  inkNote: 'Цветът е условен: различните тъкани се печатат с биомастила, които съдържат различни клетки.',
  layers: 'Брой слоеве',
  nozzle: 'Диаметър на дюзата',
  speed: 'Скорост на анимацията',
  unitMm: 'мм',
  start: 'Старт',
  pause: 'Пауза',
  resume: 'Продължи',
  again: 'Печатай отначало',
  restart: 'Отначало',
  finish: 'Покажи готовия обект',
  readouts: 'Състояние на печата',
  layer: 'Слой',
  layerValue: (current, total) => `${current} от ${total}`,
  height: 'Височина на обекта',
  progress: 'Напредък',
  time: 'Реално време (приблизително)',
  status: {
    idle: 'Натисни „Старт“, за да започне печатът.',
    printing: 'Печатът е в ход: дюзата полага биомастилото слой по слой.',
    paused: 'Печатът е на пауза.',
    done: 'Готово. Обектът е изграден от всички слоеве.',
  },
  timeValue: (seconds) => {
    if (seconds < 90) return `около ${Math.round(seconds)} секунди`;
    return `около ${Math.round(seconds / 60)} минути`;
  },
  percent: (n) => `${n} %`,
  mm: (n) => `${n.toFixed(1).replace('.', ',')} мм`,
  nozzleValue: (d) => `${d.toFixed(1).replace('.', ',')} мм`,
  scaleNote: 'Една клетка на платформата е 1 мм. Размерите са реални, а анимацията е ускорена.',
  nozzleNote: (d) => {
    if (d <= 0.3) {
      return 'Тясна дюза: линиите са по-тънки, детайлите са по-фини, но печатът е по-бавен, а клетките са подложени на по-голямо механично напрежение, докато преминават през дюзата.';
    }
    if (d <= 0.45) {
      return 'Средна дюза: добър компромис между точност, скорост и безопасност за клетките.';
    }
    return 'Широка дюза: печатът е по-бърз, а клетките са подложени на по-малко напрежение, но детайлите са по-груби.';
  },
};
