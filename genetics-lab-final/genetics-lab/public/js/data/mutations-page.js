// Bulgarian texts for the "Генетични мутации" page: the mutation simulator and the
// chromosome-rearrangement viewer. Keep ALL visitor-facing wording here.

import { BASE_LETTER } from './dna-info.js';

// The example gene of the simulator (coding strand, 5'→3'): 11 codons and a stop codon.
// Protein: Met-Ala-Lys-Phe-Gly-Ser-Arg-Tyr-Glu-His-Lys.
export const EXAMPLE_GENE = 'ATGGCCAAATTCGGATCCCGATATGAGCACAAGTGA';

// Amino acids: one-letter key (as in genetic-code.js) → Bulgarian name and short name.
export const AMINO = {
  A: { name: 'аланин', short: 'Ала' },
  R: { name: 'аргинин', short: 'Арг' },
  N: { name: 'аспарагин', short: 'Асн' },
  D: { name: 'аспарагинова киселина', short: 'Асп' },
  C: { name: 'цистеин', short: 'Цис' },
  Q: { name: 'глутамин', short: 'Глн' },
  E: { name: 'глутаминова киселина', short: 'Глу' },
  G: { name: 'глицин', short: 'Гли' },
  H: { name: 'хистидин', short: 'Хис' },
  I: { name: 'изолевцин', short: 'Иле' },
  L: { name: 'левцин', short: 'Лей' },
  K: { name: 'лизин', short: 'Лиз' },
  M: { name: 'метионин', short: 'Мет' },
  F: { name: 'фенилаланин', short: 'Фен' },
  P: { name: 'пролин', short: 'Про' },
  S: { name: 'серин', short: 'Сер' },
  T: { name: 'треонин', short: 'Тре' },
  W: { name: 'триптофан', short: 'Три' },
  Y: { name: 'тирозин', short: 'Тир' },
  V: { name: 'валин', short: 'Вал' },
  '*': { name: 'стоп кодон', short: 'Стоп' },
};

export const MODES = {
  sub: 'Замяна на база',
  ins: 'Вмъкване на база',
  del: 'Изтриване на база',
};

export const SIM_TEXT = {
  ariaLabel: 'Симулатор на генетични мутации',
  instruction:
    'Избери вид промяна, кликни върху база в долната последователност и после избери новата база. Под всеки кодон се показва аминокиселината, която той кодира.',
  modeTitle: 'Вид промяна',
  presetsTitle: 'Готови примери',
  originalTitle: 'Начална последователност',
  currentTitle: 'Твоята последователност',
  codonHint: 'Базите са подредени по три (кодони). Показана е кодиращата верига; в иРНК Т се заменя с У.',
  chooseBase: 'Избери новата база',
  deleteSelected: 'Изтрий избраната база',
  undo: 'Отмени последната промяна',
  reset: 'Започни отначало',
  historyTitle: 'Направени промени',
  noHistory: 'Още няма направени промени.',
  endOfSequence: 'Край на последователността',
  stop: 'Стоп',
  noAmino: 'непълен кодон',
  pickPosition: 'Първо избери база в долната последователност.',
  sameBase: 'Това е същата база, затова нищо не се променя. Избери друга.',
  tooShort: 'Последователността е твърде къса, за да се изтрие още база.',
  selectedInfo: (n, base, mode) =>
    mode === 'ins'
      ? `Избрана позиция ${n}. Новата база ще се вмъкне пред ${BASE_LETTER[base] ?? 'края'}.`
      : `Избрана позиция ${n}: ${BASE_LETTER[base]}.`,
  presetApplied: (title) => `Пример: ${title}. Можеш да продължиш с още промени или да започнеш отначало.`,
  proteinLength: 'Дължина на протеина',
  aminoUnit: (n) => `${n} ${n === 1 ? 'аминокиселина' : 'аминокиселини'}`,
  firstChange: 'Първа променена аминокиселина',
  opText: (op, position) => {
    const n = position + 1;
    if (op.type === 'sub') return `Замяна на база № ${n}: ${BASE_LETTER[op.from]} → ${BASE_LETTER[op.base]}`;
    if (op.type === 'ins') return `Вмъкване на ${BASE_LETTER[op.base]} пред база № ${n}`;
    return `Изтриване на база № ${n} (${BASE_LETTER[op.from]})`;
  },
};

const name = (aa) => (aa === undefined ? 'нищо' : AMINO[aa].name);
const aminoCount = (n) => `${n} ${n === 1 ? 'аминокиселина' : 'аминокиселини'}`;
const basesCount = (n) => `${n} ${n === 1 ? 'база' : 'бази'}`;

// Explanation for every kind of mutation (see classify() in genetic-code.js).
// severity picks the colour of the panel: info, success, warning, danger (css/components.css).
export const KIND_TEXT = {
  none: {
    title: 'Още няма промяна',
    severity: 'info',
    text: () =>
      'Последователността е същата като в началото. Направи промяна или избери готов пример, за да видиш как се променя протеинът.',
  },
  silent: {
    title: 'Мълчалива мутация',
    severity: 'success',
    text: () =>
      'Кодонът е променен, но кодира същата аминокиселина, затова протеинът е непроменен. Това е възможно, защото генетичният код е излишен: повечето аминокиселини имат по няколко кодона.',
  },
  missense: {
    title: 'Мисенс мутация (смяна на аминокиселина)',
    severity: 'warning',
    text: (info) => {
      const i = info.firstDifference;
      const sickle = info.before[i] === 'E' && info.after[i] === 'V';
      return `Аминокиселина № ${i + 1} е заменена: ${name(info.before[i])} става ${name(info.after[i])}. Протеинът е със същата дължина, но една негова част е различна. Ефектът зависи от мястото: понякога е незначителен, понякога протеинът престава да работи.${sickle ? ' Точно такава замяна (глутаминова киселина → валин) причинява сърповидноклетъчната анемия.' : ''}`;
    },
  },
  nonsense: {
    title: 'Нонсенс мутация (поява на стоп кодон)',
    severity: 'danger',
    text: (info) =>
      `Кодонът на аминокиселина № ${info.firstDifference + 1} се е превърнал в стоп кодон. Синтезът спира рано и се получава по-къс протеин (${info.after.length} вместо ${info.before.length} аминокиселини), който обикновено не работи.`,
  },
  'stop-loss': {
    title: 'Загуба на стоп кодона',
    severity: 'warning',
    text: () =>
      'Стоп кодонът е променен и вече кодира аминокиселина. Синтезът не спира там, където трябва, и протеинът излиза по-дълъг. В клетката той продължава до следващия стоп кодон по иРНК.',
  },
  'start-loss': {
    title: 'Загуба на стартовия кодон',
    severity: 'danger',
    text: () =>
      'Променен е кодонът АТГ, от който започва синтезът на протеина. Рибозомата не може да започне от това място и протеинът обикновено не се образува.',
  },
  'inframe-insertion': {
    title: 'Вмъкване без отместване на рамката',
    severity: 'warning',
    text: (info) => {
      const diff = info.after.length - info.before.length;
      const effect =
        diff > 0
          ? `Протеинът става по-дълъг с ${aminoCount(diff)}.`
          : 'Протеинът запазва дължината си, но на мястото на промяната е променена аминокиселина или е достигнат ранен стоп кодон.';
      return `Вмъкнати са ${basesCount(info.lengthChange)}, число, което се дели на 3. Рамката на четене се запазва и аминокиселините след мястото на промяната си остават същите. ${effect} Ефектът може да е слаб или тежък, според мястото.`;
    },
  },
  'inframe-deletion': {
    title: 'Изтриване без отместване на рамката',
    severity: 'warning',
    text: (info) => {
      const diff = info.before.length - info.after.length;
      const effect =
        diff > 0
          ? `Протеинът губи ${aminoCount(diff)} на това място.`
          : 'Протеинът запазва дължината си, но на мястото на промяната е променена аминокиселина.';
      return `Изтрити са ${basesCount(-info.lengthChange)}, число, което се дели на 3. Рамката на четене се запазва, затова следващите аминокиселини не се променят. ${effect}${diff === 1 ? ' Така най-често се променя протеинът при муковисцидоза: липсва една аминокиселина (фенилаланин).' : ''}`;
    },
  },
  frameshift: {
    title: 'Мутация с отместване на рамката',
    severity: 'danger',
    text: (info) => {
      const n = Math.abs(info.lengthChange);
      const added = info.lengthChange > 0;
      const length =
        info.after.length < info.before.length
          ? `Появява се случаен стоп кодон и протеинът е по-къс: ${aminoCount(info.after.length)} вместо ${info.before.length}.`
          : info.after.length > info.before.length
            ? `Протеинът излиза по-дълъг от нормалното: ${aminoCount(info.after.length)} вместо ${info.before.length}.`
            : 'В този пример протеинът запазва дължината си, но аминокиселините след мястото на промяната са други.';
      return `${added ? 'Вмъкната е' : 'Изтрита е'} ${basesCount(n)}, число, което не се дели на 3. От мястото на промяната нататък всички кодони се групират по нов начин и аминокиселините са съвсем различни. ${length} Протеинът почти никога не работи.`;
    },
  },
};

// Ready-made examples. Positions are 0-based indices into the example gene.
export const PRESETS = [
  { id: 'silent', title: 'мълчалива мутация', short: 'Мълчалива', ops: [{ type: 'sub', position: 14, base: 'G' }] },
  { id: 'missense', title: 'мисенс мутация', short: 'Мисенс', ops: [{ type: 'sub', position: 25, base: 'T' }] },
  { id: 'nonsense', title: 'нонсенс мутация', short: 'Нонсенс', ops: [{ type: 'sub', position: 23, base: 'A' }] },
  { id: 'insert1', title: 'вмъкване на една база', short: 'Вмъкване на 1 база', ops: [{ type: 'ins', position: 6, base: 'G' }] },
  { id: 'delete1', title: 'изтриване на една база', short: 'Изтриване на 1 база', ops: [{ type: 'del', position: 4 }] },
  {
    id: 'delete3',
    title: 'изтриване на три бази',
    short: 'Изтриване на 3 бази',
    ops: [{ type: 'del', position: 6 }, { type: 'del', position: 6 }, { type: 'del', position: 6 }],
  },
];

// ---------------------------------------------------------------------------------
// Chromosome rearrangements. A segment is { n: name, c: colour key, ...flags }.
// Colour keys a/c/g/t use the base colours; 'o' is a neutral segment of another chromosome.
// Flags: changed (marked in the "after" row), flip (inverted), missing (a gap).
const seg = (n, c, flags = {}) => ({ n, c, ...flags });

export const REARRANGE_TEXT = {
  ariaLabel: 'Хромозомни мутации: избор на вид',
  typeTitle: 'Вид хромозомна мутация',
  before: 'Преди',
  after: 'След',
  chromosome1: 'Хромозома 1',
  chromosome2: 'Хромозома 2',
  missingLabel: 'липсва',
};

export const REARRANGEMENTS = [
  {
    id: 'deletion',
    title: 'Делеция',
    text: 'Един участък от хромозомата се губи. Липсват всички гени в него. Така възниква например синдромът „Плач на котка“, при който липсва част от късото рамо на хромозома 5.',
    before: [[seg('А', 'a'), seg('Б', 'c'), seg('В', 'g'), seg('Г', 't')]],
    after: [[seg('А', 'a'), seg('Б', 'c', { missing: true, changed: true }), seg('В', 'g'), seg('Г', 't')]],
  },
  {
    id: 'duplication',
    title: 'Дупликация',
    text: 'Един участък се копира и в хромозомата се получават две негови копия. Гените в него са в повече, което също може да наруши баланса в клетката.',
    before: [[seg('А', 'a'), seg('Б', 'c'), seg('В', 'g'), seg('Г', 't')]],
    after: [[seg('А', 'a'), seg('Б', 'c'), seg('Б', 'c', { changed: true }), seg('В', 'g'), seg('Г', 't')]],
  },
  {
    id: 'inversion',
    title: 'Инверсия',
    text: 'Участък се откъсва, обръща се наобратно и се вмъква на същото място. Гените не липсват, но редът им е обърнат. Ако промяната попадне в ген или между ген и неговия регулаторен участък, тя може да попречи на работата му.',
    before: [[seg('А', 'a'), seg('Б', 'c'), seg('В', 'g'), seg('Г', 't')]],
    after: [[seg('А', 'a'), seg('В', 'g', { flip: true, changed: true }), seg('Б', 'c', { flip: true, changed: true }), seg('Г', 't')]],
  },
  {
    id: 'translocation',
    title: 'Транслокация',
    text: 'Участъци се разменят между две различни хромозоми. Ако при това не се губи материал, човекът може да е здрав, но при образуването на яйцеклетки или сперматозоиди потомството може да получи неравностойно количество материал. Транслокация между хромозоми 9 и 22 е причина за един вид левкемия.',
    before: [
      [seg('А', 'a'), seg('Б', 'c'), seg('В', 'g'), seg('Г', 't')],
      [seg('1', 'o'), seg('2', 'o'), seg('3', 'o'), seg('4', 'o')],
    ],
    after: [
      [seg('А', 'a'), seg('Б', 'c'), seg('3', 'o', { changed: true }), seg('4', 'o', { changed: true })],
      [seg('1', 'o'), seg('2', 'o'), seg('В', 'g', { changed: true }), seg('Г', 't', { changed: true })],
    ],
  },
];
