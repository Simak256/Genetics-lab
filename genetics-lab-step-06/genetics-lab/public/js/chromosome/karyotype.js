// Pure logic of the karyotype explorer (testable in Node, see tools/test-chromosomes.mjs).

import { CHROMOSOMES, SCENARIOS } from '../data/chromosome-info.js';

export const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);

export const copiesOf = (scenario, chromosomeId) => scenario.copies[chromosomeId] ?? 0;

export function totalChromosomes(scenario) {
  return CHROMOSOMES.reduce((sum, c) => sum + copiesOf(scenario, c.id), 0);
}

/** Copies drawn for a chromosome and how many placeholders mark missing copies. */
export function slotOf(scenario, chromosomeId) {
  const copies = copiesOf(scenario, chromosomeId);
  const change = scenario.changes.find((c) => c.id === chromosomeId);
  return {
    copies,
    extra: change?.kind === 'extra' ? 1 : 0,
    missing: change?.kind === 'missing' ? 1 : 0,
  };
}

/** The number at the start of the notation ("47,ХХ,+21" → 47). */
export function notationCount(scenario) {
  return Number.parseInt(scenario.notation, 10);
}
