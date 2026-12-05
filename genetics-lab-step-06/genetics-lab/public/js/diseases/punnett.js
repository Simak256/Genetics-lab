// Pure logic of the Punnett square. NO DOM here, so it can be tested in Node
// (tools/test-punnett.mjs).
//
// A parent is described by the two GAMETES (egg or sperm types) it can produce,
// for example ['А', 'а']. The square crosses every gamete of parent 1 with every
// gamete of parent 2; each of the four cells is equally likely (25 %).

/** @returns {string[][][]} cells[row][column] = [gameteOfParent1, gameteOfParent2] */
export function cross(gametes1, gametes2) {
  return gametes1.map((a) => gametes2.map((b) => [a, b]));
}

/**
 * Groups the cells by outcome label.
 * @param cells result of cross()
 * @param classify (a, b) => { outcome, label }
 * @returns {{label: string, outcome: string, count: number, percent: number}[]}
 */
export function summarize(cells, classify) {
  const flat = cells.flat();
  const groups = new Map();
  for (const [a, b] of flat) {
    const { outcome, label } = classify(a, b);
    const group = groups.get(label) || { label, outcome, count: 0 };
    group.count += 1;
    groups.set(label, group);
  }
  return [...groups.values()].map((g) => ({ ...g, percent: (g.count / flat.length) * 100 }));
}
