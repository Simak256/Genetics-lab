// Builds the interactive 3D DNA model (Three.js objects) from the pure
// geometry in dna-geometry.js. This file only creates and styles meshes;
// the user interface (clicks, panels, labels) lives in dna-explorer.js.
//
// Every visible mesh has a "part" description in mesh.userData.part:
//   { kind, layer, strand, pair, base, nucleotide, role, mesh }
//   kind:  'base' | 'sugar' | 'phosphate' | 'link' | 'hbond'
//   layer: 'backbone' | 'bases' | 'hbonds'   (what the visibility toggles control)
//
// Shapes (schematic, see the note shown under the model):
//   deoxyribose  = pentagonal prism (the 5-atom ring)
//   phosphate    = sphere
//   pyrimidine   = one hexagon    (T, C)
//   purine       = hexagon + pentagon fused together (A, G)
//   hydrogen bond = thin white rod (2 for A–T, 3 for G–C)

import { computeHelix, pushOutward, groovePoint } from './dna-geometry.js';

export const BASE_COLORS = { A: 0x4ade80, T: 0xff5d5d, G: 0xffd23f, C: 0x4d9fff };

const COLORS = {
  sugar1: 0x6f86b3,
  sugar2: 0xaab9d9,
  phosphate: 0xe9eef9,
  link1: 0x52688f,
  link2: 0x8393b3,
  glycosidic: 0x9fb0cf,
  hbond: 0xf4f7ff,
};

const SIZES = {
  baseThickness: 0.15,
  hexRadius: 0.185, // 2 × 0.185 = 0.37 nm = length of a pyrimidine
  pentRadius: 0.15,
  sugarRadius: 0.17,
  sugarThickness: 0.13,
  phosphateRadius: 0.12,
  backboneLink: 0.04,
  glycosidicLink: 0.035,
  hbond: 0.022,
  hbondHit: 0.1, // invisible, fatter rod so thin bonds are easy to click
};

export function buildDnaModel(THREE, sequence) {
  const helix = computeHelix(sequence);
  const { pairs, phosphates, params } = helix;

  const root = new THREE.Group();
  const layers = {
    backbone: new THREE.Group(),
    bases: new THREE.Group(),
    hbonds: new THREE.Group(),
  };
  root.add(layers.backbone, layers.bases, layers.hbonds);

  const parts = [];
  const pickMeshes = [];
  const disposables = [];

  // ---- Shared geometries (unit size, scaled per mesh) ---------------------
  const unitSphere = new THREE.SphereGeometry(1, 14, 10);
  const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 8, 1); // radius 1, height 1
  const unitHexagon = new THREE.CylinderGeometry(1, 1, 1, 6, 1);
  const unitPentagon = new THREE.CylinderGeometry(1, 1, 1, 5, 1);
  disposables.push(unitSphere, unitCylinder, unitHexagon, unitPentagon);

  // ---- Materials: normal / hover / highlight / dim, cached per colour -------
  const materialCache = new Map();
  function materialsFor(color) {
    if (materialCache.has(color)) return materialCache.get(color);
    const common = { color, roughness: 0.45, metalness: 0.05 };
    const set = {
      normal: new THREE.MeshStandardMaterial(common),
      hover: new THREE.MeshStandardMaterial({ ...common, emissive: color, emissiveIntensity: 0.3 }),
      highlight: new THREE.MeshStandardMaterial({ ...common, emissive: color, emissiveIntensity: 0.6 }),
      dim: new THREE.MeshStandardMaterial({ ...common, transparent: true, opacity: 0.13, depthWrite: false }),
    };
    materialCache.set(color, set);
    disposables.push(...Object.values(set));
    return set;
  }
  const hitMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  disposables.push(hitMaterial);

  // ---- Helpers --------------------------------------------------------------
  const toVector = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const UP = new THREE.Vector3(0, 1, 0);

  function register(mesh, meta, layer, materials) {
    const part = { layer, strand: null, pair: null, base: null, nucleotide: null, role: null, ...meta, mesh };
    mesh.userData.part = part;
    mesh.userData.materials = materials; // null for invisible click helpers
    layers[layer].add(mesh);
    parts.push(part);
    pickMeshes.push(mesh);
    return mesh;
  }

  function addSphere(position, radius, color, meta, layer) {
    const materials = materialsFor(color);
    const mesh = new THREE.Mesh(unitSphere, materials.normal);
    mesh.position.copy(toVector(position));
    mesh.scale.setScalar(radius);
    return register(mesh, meta, layer, materials);
  }

  function addCylinder(from, to, radius, color, meta, layer) {
    const materials = color === null ? null : materialsFor(color);
    const a = toVector(from);
    const direction = toVector(to).sub(a);
    const length = direction.length();
    const mesh = new THREE.Mesh(unitCylinder, materials ? materials.normal : hitMaterial);
    mesh.position.copy(a).addScaledVector(direction, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, direction.normalize());
    mesh.scale.set(radius, length, radius);
    return register(mesh, meta, layer, materials);
  }

  // Flat prism lying perpendicular to the helix axis (bases are stacked flat, like plates).
  function addPrism(geometry, centre, radius, thickness, rotationY, color, meta, layer) {
    const materials = materialsFor(color);
    const mesh = new THREE.Mesh(geometry, materials.normal);
    mesh.position.copy(toVector(centre));
    mesh.scale.set(radius, thickness, radius);
    mesh.rotation.y = rotationY;
    return register(mesh, meta, layer, materials);
  }

  // ---- Build -----------------------------------------------------------------
  const half = params.anchorHalfSpan;

  for (const pair of pairs) {
    const [ux, , uz] = pair.u;

    [pair.strand1, pair.strand2].forEach((strand, strandIndex) => {
      const strandNo = strandIndex + 1;
      const dir = strandNo === 1 ? 1 : -1; // base 1 lies on the +u side, base 2 on the -u side
      const nucleotide = `${strandNo}-${pair.index}`;
      const meta = { kind: 'base', base: strand.base, strand: strandNo, pair: pair.index, nucleotide };
      const color = BASE_COLORS[strand.base];
      const centreAt = (s) => [ux * s, pair.y, uz * s];

      // Hexagon: the inner ring, facing the partner base
      const hexOffset = dir * (half - strand.length + SIZES.hexRadius);
      addPrism(unitHexagon, centreAt(hexOffset), SIZES.hexRadius, SIZES.baseThickness, pair.phi, color, meta, 'bases');

      // Purines (A, G) have a second, five-sided ring at the outer end, next to the sugar
      if (strand.length > 0.45) {
        const pentOffset = dir * (half - SIZES.pentRadius);
        const rotation = strandNo === 1 ? pair.phi : pair.phi + Math.PI;
        addPrism(unitPentagon, centreAt(pentOffset), SIZES.pentRadius, SIZES.baseThickness, rotation, color, meta, 'bases');
      }

      // Bond between the sugar and its base
      addCylinder(
        strand.sugar,
        strand.attach,
        SIZES.glycosidicLink,
        COLORS.glycosidic,
        { kind: 'link', role: 'glycosidic', strand: strandNo, pair: pair.index, base: strand.base, nucleotide },
        'bases',
      );

      // Deoxyribose
      addPrism(
        unitPentagon,
        strand.sugar,
        SIZES.sugarRadius,
        SIZES.sugarThickness,
        pair.phi,
        strandNo === 1 ? COLORS.sugar1 : COLORS.sugar2,
        { kind: 'sugar', strand: strandNo, pair: pair.index, nucleotide },
        'backbone',
      );
    });

    // Hydrogen bonds (visible thin rods) + one fat invisible rod for easy clicking
    for (const bond of pair.hbonds) {
      addCylinder(bond.from, bond.to, SIZES.hbond, COLORS.hbond, { kind: 'hbond', pair: pair.index }, 'hbonds');
    }
    const first = pair.hbonds[0].from;
    const last = pair.hbonds[pair.hbonds.length - 1].to;
    addCylinder(first, last, SIZES.hbondHit, null, { kind: 'hbond', pair: pair.index, role: 'hit' }, 'hbonds');
  }

  // Phosphate groups and the bonds that link them to the sugars
  for (const ph of phosphates) {
    const nucleotide = `${ph.strand}-${ph.owner}`;
    const linkColor = ph.strand === 1 ? COLORS.link1 : COLORS.link2;
    addSphere(
      ph.position,
      SIZES.phosphateRadius,
      COLORS.phosphate,
      { kind: 'phosphate', strand: ph.strand, pair: ph.owner, nucleotide },
      'backbone',
    );
    // phosphate – sugar of the SAME nucleotide (5′ attachment)
    addCylinder(
      ph.position,
      ph.sugarOwn,
      SIZES.backboneLink,
      linkColor,
      { kind: 'link', role: 'own', strand: ph.strand, pair: ph.owner, nucleotide },
      'backbone',
    );
    // phosphate – sugar of the PREVIOUS nucleotide (3′ attachment): the phosphodiester bond
    if (ph.sugarPrev) {
      addCylinder(
        ph.position,
        ph.sugarPrev,
        SIZES.backboneLink,
        linkColor,
        { kind: 'link', role: 'backbone', strand: ph.strand, pair: ph.owner },
        'backbone',
      );
    }
  }

  // ---- Highlighting ---------------------------------------------------------------
  let selected = null; // Set of parts, or null when nothing is selected
  let hovered = null;

  function applyStates() {
    for (const part of parts) {
      const materials = part.mesh.userData.materials;
      if (!materials) continue;
      let state = 'normal';
      if (selected) state = selected.has(part) ? 'highlight' : 'dim';
      if (hovered && hovered.has(part) && state !== 'highlight') state = 'hover';
      part.mesh.material = materials[state];
    }
  }

  function toSet(test) {
    return test ? new Set(parts.filter(test)) : null;
  }

  function isVisibleInHierarchy(object) {
    for (let o = object; o; o = o.parent) if (!o.visible) return false;
    return true;
  }

  // ---- Label anchors (points in model space) -------------------------------------------
  const last = pairs.length - 1;
  const mid = (i) => pairs[Math.min(Math.max(i, 0), last)];
  const anchors = [
    { id: 'backbone', layer: 'backbone', position: toVector(pushOutward(mid(15).strand1.sugar, 0.4)) },
    { id: 'pair', layer: 'bases', position: toVector(mid(8).center) },
    { id: 'hbonds', layer: 'hbonds', position: toVector(mid(12).hbondCenter) },
    { id: 'minor', layer: null, position: toVector(groovePoint(mid(17), 'minor', 1.3)) },
    { id: 'major', layer: null, position: toVector(groovePoint(mid(5), 'major', 1.3)) },
    {
      id: 'end5',
      layer: 'backbone',
      position: toVector(pushOutward(phosphates.find((p) => p.strand === 1 && p.terminal).position, 0.3)),
    },
    {
      id: 'end3',
      layer: 'backbone',
      position: toVector(pushOutward(mid(last).strand1.sugar, 0.3)).add(new THREE.Vector3(0, 0.25, 0)),
    },
    {
      id: 'end5',
      layer: 'backbone',
      position: toVector(pushOutward(phosphates.find((p) => p.strand === 2 && p.terminal).position, 0.3)),
    },
    {
      id: 'end3',
      layer: 'backbone',
      position: toVector(pushOutward(mid(0).strand2.sugar, 0.3)).add(new THREE.Vector3(0, -0.25, 0)),
    },
  ];

  // ---- Public API --------------------------------------------------------------------
  return {
    root,
    helix,
    parts,
    anchors,

    /** Returns the part under the pointer (nearest visible one) or null. */
    pick(raycaster) {
      const hits = raycaster.intersectObjects(pickMeshes, false);
      for (const hit of hits) {
        if (isVisibleInHierarchy(hit.object)) return hit.object.userData.part;
      }
      return null;
    },

    /** Highlights every part for which test(part) is true and dims the others. null = clear. */
    setSelection(test) {
      selected = toSet(test);
      applyStates();
    },

    /** Soft highlight under the mouse pointer. null = clear. */
    setHover(test) {
      hovered = toSet(test);
      applyStates();
    },

    setLayerVisible(name, visible) {
      layers[name].visible = visible;
    },

    isLayerVisible(name) {
      return layers[name].visible;
    },

    dispose() {
      for (const item of disposables) item.dispose();
    },
  };
}
