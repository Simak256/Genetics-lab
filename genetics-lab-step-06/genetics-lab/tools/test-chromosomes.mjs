// Checks the karyotype data and logic.
// Run with:  node tools/test-chromosomes.mjs

import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const data = await import(pathToFileURL(join(root, 'js/data/chromosome-info.js')).href);
const ky = await import(pathToFileURL(join(root, 'js/chromosome/karyotype.js')).href);
const { CHROMOSOMES, SCENARIOS, CHROMOSOME_NOTES, CHROMO_PARTS, CHROMO_PART_ORDER, KARYO_TEXT } = data;

let failed = 0;
let passed = 0;
function check(name, condition, details = '') {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error(`НЕУСПЕХ: ${name} ${details}`);
  }
}

// The human chromosomes: 22 autosomes + X + Y
check('24 различни хромозоми', CHROMOSOMES.length === 24 && new Set(CHROMOSOMES.map((c) => c.id)).size === 24);
check('автозоми от 1 до 22', Array.from({ length: 22 }, (_, i) => String(i + 1)).every((id) => CHROMOSOMES.some((c) => c.id === id)));
check('има Х (кирилица) и Y', CHROMOSOMES.some((c) => c.id === '\u0425') && CHROMOSOMES.some((c) => c.id === 'Y'));
check('всички дължини са положителни', CHROMOSOMES.every((c) => c.mb > 20 && c.mb < 260));
check('центромерът е във вътрешността', CHROMOSOMES.every((c) => c.centromere > 0.05 && c.centromere < 0.95));
check('хромозома 1 е най-голямата', CHROMOSOMES.every((c) => c.mb <= CHROMOSOMES[0].mb));
check('хромозома 21 е най-малката автозома', CHROMOSOMES.filter((c) => /^\d+$/.test(c.id)).every((c) => c.mb >= CHROMOSOMES.find((x) => x.id === '21').mb));
check('Y е по-малка от Х', CHROMOSOMES.find((c) => c.id === 'Y').mb < CHROMOSOMES.find((c) => c.id === '\u0425').mb);
check('акроцентрични: 13, 14, 15, 21, 22 и Y', ['13', '14', '15', '21', '22', 'Y'].every((id) => CHROMOSOMES.find((c) => c.id === id).type === 'acrocentric') && CHROMOSOMES.filter((c) => c.type === 'acrocentric').length === 6);
check('всеки вид има текст', CHROMOSOMES.every((c) => KARYO_TEXT.types[c.type]));
check('бележките са за съществуващи хромозоми', Object.keys(CHROMOSOME_NOTES).every((id) => CHROMOSOMES.some((c) => c.id === id)));
// The numbers follow the size only roughly (for example chromosome 20 is a little larger than 19).
check('хромозомите са подредени приблизително по размер', CHROMOSOMES.slice(0, 20).every((c, i, a) => i === 0 || c.mb <= a[i - 1].mb + 7));

// Scenarios
const expected = { female: 46, male: 46, down: 47, klinefelter: 47, turner: 45 };
check('пет кариотипа', SCENARIOS.length === 5 && Object.keys(expected).every((id) => ky.scenarioById(id)));
for (const s of SCENARIOS) {
  check(`${s.id}: общият брой е ${expected[s.id]}`, ky.totalChromosomes(s) === expected[s.id]);
  check(`${s.id}: записът започва с общия брой`, ky.notationCount(s) === ky.totalChromosomes(s));
  check(`${s.id}: само известни хромозоми`, Object.keys(s.copies).every((id) => CHROMOSOMES.some((c) => c.id === id)));
  check(`${s.id}: всяка хромозома е описана`, CHROMOSOMES.every((c) => Number.isInteger(s.copies[c.id])));
  check(`${s.id}: промените са за известни хромозоми`, s.changes.every((c) => CHROMOSOMES.some((x) => x.id === c.id) && ['extra', 'missing'].includes(c.kind)));
  check(`${s.id}: има текст`, s.title && s.summary && s.facts.length >= 2);
}

const X = '\u0425';
const female = ky.scenarioById('female');
const male = ky.scenarioById('male');
const down = ky.scenarioById('down');
const klinefelter = ky.scenarioById('klinefelter');
const turner = ky.scenarioById('turner');
check('женски: две Х, без Y', ky.copiesOf(female, X) === 2 && ky.copiesOf(female, 'Y') === 0);
check('мъжки: една Х и една Y', ky.copiesOf(male, X) === 1 && ky.copiesOf(male, 'Y') === 1);
check('нормалните кариотипи нямат промени', female.changes.length === 0 && male.changes.length === 0);
check('Даун: три копия на 21', ky.copiesOf(down, '21') === 3 && down.changes.length === 1 && ky.slotOf(down, '21').extra === 1);
check('Даун: другите автозоми са по две', CHROMOSOMES.filter((c) => /^\d+$/.test(c.id) && c.id !== '21').every((c) => ky.copiesOf(down, c.id) === 2));
check('Клайнфелтер: ХХY', ky.copiesOf(klinefelter, X) === 2 && ky.copiesOf(klinefelter, 'Y') === 1 && ky.slotOf(klinefelter, X).extra === 1);
check('Търнър: само една Х и липсва втората', ky.copiesOf(turner, X) === 1 && ky.copiesOf(turner, 'Y') === 0 && ky.slotOf(turner, X).missing === 1);
check('слот без промяна', ky.slotOf(female, '1').extra === 0 && ky.slotOf(female, '1').missing === 0 && ky.slotOf(female, '1').copies === 2);
check('записите са с кирилско Х и латинско Y', female.notation === `46,${X}${X}` && male.notation === `46,${X}Y` && klinefelter.notation === `47,${X}${X}Y` && turner.notation === `45,${X}`);

// 3D parts
check('всички части имат текст', CHROMO_PART_ORDER.every((k) => CHROMO_PARTS[k] && CHROMO_PARTS[k].title && CHROMO_PARTS[k].summary && CHROMO_PARTS[k].facts.length >= 2 && CHROMO_PARTS[k].role));
check('седем части', CHROMO_PART_ORDER.length === 7 && Object.keys(CHROMO_PARTS).length === 7);

console.log(`Тест на хромозомите: ${passed} успешни проверки, ${failed} неуспешни.`);
if (failed) process.exit(1);
