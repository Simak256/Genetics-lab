// Checks the genetic code and the mutation logic.
// Run with:  node tools/test-genetic-code.mjs

import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const gc = await import(pathToFileURL(join(root, 'js/mutations/genetic-code.js')).href);
const { CODON_TABLE, translateAll, proteinOf, applyOp, applyOps, classify, splitCodons } = gc;

let failed = 0;
let passed = 0;
function check(name, condition, details = '') {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error(`НЕУСПЕХ: ${name} ${details}`);
  }
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 1. The table: 64 codons, 3 stops, 20 amino acids, a few well-known codons
check('64 кодона', Object.keys(CODON_TABLE).length === 64);
check('3 стоп кодона', Object.entries(CODON_TABLE).filter(([, aa]) => aa === '*').map(([c]) => c).sort().join() === 'TAA,TAG,TGA');
check('20 аминокиселини', new Set(Object.values(CODON_TABLE).filter((aa) => aa !== '*')).size === 20);
const known = { ATG: 'M', TGG: 'W', GAG: 'E', GTG: 'V', GAA: 'E', TTT: 'F', TTC: 'F', AAA: 'K', GGA: 'G', GGG: 'G', TAT: 'Y', CGA: 'R', AGA: 'R', TCC: 'S', AGC: 'S', GCC: 'A', CAC: 'H', ATA: 'I', CTG: 'L', TTA: 'L' };
for (const [codon, aa] of Object.entries(known)) check(`кодон ${codon}`, CODON_TABLE[codon] === aa);
check('Met и Trp имат по един кодон', Object.values(CODON_TABLE).filter((aa) => aa === 'M').length === 1 && Object.values(CODON_TABLE).filter((aa) => aa === 'W').length === 1);
check('Leu, Ser, Arg имат по 6 кодона', ['L', 'S', 'R'].every((x) => Object.values(CODON_TABLE).filter((aa) => aa === x).length === 6));

// 2. The example gene of the simulator
const GENE = 'ATGGCCAAATTCGGATCCCGATATGAGCACAAGTGA';
check('дължина на гена', GENE.length === 36);
check('протеин на гена', proteinOf(GENE).join('') === 'MAKFGSRYEHK');
check('генът завършва със стоп', translateAll(GENE).at(-1) === '*');
check('разделяне на кодони', splitCodons('ATGGC').join('|') === 'ATG|GC');
check('непълен кодон', translateAll('ATGGC')[1] === null);

// 3. Edits
check('замяна', applyOp('ATG', { type: 'sub', position: 2, base: 'C' }) === 'ATC');
check('вмъкване', applyOp('ATG', { type: 'ins', position: 1, base: 'G' }) === 'AGTG');
check('вмъкване в края', applyOp('ATG', { type: 'ins', position: 3, base: 'G' }) === 'ATGG');
check('изтриване', applyOp('ATGC', { type: 'del', position: 1 }) === 'AGC');
let threw = false;
try { applyOp('ATG', { type: 'sub', position: 5, base: 'A' }); } catch { threw = true; }
check('невалидна позиция', threw);

// 4. Classification: the presets used by the simulator
const kind = (ops) => classify(GENE, applyOps(GENE, ops)).kind;
check('няма промяна', kind([]) === 'none');
check('замяна със същата база', kind([{ type: 'sub', position: 0, base: 'A' }]) === 'none');
check('мълчалива (ГГА→ГГГ)', kind([{ type: 'sub', position: 14, base: 'G' }]) === 'silent');
check('мисенс (ГАГ→ГТГ, глутаминова киселина → валин)', kind([{ type: 'sub', position: 25, base: 'T' }]) === 'missense');
check('нонсенс (ТАТ→ТАА)', kind([{ type: 'sub', position: 23, base: 'A' }]) === 'nonsense');
check('загуба на стартовия кодон', kind([{ type: 'sub', position: 1, base: 'C' }]) === 'start-loss');
check('загуба на стоп кодона (ТГА→ТГГ)', kind([{ type: 'sub', position: 35, base: 'G' }]) === 'stop-loss');
check('стоп→друг стоп е мълчалива (ТГА→ТАА)', kind([{ type: 'sub', position: 34, base: 'A' }]) === 'silent');
check('вмъкване на 1 база → отместване', kind([{ type: 'ins', position: 6, base: 'A' }]) === 'frameshift');
check('изтриване на 1 база → отместване', kind([{ type: 'del', position: 4 }]) === 'frameshift');
check('изтриване на 2 бази → отместване', kind([{ type: 'del', position: 4 }, { type: 'del', position: 4 }]) === 'frameshift');
check('изтриване на 3 бази → без отместване', kind([{ type: 'del', position: 6 }, { type: 'del', position: 6 }, { type: 'del', position: 6 }]) === 'inframe-deletion');
check('вмъкване на 3 бази → без отместване', kind([{ type: 'ins', position: 6, base: 'G' }, { type: 'ins', position: 6, base: 'G' }, { type: 'ins', position: 6, base: 'G' }]) === 'inframe-insertion');
check('вмъкване + изтриване на различни места → същата дължина', kind([{ type: 'ins', position: 3, base: 'C' }, { type: 'del', position: 20 }]) !== 'frameshift');

// 5. Details of the result
const nonsense = classify(GENE, applyOp(GENE, { type: 'sub', position: 23, base: 'A' }));
check('нонсенс: протеинът е по-къс', nonsense.after.length === 7 && nonsense.before.length === 11 && nonsense.earlyStop);
check('нонсенс: първа разлика в кодон 8', nonsense.firstDifference === 7);
const missense = classify(GENE, applyOp(GENE, { type: 'sub', position: 25, base: 'T' }));
check('мисенс: протеинът е със същата дължина', missense.after.length === missense.before.length && missense.after[8] === 'V' && missense.before[8] === 'E');
const deletion3 = classify(GENE, applyOps(GENE, [{ type: 'del', position: 6 }, { type: 'del', position: 6 }, { type: 'del', position: 6 }]));
check('липсва една аминокиселина (Лиз)', deletion3.after.length === deletion3.before.length - 1 && !same(deletion3.after, deletion3.before) && deletion3.after.join('') === 'MAFGSRYEHK');
const shift = classify(GENE, applyOp(GENE, { type: 'ins', position: 6, base: 'A' }));
// Inserting A before AAA gives AAAA: codon 3 (index 2) is still Lys, the first change is codon index 3.
check('отместване: протеинът се променя след мястото на промяната', shift.before.slice(0, 3).join('') === shift.after.slice(0, 3).join('') && shift.firstDifference === 3);

console.log(`Тест на генетичния код: ${passed} успешни проверки, ${failed} неуспешни.`);
if (failed) process.exit(1);
