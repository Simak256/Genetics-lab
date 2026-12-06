// 3D model of a (duplicated) chromosome: two sister chromatids, centromere, short (p) and
// long (q) arms, telomeres, a gene marker and banding rings. Built from simple shapes.
//
//   const model = buildChromosomeModel(THREE);
//   scene.add(model.root);
//   model.setSelection('centromere');
//
// Every mesh knows which parts of the explanation it belongs to (userData.parts) and which
// part a click on it selects (userData.pick).

export const PARAMS = {
  radius: 0.32, // thickness of a chromatid
  pLength: 1.5, // straight part of the short arm
  qLength: 2.6, // straight part of the long arm
  bend: 0.14, // how far the chromatids lean away from each other (radians)
};

const COLORS = {
  left: 0xaac0ea,
  right: 0xc3d3f2,
  centromere: 0xffd23f,
  telomere: 0x4d9fff,
  gene: 0xff5d5d,
  band: 0x5b6f96,
};

const BAND_POSITIONS = {
  p: [0.65, 1.1, 1.55],
  q: [0.65, 1.1, 1.55, 2.0, 2.45, 2.9],
};
const GENE_POSITION = 1.8; // along the long arm

export function buildChromosomeModel(THREE) {
  const { radius: r, pLength, qLength, bend } = PARAMS;
  const root = new THREE.Group();
  const meshes = [];
  const placed = []; // meshes that sit on an arm: { mesh, side, arm, dist, axis, band }
  const disposables = [];
  const state = { duplicated: true, bands: false };
  const Y = new THREE.Vector3(0, 1, 0);
  const Z = new THREE.Vector3(0, 0, 1);
  const dir = new THREE.Vector3();

  function material(hex) {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, metalness: 0.05, transparent: true });
    disposables.push(m);
    return m;
  }
  function geometry(g) {
    disposables.push(g);
    return g;
  }
  function addMesh(mesh, parts, pick) {
    mesh.userData = { parts, pick, color: mesh.material.color.getHex() };
    root.add(mesh);
    meshes.push(mesh);
    return mesh;
  }
  function place(mesh, side, arm, dist, axis = 'y', band = false) {
    placed.push({ mesh, side, arm, dist, axis, band });
  }

  const capsules = {
    p: geometry(new THREE.CapsuleGeometry(r, pLength, 6, 20)),
    q: geometry(new THREE.CapsuleGeometry(r, qLength, 6, 20)),
  };
  const telomereGeometry = geometry(new THREE.SphereGeometry(r * 1.12, 16, 12));
  const geneGeometry = geometry(new THREE.TorusGeometry(r * 1.02, 0.1, 10, 28));
  const bandGeometry = geometry(new THREE.TorusGeometry(r * 1.0, 0.05, 8, 28));

  for (const side of [-1, 1]) {
    const color = side < 0 ? COLORS.left : COLORS.right;
    for (const arm of ['p', 'q']) {
      const length = arm === 'p' ? pLength : qLength;
      const armKey = `${arm}-arm`;

      // the arm itself
      const capsule = new THREE.Mesh(capsules[arm], material(color));
      addMesh(capsule, ['chromatids', armKey], armKey);
      place(capsule, side, arm, length / 2 + r);

      // the telomere at the end of the arm
      const telomere = new THREE.Mesh(telomereGeometry, material(COLORS.telomere));
      addMesh(telomere, ['telomeres'], 'telomeres');
      place(telomere, side, arm, length + 1.5 * r);

      // banding rings
      for (const dist of BAND_POSITIONS[arm]) {
        const ring = new THREE.Mesh(bandGeometry, material(COLORS.band));
        addMesh(ring, ['bands'], 'bands');
        place(ring, side, arm, dist, 'z', true);
      }
    }
    // a gene on the long arm: the same place in both sister chromatids
    const gene = new THREE.Mesh(geneGeometry, material(COLORS.gene));
    addMesh(gene, ['gene'], 'gene');
    place(gene, side, 'q', GENE_POSITION, 'z');
  }

  const centromere = new THREE.Mesh(geometry(new THREE.SphereGeometry(1, 24, 16)), material(COLORS.centromere));
  addMesh(centromere, ['centromere'], 'centromere');

  /** Places every mesh for the current state (duplicated or not, bands on or off). */
  function layout() {
    for (const item of placed) {
      const { mesh, side, arm, dist, axis, band } = item;
      const armSign = arm === 'p' ? 1 : -1;
      mesh.visible = (state.duplicated || side < 0) && (!band || state.bands);
      if (state.duplicated) dir.set(side * Math.sin(bend), armSign * Math.cos(bend), 0);
      else dir.set(0, armSign, 0);
      mesh.position.copy(dir).multiplyScalar(dist);
      mesh.quaternion.setFromUnitVectors(axis === 'y' ? Y : Z, dir);
    }
    centromere.scale.set(state.duplicated ? 0.62 : 0.4, 0.3, state.duplicated ? 0.45 : 0.4);
  }
  layout();

  let selected = null;
  function applySelection() {
    for (const mesh of meshes) {
      const active = selected === null || mesh.userData.parts.includes(selected);
      mesh.material.opacity = active ? 1 : 0.22;
      mesh.material.emissive.setHex(selected !== null && active ? mesh.userData.color : 0x000000);
      mesh.material.emissiveIntensity = selected !== null && active ? 0.35 : 0;
    }
  }
  applySelection();

  return {
    root,
    meshes,
    get duplicated() {
      return state.duplicated;
    },
    get bands() {
      return state.bands;
    },
    setDuplicated(on) {
      state.duplicated = on;
      layout();
    },
    setBands(on) {
      state.bands = on;
      layout();
    },
    setSelection(key) {
      selected = key;
      applySelection();
    },
    /** The part under the pointer, or null. */
    pick(raycaster) {
      const hits = raycaster.intersectObjects(
        meshes.filter((m) => m.visible),
        false,
      );
      return hits.length ? hits[0].object.userData.pick : null;
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
