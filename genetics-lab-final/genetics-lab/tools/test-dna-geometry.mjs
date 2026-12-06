// Checks that the DNA model geometry is scientifically consistent.
// Run with:  node tools/test-dna-geometry.mjs

import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const geo = await import(pathToFileURL(join(root, 'js/dna/dna-geometry.js')).href);
const { computeHelix, COMPLEMENT, IS_PURINE, HYDROGEN_BONDS, B_DNA, complementOf } = geo;

let failed = 0;
let passed = 0;
function check(name, condition, details = '') {
  if (condition) {
    passed += 1;
  } else {
    failed += 1;
    console.error(`НЕУСПЕХ: ${name} ${details}`);
  }
}
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const TAU = 2 * Math.PI;

// A sequence that contains every base and every kind of neighbour
const sequence = 'ATGCGCTAAGCTTAGGCCATGCAT';
const helix = computeHelix(sequence);
const { pairs, phosphates, count } = helix;

check('брой двойки', count === sequence.length && pairs.length === sequence.length);
check('комплементарна последователност', complementOf('ATGC') === 'TACG');

// 1. Base pairing: A–T and G–C only, purine with pyrimidine
for (const pair of pairs) {
  const { strand1: s1, strand2: s2 } = pair;
  check(`двойка ${pair.index}: комплементарни бази`, s2.base === COMPLEMENT[s1.base]);
  check(`двойка ${pair.index}: пурин с пиримидин`, IS_PURINE[s1.base] !== IS_PURINE[s2.base]);
  check(`двойка ${pair.index}: брой водородни връзки`, pair.hbonds.length === HYDROGEN_BONDS[s1.base]);
  // Purine 0.56 + pyrimidine 0.37 + gap 0.12 = 1.05 nm. If someone changes a base size,
  // the gap changes and this check fails, so the pair width stays consistent.
  check(`двойка ${pair.index}: пролука за водородните връзки 0,12 нм`, near(pair.gap, 0.12, 1e-9), `gap=${pair.gap}`);
}
const pairKinds = new Set(pairs.map((p) => [p.strand1.base, p.strand2.base].sort().join('')));
check('всички видове двойки са покрити', ['AT', 'CG'].every((k) => pairKinds.has(k)));

// 2. Constant width of every base pair (purine + pyrimidine + gap = distance between attach points)
for (const pair of pairs) {
  const width = pair.strand1.length + pair.strand2.length + pair.gap;
  check(`двойка ${pair.index}: постоянна ширина`, near(width, 2 * B_DNA.anchorHalfSpan), `width=${width}`);
  check(`двойка ${pair.index}: точките на закрепване са на 1,05 нм`, near(dist(pair.strand1.attach, pair.strand2.attach), 1.05, 1e-9));
  check(`двойка ${pair.index}: водородните връзки са между вътрешните краища`,
    pair.hbonds.every((h) => near(dist(h.from, h.to), pair.gap, 1e-9)));
}

// 3. Rise 0.34 nm and the helix is centred on the origin
for (let i = 1; i < count; i += 1) {
  check(`стъпка ${i}: 0,34 нм`, near(pairs[i].y - pairs[i - 1].y, 0.34, 1e-9));
}
check('спиралата е центрирана', near(pairs[0].y, -pairs[count - 1].y, 1e-9));

// 4. Twist: 10.5 base pairs per turn
const twistPerPair = pairs[1].phi - pairs[0].phi;
check('10,5 двойки на оборот', near(twistPerPair * 10.5, TAU, 1e-9));
check('оборот на 10,5 двойки = 3,57 нм', near(10.5 * 0.34, 3.57, 1e-9));

// 5. Right-handed: moving up, the radial vector turns counter-clockwise seen from above.
//    (r_i × r_{i+1}).y = z_i·x_{i+1} − x_i·z_{i+1} must be > 0 while y grows.
function turnsRightHanded(a, b) {
  return a[2] * b[0] - a[0] * b[2] > 0 && b[1] > a[1];
}
for (let i = 0; i < count - 1; i += 1) {
  check(`дясно завита, верига 1, ${i}`, turnsRightHanded(pairs[i].strand1.sugar, pairs[i + 1].strand1.sugar));
  check(`дясно завита, верига 2, ${i}`, turnsRightHanded(pairs[i].strand2.sugar, pairs[i + 1].strand2.sugar));
}

// 6. Radii: outer diameter ≈ 2 nm
const outerRadius = Math.max(...phosphates.map((p) => Math.hypot(p.position[0], p.position[2]))) + 0.12;
check('външен диаметър ≈ 2 нм', near(outerRadius * 2, 2.0, 0.05), `diameter=${outerRadius * 2}`);

// 7. Grooves: the two sugars of a pair are 120° apart on the minor-groove side
function angleOf(p) { return Math.atan2(p[0], p[2]); }
function wrap(a) { return ((a % TAU) + TAU) % TAU; }
for (const pair of pairs) {
  const a1 = angleOf(pair.strand1.sugar);
  const a2 = angleOf(pair.strand2.sugar);
  const arc = wrap(a2 - a1);
  check(`двойка ${pair.index}: малък улей е 120°`, near(arc, TAU / 3, 1e-9), `arc=${(arc * 180) / Math.PI}`);
  const mid = wrap(a1 + arc / 2);
  check(`двойка ${pair.index}: центърът на малкия улей`, near(mid, wrap(pair.minorGrooveAngle), 1e-9));
  check(`двойка ${pair.index}: големият улей е отсрещната страна`,
    near(wrap(pair.majorGrooveAngle - pair.minorGrooveAngle), Math.PI, 1e-9));
}

// 8. Antiparallel strands, using the 5' phosphate that belongs to each nucleotide.
//    The 5' phosphate lies on the 5' side of its nucleotide's sugar.
//    Strand 1 reads 5'→3' going UP  -> phosphate is BELOW its sugar.
//    Strand 2 reads 5'→3' going DOWN -> phosphate is ABOVE its sugar.
const strand1Ph = phosphates.filter((p) => p.strand === 1);
const strand2Ph = phosphates.filter((p) => p.strand === 2);
check('по един фосфат за всеки нуклеотид (верига 1)', strand1Ph.length === count);
check('по един фосфат за всеки нуклеотид (верига 2)', strand2Ph.length === count);
check('един 5′ краен фосфат на верига', strand1Ph.filter((p) => p.terminal).length === 1 && strand2Ph.filter((p) => p.terminal).length === 1);
for (const ph of strand1Ph) check(`верига 1: фосфат ${ph.owner} е под захарта`, ph.position[1] < ph.sugarOwn[1]);
for (const ph of strand2Ph) check(`верига 2: фосфат ${ph.owner} е над захарта`, ph.position[1] > ph.sugarOwn[1]);
check('5′ край на верига 1 е долу', strand1Ph.find((p) => p.terminal).owner === 0);
check('5′ край на верига 2 е горе', strand2Ph.find((p) => p.terminal).owner === count - 1);

// Phosphodiester bond: the "previous" sugar is on the 5' side (below for strand 1, above for strand 2)
for (const ph of phosphates.filter((p) => !p.terminal)) {
  const below = ph.sugarPrev[1] < ph.sugarOwn[1];
  check(`фосфодиестерна връзка, верига ${ph.strand}, ${ph.owner}`, ph.strand === 1 ? below : !below);
}

// 9. Phosphate geometry: each internal phosphate lies between its two sugars (height)
for (const ph of phosphates.filter((p) => !p.terminal)) {
  const lo = Math.min(ph.sugarOwn[1], ph.sugarPrev[1]);
  const hi = Math.max(ph.sugarOwn[1], ph.sugarPrev[1]);
  check(`фосфатът е между захарите, верига ${ph.strand}, ${ph.owner}`, ph.position[1] > lo && ph.position[1] < hi);
}

// 10. Invalid input is rejected
let threw = false;
try { computeHelix('ATGX'); } catch { threw = true; }
check('невалидна последователност се отхвърля', threw);
threw = false;
try { computeHelix(''); } catch { threw = true; }
check('празна последователност се отхвърля', threw);

console.log(`Тест на геометрията: ${passed} успешни проверки, ${failed} неуспешни.`);
process.exit(failed ? 1 : 0);
