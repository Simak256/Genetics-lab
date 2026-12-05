// Checks the nozzle paths of the bioprinter simulator.
// Run with:  node tools/test-bioprinting.mjs

import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const pp = await import(pathToFileURL(join(root, 'js/bioprinting/print-paths.js')).href);
const { buildPath, positionAt, layerAt, estimateSeconds, SHAPE_IDS, BED_SIZE, layerHeightFor } = pp;

let failed = 0;
let passed = 0;
function check(name, condition, details = '') {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error(`НЕУСПЕХ: ${name} ${details}`);
  }
}
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

for (const shape of SHAPE_IDS) {
  for (const nozzle of [0.2, 0.4, 0.6]) {
    for (const layers of [1, 7, 30]) {
      const p = buildPath(shape, { layers, nozzle });
      const tag = `${shape} d=${nozzle} слоеве=${layers}`;
      const h = layerHeightFor(nozzle);

      check(`${tag}: височина`, near(p.height, layers * h));
      check(`${tag}: радиус на нишката`, near(p.strandRadius, nozzle / 2));
      check(`${tag}: има екструдиране`, p.extrudeCount > 0 && p.extrudedLength > 0);
      check(`${tag}: общата дължина е сбор от сегментите`, near(p.totalLength, p.segments.reduce((s, x) => s + x.len, 0), 1e-6));

      // every point lies on the build plate and inside the height of the object
      const inside = p.points.every(
        (q) => Math.abs(q.x) <= BED_SIZE / 2 && Math.abs(q.z) <= BED_SIZE / 2 && q.y > 0 && q.y < p.height,
      );
      check(`${tag}: точките са върху платформата`, inside);

      // layers are printed from the bottom to the top, none is skipped
      const order = p.points.map((q) => q.layer);
      check(`${tag}: слоевете са по ред`, order.every((l, i) => i === 0 || l >= order[i - 1]));
      check(`${tag}: всички слоеве са отпечатани`, new Set(order).size === layers && order[0] === 0 && order.at(-1) === layers - 1);

      // the nozzle height of a point matches its layer
      check(`${tag}: височината съвпада със слоя`, p.points.every((q) => near(q.y, (q.layer + 0.5) * h)));

      // segments are connected and start where the previous one ended
      let connected = true;
      for (let i = 1; i < p.segments.length; i += 1) {
        if (p.segments[i].a !== p.segments[i - 1].b) connected = false;
        if (!near(p.segments[i].start, p.segments[i - 1].start + p.segments[i - 1].len)) connected = false;
      }
      check(`${tag}: пътят е непрекъснат`, connected);

      // the indices of extruded segments are 0, 1, 2 ... without gaps
      const idx = p.segments.filter((s) => s.extrude).map((s) => s.index);
      check(`${tag}: номерата на сегментите`, idx.every((v, i) => v === i) && idx.length === p.extrudeCount);
    }
  }
}

// Exact values of the grid: 7 lines of 10 mm in every layer
const grid = buildPath('grid', { layers: 4, nozzle: 0.4 });
check('решетка: 7 линии × 10 мм × 4 слоя', near(grid.extrudedLength, 7 * 10 * 4));
check('решетка: 28 екструдирани сегмента', grid.extrudeCount === 28);
const pairs = (layer) => {
  const pts = grid.points.filter((q) => q.layer === layer);
  return Array.from({ length: pts.length / 2 }, (_, i) => [pts[2 * i], pts[2 * i + 1]]);
};
check('решетка: четните слоеве са по X (еднакво z във всяка линия)', pairs(0).every(([s0, e0]) => near(s0.z, e0.z) && !near(s0.x, e0.x)));
check('решетка: нечетните слоеве са по Z (еднакво x във всяка линия)', pairs(1).every(([s0, e0]) => near(s0.x, e0.x) && !near(s0.z, e0.z)));
check('решетка: линиите са през 1,5 мм', near(pairs(0)[1][0].z - pairs(0)[0][0].z, 1.5));

// Tube: both rings stay at their radius
const tube = buildPath('tube', { layers: 3, nozzle: 0.4 });
const radii = new Set(tube.points.map((q) => Math.hypot(q.x, q.z).toFixed(3)));
check('тръба: две концентрични обиколки', radii.size === 2 && radii.has('4.000') && radii.has((4 - 1.1 * 0.4).toFixed(3)));
check('тръба: обиколките са затворени', tube.points.slice(0, 49).every((q, i) => i === 0 || q.extrude) && near(tube.points[0].x, tube.points[48].x, 1e-9));

// Disk: even layers are rings, odd layers are spokes
const disk = buildPath('disk', { layers: 2, nozzle: 0.4 });
const l0 = disk.points.filter((q) => q.layer === 0);
const l1 = disk.points.filter((q) => q.layer === 1);
check('диск: четният слой е от концентрични кръгове', [...new Set(l0.map((q) => Math.round(Math.hypot(q.x, q.z))))].sort().join() === '1,2,3,4,5');
check('диск: нечетният слой е от лъчи', l1.length === 16 && l1.filter((q) => q.extrude).length === 8);

// Position along the path
const p = buildPath('grid', { layers: 2, nozzle: 0.4 });
const start = positionAt(p, 0);
const end = positionAt(p, p.totalLength);
check('началото е в първата точка', near(start.x, p.points[0].x) && near(start.z, p.points[0].z));
check('краят е в последната точка', near(end.x, p.points.at(-1).x) && near(end.z, p.points.at(-1).z) && near(end.t, 1));
check('позицията извън пътя се ограничава', near(positionAt(p, -5).x, start.x) && near(positionAt(p, 1e9).x, end.x));
check('слой 1 в началото', layerAt(p, 0) === 1);
check('слой 2 в края', layerAt(p, p.totalLength) === 2);
let monotonic = true;
let prev = 0;
for (let d = 0; d <= p.totalLength; d += p.totalLength / 200) {
  const layer = layerAt(p, d);
  if (layer < prev) monotonic = false;
  prev = layer;
}
check('слоят само нараства', monotonic);
const mid = positionAt(p, p.segments[1].start + p.segments[1].len / 2);
check('междинна точка на сегмент', mid.segment === 1 && near(mid.t, 0.5));

// Time estimate and invalid input
check('оценка на времето', near(estimateSeconds(p), p.totalLength / 10));
let threw = 0;
for (const bad of [() => buildPath('cube', { layers: 3, nozzle: 0.4 }), () => buildPath('grid', { layers: 0, nozzle: 0.4 }), () => buildPath('grid', { layers: 3, nozzle: 0 })]) {
  try { bad(); } catch { threw += 1; }
}
check('невалидни данни се отхвърлят', threw === 3);

console.log(`Тест на биопринтера: ${passed} успешни проверки, ${failed} неуспешни.`);
if (failed) process.exit(1);
