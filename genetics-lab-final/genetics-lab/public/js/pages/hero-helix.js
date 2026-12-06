// Decorative DNA double helix for the home page hero (plain 2D canvas, no libraries).
// It is an illustration, NOT the interactive 3D model (that comes in Stage 3).
//
// Scientific details kept on purpose:
//  - base pairing is correct: A pairs with T, G pairs with C;
//  - the twist is 10.5 base pairs per full turn, as in B-DNA;
//  - the colour of each base follows the colour tokens in css/tokens.css.

const BASE_COLORS = { A: '#4ade80', C: '#4d9fff', G: '#ffd23f', T: '#ff5d5d' };
const PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' };
const SEQUENCE = 'ATGCCGTAACGTTAGCGGATCCTAGCATGCTTAAGCGCATAGGCTA';
const TWIST_PER_PAIR = (2 * Math.PI) / 10.5;
const BACKBONE_COLOR = '176, 196, 232';

export function startHeroHelix(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let phase = 0;
  let visible = true;
  let last = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    if (!width || !height) return;

    const tilt = -0.32;
    const length = Math.hypot(width, height) * 1.05; // long enough to cross the tilted canvas
    const pairs = width < 480 ? 22 : 30;
    const step = length / pairs;
    const radius = Math.min(width * 0.2, 96);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(tilt);

    const nodes = [];
    for (let i = 0; i < pairs; i += 1) {
      const y = -length / 2 + i * step;
      const angle = phase + i * TWIST_PER_PAIR;
      const base = SEQUENCE[i % SEQUENCE.length];
      nodes.push({
        y,
        base,
        x1: radius * Math.cos(angle), z1: Math.sin(angle),
        x2: -radius * Math.cos(angle), z2: -Math.sin(angle),
      });
    }

    // Collect everything to draw with a depth value, then paint back to front.
    const items = [];
    nodes.forEach((n, i) => {
      // Each base pair is two halves that meet in the middle of the helix.
      items.push({ z: n.z1 - 0.01, run: () => rung(0, n.y, n.x1, n.y, BASE_COLORS[n.base], n.z1, n.y) });
      items.push({ z: n.z2 - 0.01, run: () => rung(0, n.y, n.x2, n.y, BASE_COLORS[PAIR[n.base]], n.z2, n.y) });
      items.push({ z: n.z1, run: () => sphere(n.x1, n.y, n.z1, n.y) });
      items.push({ z: n.z2, run: () => sphere(n.x2, n.y, n.z2, n.y) });

      const next = nodes[i + 1];
      if (next) {
        items.push({ z: (n.z1 + next.z1) / 2, run: () => backbone(n.x1, n.y, n.z1, next.x1, next.y, next.z1) });
        items.push({ z: (n.z2 + next.z2) / 2, run: () => backbone(n.x2, n.y, n.z2, next.x2, next.y, next.z2) });
      }
    });
    items.sort((a, b) => a.z - b.z);
    for (const item of items) item.run();

    ctx.restore();
  }

  // Fade near both ends of the helix so it dissolves into the background.
  function edgeFade(y) {
    const t = Math.abs(y) / (Math.hypot(width, height) * 0.5);
    return Math.max(0, Math.min(1, (1 - t) * 3.2));
  }
  const depthAlpha = (z) => 0.45 + 0.55 * ((z + 1) / 2);

  function rung(x0, y0, x1, y1, color, z, y) {
    ctx.globalAlpha = depthAlpha(z) * edgeFade(y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5 + 2.5 * z;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function backbone(xa, ya, za, xb, yb, zb) {
    const z = (za + zb) / 2;
    ctx.globalAlpha = depthAlpha(z) * edgeFade((ya + yb) / 2);
    ctx.strokeStyle = `rgb(${BACKBONE_COLOR})`;
    ctx.lineWidth = 3 + 1.5 * z;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(xa, ya);
    ctx.lineTo(xb, yb);
    ctx.stroke();
  }

  function sphere(x, y, z, yFade) {
    ctx.globalAlpha = depthAlpha(z) * edgeFade(yFade);
    ctx.fillStyle = `rgb(${BACKBONE_COLOR})`;
    ctx.beginPath();
    ctx.arc(x, y, 5.5 + 2.5 * z, 0, Math.PI * 2);
    ctx.fill();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!visible || document.hidden) return;
    phase += delta * 0.55;
    draw();
  }

  new ResizeObserver(resize).observe(canvas);
  resize();

  if (!reduceMotion) {
    new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(canvas);
    requestAnimationFrame(frame);
  }
}
