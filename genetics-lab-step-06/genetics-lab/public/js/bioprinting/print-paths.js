// Pure geometry of the bioprinter simulator: the path the nozzle follows for every shape.
// NO Three.js and NO DOM here, so it can be tested in Node (tools/test-bioprinting.mjs).
//
// Units are millimetres, Y is up, the build plate is centred at x = z = 0.
// A path is a list of points. Moving TO a point either extrudes bioink (extrude: true)
// or is only a travel move of the nozzle (extrude: false).

export const SHAPE_IDS = ['grid', 'tube', 'disk'];
export const BED_SIZE = 22; // mm, the side of the square build plate
export const MIN_LAYERS = 4;
export const MAX_LAYERS = 30;
export const LAYER_FACTOR = 0.8; // layer height = 0.8 × nozzle diameter (a squashed strand)
export const REAL_SPEED = 10; // mm/s, a typical printing speed, used for the time estimate

const GRID_SIZE = 10;
const GRID_PITCH = 1.5;
const TUBE_RADIUS = 4;
const TUBE_SIDES = 48;
const DISK_RADIUS = 5;
const DISK_SPOKES = 8;

export const layerHeightFor = (nozzle) => LAYER_FACTOR * nozzle;

function ringSides(radius) {
  return Math.max(16, Math.round(radius * 9));
}

export function buildPath(shape, { layers, nozzle }) {
  if (!SHAPE_IDS.includes(shape)) throw new Error('Непозната форма');
  if (!Number.isInteger(layers) || layers < 1) throw new Error('Невалиден брой слоеве');
  if (!(nozzle > 0)) throw new Error('Невалидна дюза');

  const height = layerHeightFor(nozzle);
  const points = [];
  const go = (x, y, z, extrude, layer) => points.push({ x, y, z, extrude, layer });

  for (let k = 0; k < layers; k += 1) {
    const y = (k + 0.5) * height;

    if (shape === 'grid') {
      // Lines along X on even layers and along Z on odd layers, in a back-and-forth order.
      const lines = Math.floor(GRID_SIZE / GRID_PITCH) + 1;
      const first = -((lines - 1) * GRID_PITCH) / 2;
      const half = GRID_SIZE / 2;
      for (let i = 0; i < lines; i += 1) {
        const across = first + i * GRID_PITCH;
        const from = i % 2 === 0 ? -half : half;
        const to = -from;
        if (k % 2 === 0) {
          go(from, y, across, false, k);
          go(to, y, across, true, k);
        } else {
          go(across, y, from, false, k);
          go(across, y, to, true, k);
        }
      }
    } else if (shape === 'tube') {
      // Two concentric rings make the wall; the start of the seam turns a little every layer.
      const wall = [TUBE_RADIUS, TUBE_RADIUS - 1.1 * nozzle];
      const seam = k * 0.9;
      for (const radius of wall) {
        for (let j = 0; j <= TUBE_SIDES; j += 1) {
          const angle = seam + (j * 2 * Math.PI) / TUBE_SIDES;
          go(radius * Math.cos(angle), y, radius * Math.sin(angle), j > 0, k);
        }
      }
    } else if (k % 2 === 0) {
      // disk, even layers: concentric rings
      for (let radius = 1; radius <= DISK_RADIUS; radius += 1) {
        const sides = ringSides(radius);
        for (let j = 0; j <= sides; j += 1) {
          const angle = (j * 2 * Math.PI) / sides;
          go(radius * Math.cos(angle), y, radius * Math.sin(angle), j > 0, k);
        }
      }
    } else {
      // disk, odd layers: spokes from the centre to the edge
      for (let s = 0; s < DISK_SPOKES; s += 1) {
        const angle = (s * 2 * Math.PI) / DISK_SPOKES + 0.2;
        go(0.5 * Math.cos(angle), y, 0.5 * Math.sin(angle), false, k);
        go(DISK_RADIUS * Math.cos(angle), y, DISK_RADIUS * Math.sin(angle), true, k);
      }
    }
  }

  // Segments between consecutive points, with the distance travelled before each of them.
  const segments = [];
  let total = 0;
  let extruded = 0;
  let extrudeIndex = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const segment = {
      a,
      b,
      len,
      start: total,
      extrude: b.extrude,
      layer: b.layer,
      index: b.extrude ? extrudeIndex : -1, // number of this strand among all strands
      before: extrudeIndex, // how many strands are complete before this segment
    };
    if (b.extrude) {
      extrudeIndex += 1;
      extruded += len;
    }
    total += len;
    segments.push(segment);
  }

  return {
    shape,
    layers,
    points,
    segments,
    extrudeCount: extrudeIndex,
    totalLength: total,
    extrudedLength: extruded,
    height: layers * height,
    layerHeight: height,
    strandRadius: nozzle / 2,
  };
}

/** Where the nozzle is after it has travelled `distance` mm: { x, y, z, segment, t }. */
export function positionAt(path, distance) {
  const { segments, totalLength } = path;
  const d = Math.min(Math.max(distance, 0), totalLength);
  // binary search for the segment that contains d
  let lo = 0;
  let hi = segments.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (segments[mid].start + segments[mid].len < d) lo = mid + 1;
    else hi = mid;
  }
  const segment = segments[lo];
  const t = segment.len === 0 ? 1 : Math.min(1, (d - segment.start) / segment.len);
  return {
    x: segment.a.x + (segment.b.x - segment.a.x) * t,
    y: segment.a.y + (segment.b.y - segment.a.y) * t,
    z: segment.a.z + (segment.b.z - segment.a.z) * t,
    segment: lo,
    t,
  };
}

/** Number of the layer (1-based) being printed at this distance. */
export function layerAt(path, distance) {
  return path.segments[positionAt(path, distance).segment].layer + 1;
}

/** Rough real printing time in seconds at a typical speed. */
export function estimateSeconds(path) {
  return path.totalLength / REAL_SPEED;
}
