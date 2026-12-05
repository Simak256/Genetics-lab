// Checks the Punnett square logic and the data of the "Наследствени заболявания" page.
// Run with:  node tools/test-punnett.mjs

import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const { cross, summarize } = await import(pathToFileURL(join(root, 'js/diseases/punnett.js')).href);
const { PUNNETT_MODES, DISEASES, GROUPS, GROUP_LABEL } = await import(pathToFileURL(join(root, 'js/data/diseases-page.js')).href);

let failed = 0;
let passed = 0;
function check(name, condition, details = '') {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error(`НЕУСПЕХ: ${name} ${details}`);
  }
}

const mode = (id) => PUNNETT_MODES.find((m) => m.id === id);
const run = (id) => {
  const m = mode(id);
  const cells = cross(m.mother.gametes, m.father.gametes);
  return { cells, summary: summarize(cells, m.classify) };
};
const percentOf = (summary, outcome) => summary.filter((g) => g.outcome === outcome).reduce((s, g) => s + g.percent, 0);

check('решетката е 2×2', run('ar').cells.length === 2 && run('ar').cells.every((row) => row.length === 2));

// Autosomal recessive: carrier × carrier = 25 % affected, 50 % carriers, 25 % unaffected non-carriers
const ar = run('ar').summary;
check('AR: 25 % болни', percentOf(ar, 'affected') === 25);
check('AR: 50 % носители', percentOf(ar, 'carrier') === 50);
check('AR: 25 % без болестен алел', percentOf(ar, 'healthy') === 25);

// Autosomal dominant: affected heterozygote × healthy = 50 % affected
const ad = run('ad').summary;
check('AD: 50 % болни', percentOf(ad, 'affected') === 50);
check('AD: 50 % здрави', percentOf(ad, 'healthy') === 50);

// X-linked recessive, carrier mother × healthy father: 1/2 of sons affected, 1/2 of daughters carriers
const xm = run('xr-mother').summary;
const label = (s, text) => s.find((g) => g.label === text)?.percent ?? 0;
check('XR (майка): 25 % болни синове', label(xm, 'болен син') === 25);
check('XR (майка): 25 % здрави синове', label(xm, 'здрав син') === 25);
check('XR (майка): 25 % дъщери носителки', label(xm, 'дъщеря носителка') === 25);
check('XR (майка): 25 % здрави дъщери', label(xm, 'здрава дъщеря') === 25);
check('XR (майка): няма болни дъщери', label(xm, 'болна дъщеря') === 0);

// X-linked recessive, affected father × healthy mother: all daughters carriers, no affected sons
const xf = run('xr-father').summary;
check('XR (баща): 50 % дъщери носителки', label(xf, 'дъщеря носителка') === 50);
check('XR (баща): 50 % здрави синове', label(xf, 'здрав син') === 50);
check('XR (баща): няма болни синове', label(xf, 'болен син') === 0);

// Every summary adds up to 100 %
for (const m of PUNNETT_MODES) {
  const total = run(m.id).summary.reduce((s, g) => s + g.percent, 0);
  check(`${m.id}: сборът е 100 %`, total === 100);
}

// Data of the disease cards
const groupIds = new Set(GROUPS.map((g) => g.id));
check('всяко заболяване е в известна група', DISEASES.every((d) => groupIds.has(d.group) && GROUP_LABEL[d.group]));
check('уникални идентификатори', new Set(DISEASES.map((d) => d.id)).size === DISEASES.length);
check('всяка група има примери', GROUPS.filter((g) => g.id !== 'all').every((g) => DISEASES.some((d) => d.group === g.id)));
check('всяка карта има 3 факта', DISEASES.every((d) => d.facts.length === 3));

console.log(`Тест на унаследяването: ${passed} успешни проверки, ${failed} неуспешни.`);
if (failed) process.exit(1);
