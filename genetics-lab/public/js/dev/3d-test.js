// Developer smoke test for the shared 3D viewer (js/three/viewer.js).
// It draws a simple shape only to prove that Three.js, OrbitControls,
// lighting, resizing and the reset button all work. It is NOT educational content.

import { createViewer } from '../three/viewer.js';

const status = document.getElementById('status');
const viewer = createViewer(document.getElementById('test-viewer'), {
  cameraPosition: [0, 0, 6],
});

if (viewer) {
  const { THREE, scene } = viewer;

  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.4, 1),
      new THREE.MeshStandardMaterial({ color: 0x3fd0c9, roughness: 0.35, metalness: 0.2, flatShading: true }),
    ),
    new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.75, 1),
      new THREE.MeshBasicMaterial({ color: 0x6aa8ff, wireframe: true, transparent: true, opacity: 0.35 }),
    ),
  );
  scene.add(group);

  viewer.onFrame((delta) => {
    group.rotation.y += delta * 0.4;
  });

  status.textContent = `Three.js е зареден успешно (версия r${THREE.REVISION}). Опитай да завъртиш и приближиш модела.`;
} else {
  status.textContent = 'Триизмерната сцена не можа да се стартира на това устройство.';
}
