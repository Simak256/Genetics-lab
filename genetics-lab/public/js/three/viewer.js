// Reusable Three.js viewer used by ALL 3D models in the project
// (DNA, chromosome, bioprinter ...). It handles the boring parts once:
// renderer, camera, lights, OrbitControls (mouse + touch rotate and zoom),
// resizing, pausing when off-screen, a "reset camera" button and
// Bulgarian loading / error messages.
//
// Usage:
//   const viewer = createViewer(containerElement, { cameraPosition: [0, 0, 8] });
//   viewer.scene.add(myModel);
//   viewer.onFrame((deltaSeconds) => { myModel.rotation.y += deltaSeconds; });

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { UI } from '../core/config.js';

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function showMessage(container, text) {
  const box = document.createElement('div');
  box.className = 'viewer__message';
  box.textContent = text;
  container.append(box);
  return box;
}

export function createViewer(container, options = {}) {
  const {
    cameraPosition = [0, 0, 8],
    target = [0, 0, 0],
    fov = 45,
    minDistance = 2,
    maxDistance = 20,
    background = null, // null = transparent, so CSS controls the backdrop
  } = options;

  container.classList.add('viewer');

  if (!webglAvailable()) {
    showMessage(container, UI.webglUnsupported);
    return null;
  }

  const loadingBox = showMessage(container, UI.loading);

  // --- Scene, camera, renderer ---------------------------------------------
  const scene = new THREE.Scene();
  if (background !== null) scene.background = new THREE.Color(background);

  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const home = {
    position: new THREE.Vector3(...cameraPosition),
    target: new THREE.Vector3(...target),
  };
  camera.position.copy(home.position);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: background === null });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // performance cap
  container.prepend(renderer.domElement);

  // --- Lights ----------------------------------------------------------------
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
  keyLight.position.set(5, 8, 6);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x66ccff, 0.8);
  rimLight.position.set(-6, -3, -5);
  scene.add(rimLight);

  // --- Controls: mouse drag, touch, wheel / pinch zoom -----------------------
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = minDistance;
  controls.maxDistance = maxDistance;
  controls.target.copy(home.target);
  controls.update();

  function resetCamera() {
    camera.position.copy(home.position);
    controls.target.copy(home.target);
    controls.update();
  }

  // --- Overlay UI (Bulgarian) --------------------------------------------------
  const resetButton = document.createElement('button');
  resetButton.type = 'button';
  resetButton.className = 'viewer__reset button button--secondary button--small';
  resetButton.textContent = UI.resetCamera;
  resetButton.addEventListener('click', resetCamera);
  container.append(resetButton);

  const hint = document.createElement('p');
  hint.className = 'viewer__hint';
  hint.textContent = UI.viewerHint;
  container.append(hint);

  // --- Resize ------------------------------------------------------------------
  function resize() {
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  // --- Render loop (paused when the viewer is not visible) --------------------
  const clock = new THREE.Clock();
  const frameCallbacks = new Set();
  let visible = true;
  let running = true;

  const visibilityObserver = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
  });
  visibilityObserver.observe(container);

  function animate() {
    if (!running) return;
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    if (!visible || document.hidden) return;
    controls.update();
    for (const callback of frameCallbacks) callback(delta, clock.elapsedTime);
    renderer.render(scene, camera);
  }
  animate();
  loadingBox.remove();

  // --- Public API ---------------------------------------------------------------
  return {
    THREE,
    scene,
    camera,
    renderer,
    controls,
    container,
    resetCamera,
    onFrame(callback) {
      frameCallbacks.add(callback);
      return () => frameCallbacks.delete(callback);
    },
    dispose() {
      running = false;
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export { showMessage };
