// Pure geometry of the DNA double helix. NO Three.js here: only numbers,
// so the maths can be tested in Node (tools/test-dna-geometry.mjs).
//
// Units are NANOMETRES and follow the B-form of DNA (the usual form in cells):
//   - diameter of the helix            ≈ 2 nm
//   - rise between two base pairs      = 0.34 nm
//   - base pairs per full turn         ≈ 10.5
//   - right-handed spiral
//   - two ANTIPARALLEL strands (one runs 5'→3' upwards, the other downwards)
//   - purine (two rings) always pairs with pyrimidine (one ring), so the width
//     of every base pair is the same
//
// Coordinate system = Three.js: Y is the helix axis (up), X to the right, Z towards the viewer.
// A point at angle t is (r·sin t, y, r·cos t). With t growing as y grows this is a
// RIGHT-handed helix (proved numerically in the test).
//
// Model simplification: atoms are not drawn one by one. Each nucleotide is
// reduced to sugar + phosphate + base, placed where they sit in B-DNA.

export const COMPLEMENT = { A: 'T', T: 'A', G: 'C', C: 'G' };
export const IS_PURINE = { A: true, G: true, T: false, C: false };
export const HYDROGEN_BONDS = { A: 2, T: 2, G: 3, C: 3 };

export const B_DNA = {
  rise: 0.34, // nm between two neighbouring base pairs
  basePairsPerTurn: 10.5,
  backboneRadius: 1.0, // OUTER edge of the backbone (phosphate centre + its radius) -> diameter ≈ 2 nm
  phosphateRadius: 0.88, // distance of the phosphate centres from the axis (drawn with radius 0.12)
  sugarRadius: 0.72,
  anchorHalfSpan: 0.525, // each base is attached 0.525 nm from the axis (C1' atoms ≈ 1.05 nm apart)
  sugarAngle: Math.PI / 6, // 30°: gives a 120° minor-groove side and a 240° major-groove side
  purineLength: 0.56,
  pyrimidineLength: 0.37,
};

const vec = (x, y, z) => [x, y, z];
const polar = (radius, angle, y) => vec(radius * Math.sin(angle), y, radius * Math.cos(angle));

export function isValidSequence(sequence) {
  return typeof sequence === 'string' && /^[ATGC]+$/.test(sequence);
}

export function complementOf(sequence) {
  return [...sequence].map((b) => COMPLEMENT[b]).join('');
}

/**
 * Builds the full description of a double helix.
 * @param {string} sequence  strand 1 written 5'→3' using A, T, G, C
 * @returns {{params, count, height, twist, pairs: object[], phosphates: object[]}}
 */
export function computeHelix(sequence, params = B_DNA) {
  if (!isValidSequence(sequence)) throw new Error('Невалидна ДНК последователност');

  const p = params;
  const count = sequence.length;
  const twist = (2 * Math.PI) / p.basePairsPerTurn;
  const beta = p.sugarAngle;
  const gap = 2 * p.anchorHalfSpan - p.purineLength - p.pyrimidineLength; // space for hydrogen bonds

  const pairs = [];

  for (let i = 0; i < count; i += 1) {
    const y = (i - (count - 1) / 2) * p.rise; // helix is centred on the origin
    const phi = i * twist; // direction of the base-pair line
    const u = vec(Math.sin(phi), 0, Math.cos(phi)); // unit vector along the base pair

    const base1 = sequence[i];
    const base2 = COMPLEMENT[base1];
    const len1 = IS_PURINE[base1] ? p.purineLength : p.pyrimidineLength;
    const len2 = IS_PURINE[base2] ? p.purineLength : p.pyrimidineLength;

    // s = coordinate along the base-pair line, 0 = on the axis
    const at = (s) => vec(u[0] * s, y, u[2] * s);
    const half = p.anchorHalfSpan;

    const strand1 = {
      base: base1,
      length: len1,
      sugar: polar(p.sugarRadius, phi + beta, y),
      attach: at(+half), // where the base joins the sugar
      inner: at(+half - len1), // end of the base that faces the partner
    };
    const strand2 = {
      base: base2,
      length: len2,
      sugar: polar(p.sugarRadius, phi + Math.PI - beta, y),
      attach: at(-half),
      inner: at(-half + len2),
    };

    // Hydrogen bonds cross the gap between the two inner ends,
    // spread sideways (perpendicular to the base-pair line).
    const side = vec(Math.cos(phi), 0, -Math.sin(phi));
    const bondCount = HYDROGEN_BONDS[base1];
    const offsets = bondCount === 2 ? [-0.07, 0.07] : [-0.1, 0, 0.1];
    const sInner1 = half - len1;
    const sInner2 = -half + len2;
    const hbonds = offsets.map((o) => ({
      from: vec(u[0] * sInner1 + side[0] * o, y, u[2] * sInner1 + side[2] * o),
      to: vec(u[0] * sInner2 + side[0] * o, y, u[2] * sInner2 + side[2] * o),
    }));

    pairs.push({
      index: i,
      y,
      phi,
      u,
      side,
      center: vec(0, y, 0),
      gap,
      strand1,
      strand2,
      hbonds,
      hbondCenter: at((sInner1 + sInner2) / 2),
      // centres of the two grooves (angle measured like the strands)
      minorGrooveAngle: phi + Math.PI / 2,
      majorGrooveAngle: phi + (3 * Math.PI) / 2,
    });
  }

  // Phosphate groups. One phosphate sits between the sugars of two neighbouring
  // nucleotides of the same strand (a phosphodiester bond), plus one free
  // 5' phosphate at each strand's 5' end.
  //   strand 1 runs 5'→3' upwards   -> phosphate k belongs to nucleotide k
  //   strand 2 runs 5'→3' downwards -> phosphate k belongs to nucleotide k, too,
  //   but sits ABOVE its sugar.
  const phosphates = [];
  const R = p.phosphateRadius;

  // Strand 1
  phosphates.push({
    strand: 1,
    owner: 0,
    terminal: true,
    position: polar(R, 0 + beta - twist / 2, pairs[0].y - p.rise / 2),
    sugarOwn: pairs[0].strand1.sugar,
    sugarPrev: null,
  });
  for (let k = 1; k < count; k += 1) {
    phosphates.push({
      strand: 1,
      owner: k,
      terminal: false,
      position: polar(R, (k - 0.5) * twist + beta, (pairs[k - 1].y + pairs[k].y) / 2),
      sugarOwn: pairs[k].strand1.sugar,
      sugarPrev: pairs[k - 1].strand1.sugar,
    });
  }

  // Strand 2
  for (let k = 0; k < count - 1; k += 1) {
    phosphates.push({
      strand: 2,
      owner: k,
      terminal: false,
      position: polar(R, (k + 0.5) * twist + Math.PI - beta, (pairs[k].y + pairs[k + 1].y) / 2),
      sugarOwn: pairs[k].strand2.sugar,
      sugarPrev: pairs[k + 1].strand2.sugar, // previous nucleotide in 5'→3' order is ABOVE
    });
  }
  phosphates.push({
    strand: 2,
    owner: count - 1,
    terminal: true,
    position: polar(R, (count - 1) * twist + Math.PI - beta + twist / 2, pairs[count - 1].y + p.rise / 2),
    sugarOwn: pairs[count - 1].strand2.sugar,
    sugarPrev: null,
  });

  return {
    params: p,
    count,
    twist,
    height: (count - 1) * p.rise + p.rise,
    pairs,
    phosphates,
  };
}

/** Point just outside the backbone, in the same direction as `point` (for text labels). */
export function pushOutward(point, distance) {
  const [x, y, z] = point;
  const r = Math.hypot(x, z) || 1;
  const k = (r + distance) / r;
  return vec(x * k, y, z * k);
}

/** Position of a groove centre at a given pair, slightly outside the backbone. */
export function groovePoint(pair, kind, radius) {
  const angle = kind === 'minor' ? pair.minorGrooveAngle : pair.majorGrooveAngle;
  return polar(radius, angle, pair.y);
}
