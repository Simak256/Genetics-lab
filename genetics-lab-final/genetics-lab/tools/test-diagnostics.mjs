// Checks the maths of the diagnostics widgets and the data of the diagnostics page.
// Run with:  node tools/test-diagnostics.mjs

import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const math = await import(pathToFileURL(join(root, 'js/diagnostics/diagnostics-math.js')).href);
const data = await import(pathToFileURL(join(root, 'js/data/diagnostics-page.js')).href);
const { pcrCopies, migration, traceHeight } = math;

let failed = 0;
let passed = 0;
function check(name, condition, details = '') {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error(`НЕУСПЕХ: ${name} ${details}`);
  }
}

// PCR: perfect doubling, a lower efficiency gives fewer copies
check('0 цикъла → 1 копие', pcrCopies(0) === 1);
check('10 цикъла → 1024', pcrCopies(10) === 1024);
check('30 цикъла → 2^30', pcrCopies(30) === 1073741824);
check('по-ниска ефективност → по-малко копия', pcrCopies(30, 0.8) < pcrCopies(30, 1));
check('ефективност 0 → без размножаване', pcrCopies(30, 0) === 1);
check('формулата за 90 %', Math.abs(pcrCopies(5, 0.9) - 1.9 ** 5) < 1e-9);

// Gel: the shorter the fragment, the farther it travels; everything stays inside 0..1
const sizes = data.GEL_SIZES.ladder;
check('скалата е подредена по големина', sizes.every((s, i) => i === 0 || s > sizes[i - 1]));
let monotonic = true;
for (let i = 1; i < sizes.length; i += 1) if (!(migration(sizes[i]) < migration(sizes[i - 1]))) monotonic = false;
check('по-късият фрагмент стига по-далеч', monotonic);
check('всички стойности са в 0..1', sizes.every((s) => migration(s) >= 0 && migration(s) <= 1));
check('най-късият стига до края', migration(100) === 1);
check('най-дългият остава при гнездото', migration(1000) === 0);
check('мутиралият алел е по-къс от нормалния', data.GEL_SIZES.mutant < data.GEL_SIZES.normal);
check('мутиралият алел стига по-далеч', migration(data.GEL_SIZES.mutant) > migration(data.GEL_SIZES.normal));
check('здравият има една ивица, носителят две, болният една',
  data.GEL_LANES.find((l) => l.id === 'healthy').bands.length === 1 &&
  data.GEL_LANES.find((l) => l.id === 'carrier').bands.length === 2 &&
  data.GEL_LANES.find((l) => l.id === 'affected').bands.length === 1);

// Trace: the peak is highest at the centre of its base; carrier peaks are half as high
const calls = [{ x: 100, bases: [{ base: 'G', height: 1 }] }];
check('пикът е най-висок в центъра', traceHeight('G', 100, calls) === 1 && traceHeight('G', 120, calls) < 0.1);
check('другите бази нямат пик', traceHeight('A', 100, calls) === 0);
const carrier = [{ x: 100, bases: [{ base: 'G', height: 0.5 }, { base: 'A', height: 0.5 }] }];
check('носителят има два равни пика', traceHeight('G', 100, carrier) === traceHeight('A', 100, carrier));

// Page data
check('позицията е в последователността', data.TRACE_VARIANT_INDEX >= 0 && data.TRACE_VARIANT_INDEX < data.TRACE_SEQUENCE.length);
check('последователността съдържа само А, Т, Г, Ц', /^[ATGC]+$/.test(data.TRACE_SEQUENCE));
const variant = data.TRACE_SEQUENCE[data.TRACE_VARIANT_INDEX];
const modes = data.TRACE_TEXT.modes;
check('здравият показва нормалната база', modes[0].bases.length === 1 && modes[0].bases[0] === variant);
check('носителят показва две бази', modes[1].bases.length === 2 && modes[1].bases.includes(variant));
check('болният показва променената база', modes[2].bases.length === 1 && modes[2].bases[0] !== variant);
check('уникални методи', new Set(data.METHODS.map((m) => m.id)).size === data.METHODS.length);
check('всеки метод има всички полета', data.METHODS.every((m) => m.title && m.level && m.summary && m.finds && m.example && m.limit));
check('PCR анимацията има 4 стъпки', data.PCR_STEPPER_TEXT.steps.length === 4);
check('форматиране на 2^30', data.PCR_CALC_TEXT.formatCopies(2 ** 30).includes('10^9'));
check('форматиране на малко число', data.PCR_CALC_TEXT.formatCopies(1024).replace(/\s/g, '').includes('1024'));

console.log(`Тест на диагностиката: ${passed} успешни проверки, ${failed} неуспешни.`);
if (failed) process.exit(1);
