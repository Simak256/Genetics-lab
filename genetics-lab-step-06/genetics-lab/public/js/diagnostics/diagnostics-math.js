// Pure maths for the diagnostics widgets (testable in Node, see tools/test-diagnostics.mjs).

/** Copies of the target after `cycles` cycles of PCR. efficiency 1 = perfect doubling. */
export function pcrCopies(cycles, efficiency = 1) {
  return Math.pow(1 + efficiency, cycles);
}

/**
 * How far a DNA fragment travels in the gel, from 0 (still in the well) to 1 (the end of the
 * usable gel). Shorter fragments move faster, and distance is roughly linear in log10(length).
 */
export function migration(sizeBp, minBp = 100, maxBp = 1000) {
  const f = (Math.log10(maxBp) - Math.log10(sizeBp)) / (Math.log10(maxBp) - Math.log10(minBp));
  return Math.min(1, Math.max(0, f));
}

/**
 * Smooth peak heights of a sequencing trace. For every base A, T, G, C it returns the height
 * (0..1) of the trace at x. `calls` is a list of { x, bases: [{base, height}] }.
 */
export function traceHeight(base, x, calls, sigma = 7) {
  let sum = 0;
  for (const call of calls) {
    for (const item of call.bases) {
      if (item.base === base) sum += item.height * Math.exp(-((x - call.x) ** 2) / (2 * sigma * sigma));
    }
  }
  return sum;
}
