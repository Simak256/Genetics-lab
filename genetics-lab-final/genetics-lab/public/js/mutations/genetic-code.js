// Pure logic of the genetic code and of mutations. NO DOM and NO Three.js here,
// so everything can be tested in Node (tools/test-genetic-code.mjs).
//
// Sequences are written for the CODING strand, 5'→3', with the Latin keys A, T, G, C
// (the visitor always sees А, Т, Г, Ц). The mRNA has the same sequence with U instead of T.
// Translation always starts at the first base: the example genes begin with ATG.

const ORDER = 'TCAG';
// Standard genetic code, codons ordered by (first, second, third base) in the order T, C, A, G.
// '*' is a stop codon.
const AMINO_BY_INDEX = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';

export const CODON_TABLE = {};
for (let i = 0; i < 64; i += 1) {
  const codon = ORDER[Math.floor(i / 16)] + ORDER[Math.floor(i / 4) % 4] + ORDER[i % 4];
  CODON_TABLE[codon] = AMINO_BY_INDEX[i];
}

export const START_CODON = 'ATG';
export const STOP = '*';
export const BASES = ['A', 'T', 'G', 'C'];

export function isValidCoding(sequence) {
  return typeof sequence === 'string' && /^[ATGC]+$/.test(sequence);
}

/** Splits a sequence into codons. A last incomplete codon is returned as it is (length 1 or 2). */
export function splitCodons(sequence) {
  const codons = [];
  for (let i = 0; i < sequence.length; i += 3) codons.push(sequence.slice(i, i + 3));
  return codons;
}

/** Amino acid (one-letter key, '*' for stop) of every codon; an incomplete codon gives null. */
export function translateAll(sequence) {
  return splitCodons(sequence).map((codon) => (codon.length === 3 ? CODON_TABLE[codon] : null));
}

/** The protein: amino acids from the start up to (not including) the first stop codon. */
export function proteinOf(sequence) {
  const protein = [];
  for (const aa of translateAll(sequence)) {
    if (aa === null || aa === STOP) break;
    protein.push(aa);
  }
  return protein;
}

export function hasStop(sequence) {
  return translateAll(sequence).includes(STOP);
}

/**
 * One edit of the sequence.
 *   { type: 'sub', position, base }  replaces the base at `position`
 *   { type: 'ins', position, base }  inserts `base` BEFORE `position` (position may equal the length)
 *   { type: 'del', position }        removes the base at `position`
 * Positions are 0-based indices into the sequence the edit is applied to.
 */
export function applyOp(sequence, op) {
  const { type, position, base } = op;
  const n = sequence.length;
  if (!Number.isInteger(position)) throw new Error('Невалидна позиция');
  if (type === 'sub') {
    if (position < 0 || position >= n || !BASES.includes(base)) throw new Error('Невалидна замяна');
    return sequence.slice(0, position) + base + sequence.slice(position + 1);
  }
  if (type === 'ins') {
    if (position < 0 || position > n || !BASES.includes(base)) throw new Error('Невалидно вмъкване');
    return sequence.slice(0, position) + base + sequence.slice(position);
  }
  if (type === 'del') {
    if (position < 0 || position >= n || n < 2) throw new Error('Невалидно изтриване');
    return sequence.slice(0, position) + sequence.slice(position + 1);
  }
  throw new Error('Непознат вид промяна');
}

export function applyOps(sequence, ops) {
  return ops.reduce((seq, op) => applyOp(seq, op), sequence);
}

/**
 * Compares the current sequence with the original one and names the kind of mutation.
 *   none               nothing changed
 *   silent             same length, same protein (the amino acids did not change)
 *   missense           same length, one or more amino acids changed
 *   nonsense           same length, a stop codon appeared earlier (shorter protein)
 *   stop-loss          same length, the stop codon was lost (longer protein)
 *   start-loss         the start codon ATG was changed
 *   inframe-insertion  bases added, a multiple of 3
 *   inframe-deletion   bases removed, a multiple of 3
 *   frameshift         bases added or removed, NOT a multiple of 3: the reading frame moves
 */
export function classify(original, current) {
  const before = proteinOf(original);
  const after = proteinOf(current);
  const result = {
    kind: 'none',
    lengthChange: current.length - original.length,
    before,
    after,
    earlyStop: after.length < before.length && hasStop(current),
    firstDifference: -1,
  };
  if (current === original) return result;

  const delta = result.lengthChange;
  const a = translateAll(original);
  const b = translateAll(current);
  const longest = Math.max(a.length, b.length);
  for (let i = 0; i < longest; i += 1) {
    if (a[i] !== b[i]) {
      result.firstDifference = i;
      break;
    }
  }

  if (delta % 3 !== 0) result.kind = 'frameshift';
  else if (delta > 0) result.kind = 'inframe-insertion';
  else if (delta < 0) result.kind = 'inframe-deletion';
  else if (original.startsWith(START_CODON) && !current.startsWith(START_CODON)) result.kind = 'start-loss';
  else if (after.length === before.length && after.every((aa, i) => aa === before[i]) && hasStop(current) === hasStop(original)) {
    result.kind = 'silent';
  } else if (after.length < before.length) result.kind = 'nonsense';
  else if (after.length > before.length) result.kind = 'stop-loss';
  else result.kind = 'missense';
  return result;
}
