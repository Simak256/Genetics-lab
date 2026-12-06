// Gel electrophoresis: DNA is negatively charged (the phosphate groups!), so in an electric
// field the fragments move to the positive electrode. Short fragments move farther.
// The visitor loads a size ladder and three samples and switches the current on.

import { GEL_TEXT as T, GEL_SIZES, GEL_LANES } from '../data/diagnostics-page.js';
import { migration } from './diagnostics-math.js';

const WELL = 8; // % of the gel height where the wells are
const TRAVEL = 80; // % of the gel height the fastest fragment can travel

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountGel(host) {
  host.classList.add('gel-widget');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  const frame = el('div', 'gel');
  frame.append(el('span', 'gel__pole gel__pole--top', T.negative), el('span', 'gel__pole gel__pole--bottom', T.positive));

  const lanes = el('div', 'gel__lanes');
  const bands = [];

  const lanesData = [{ id: 'ladder', title: T.ladder, bands: GEL_SIZES.ladder, ladder: true }, ...GEL_LANES];
  for (const lane of lanesData) {
    const column = el('div', `gel__lane${lane.ladder ? ' gel__lane--ladder' : ''}`);
    column.append(el('span', 'gel__name', lane.title));
    const track = el('div', 'gel__track');
    track.append(el('span', 'gel__well'));
    for (const size of lane.bands) {
      const band = el('span', 'gel__band');
      band.style.top = `${WELL}%`;
      band.setAttribute('role', 'img');
      band.setAttribute('aria-label', T.bandLabel(size));
      if (lane.ladder) band.append(el('span', 'gel__size', String(size)));
      track.append(band);
      bands.push({ band, size });
    }
    column.append(track);
    lanes.append(column);
  }
  frame.append(lanes);

  const unit = el('p', 'gel__unit text-small text-muted', `${T.ladderTitle} Числата до скалата са в ${T.sizeUnit}.`);
  const status = el('p', 'gel__status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = T.idle;

  const run = el('button', 'button button--primary', T.run);
  run.type = 'button';
  let running = false;
  run.addEventListener('click', () => {
    running = !running;
    for (const { band, size } of bands) {
      band.style.top = `${running ? WELL + migration(size) * TRAVEL : WELL}%`;
    }
    run.textContent = running ? T.rerun : T.run;
    status.textContent = running ? `${T.running} ${T.done}` : T.idle;
  });

  const explain = el('p', 'gel__explain', T.explain);
  host.append(frame, unit, el('div', 'cluster').appendChild(run).parentNode, status, explain);
}
