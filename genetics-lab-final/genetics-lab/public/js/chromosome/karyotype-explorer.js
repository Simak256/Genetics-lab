// Karyotype explorer: all human chromosomes arranged by pairs, with a choice between a
// typical female, a typical male and some well-known changes (trisomy 21 and others).
//
// It is a reusable component: the preview page uses it now and the Interactive
// Laboratory mounts the very same explorer.
//
//   mountKaryotypeExplorer(document.getElementById('karyotype-explorer'));
//
// The data are in data/chromosome-info.js, the logic in karyotype.js.

import { CHROMOSOMES, CHROMOSOME_NOTES, SCENARIOS, KARYO_TEXT as T } from '../data/chromosome-info.js';
import { copiesOf, slotOf, totalChromosomes } from './karyotype.js';

const PX_PER_MB = 0.46; // height of a chromosome on the screen

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountKaryotypeExplorer(host) {
  host.classList.add('kary');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  let scenario = SCENARIOS[0];
  let selected = null; // id of the selected chromosome

  // ---- Choice of karyotype ------------------------------------------------------------------
  const scenarioTitle = el('p', 'sim__group-title', T.scenarioTitle);
  const chips = el('div', 'chips');
  const chipButtons = SCENARIOS.map((s) => {
    const chip = el('button', 'chip', s.title);
    chip.type = 'button';
    chip.addEventListener('click', () => {
      scenario = s;
      render();
    });
    chips.append(chip);
    return { id: s.id, chip };
  });

  const summary = el('section', 'kary__summary panel');
  summary.setAttribute('aria-live', 'polite');

  // ---- Chromosomes -------------------------------------------------------------------------------
  const gridHint = el('p', 'text-small text-muted kary__hint', T.gridHint);
  const grid = el('div', 'kary__grid');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', T.gridLabel);
  const legend = el('p', 'kary__legend text-small text-muted');
  const info = el('section', 'kary__info panel');
  info.setAttribute('aria-live', 'polite');

  host.append(scenarioTitle, chips, summary, gridHint, grid, legend, info);

  // ---- Rendering ---------------------------------------------------------------------------------
  function rod(chromosome, modifier) {
    const node = el('span', `kary__rod${modifier ? ` ${modifier}` : ''}`);
    node.style.setProperty('--h', `${Math.round(chromosome.mb * PX_PER_MB)}px`);
    node.style.setProperty('--c', String(chromosome.centromere));
    return node;
  }

  function renderSummary() {
    summary.replaceChildren();
    const title = el('h3', 'panel__title');
    title.append(`${scenario.title}  `, el('span', 'kary__notation', scenario.notation));
    summary.append(title, el('p', '', scenario.summary));
    const facts = el('dl', 'facts');
    for (const [term, value] of scenario.facts) {
      const row = el('div', 'facts__row');
      row.append(el('dt', 'facts__term', term), el('dd', 'facts__value', value));
      facts.append(row);
    }
    summary.append(facts);
    summary.className = `kary__summary panel panel--${scenario.changes.length ? 'warning' : 'info'}`;
  }

  function renderGrid() {
    grid.replaceChildren();
    for (const chromosome of CHROMOSOMES) {
      const slot = slotOf(scenario, chromosome.id);
      // Y chromosome is not shown in a female karyotype at all (it is not expected there)
      if (slot.copies === 0 && slot.missing === 0) {
        const hidden = el('div', 'kary__slot kary__slot--empty');
        hidden.setAttribute('aria-hidden', 'true');
        hidden.append(el('span', 'kary__rods'), el('span', 'kary__label', chromosome.id));
        grid.append(hidden);
        continue;
      }
      const button = el('button', 'kary__slot');
      button.type = 'button';
      button.setAttribute('aria-pressed', String(selected === chromosome.id));
      button.setAttribute('aria-label', T.slotLabel(chromosome.id, slot.copies));
      const rods = el('span', 'kary__rods');
      for (let i = 0; i < slot.copies; i += 1) {
        // the extra copy is the last one
        rods.append(rod(chromosome, slot.extra && i === slot.copies - 1 ? 'is-extra' : ''));
      }
      for (let i = 0; i < slot.missing; i += 1) rods.append(rod(chromosome, 'is-missing'));
      button.append(rods, el('span', 'kary__label', chromosome.id));
      button.addEventListener('click', () => {
        selected = selected === chromosome.id ? null : chromosome.id;
        render();
      });
      grid.append(button);
    }
  }

  function renderLegend() {
    legend.replaceChildren();
    const marks = [];
    if (scenario.changes.some((c) => c.kind === 'extra')) marks.push(['is-extra', T.legendExtra]);
    if (scenario.changes.some((c) => c.kind === 'missing')) marks.push(['is-missing', T.legendMissing]);
    for (const [className, text] of marks) {
      const sample = el('span', `kary__rod kary__rod--sample ${className}`);
      sample.style.setProperty('--h', '16px');
      sample.style.setProperty('--c', '0.5');
      legend.append(sample, document.createTextNode(` ${text}   `));
    }
    legend.append(`${marks.length ? '· ' : ''}${T.total}: ${totalChromosomes(scenario)}`);
  }

  function renderInfo() {
    info.replaceChildren();
    if (!selected) {
      info.style.setProperty('--panel-color', 'var(--line-strong)');
      info.append(el('p', 'explorer__empty', T.selectPrompt));
      return;
    }
    const chromosome = CHROMOSOMES.find((c) => c.id === selected);
    const copies = copiesOf(scenario, chromosome.id);
    info.style.setProperty('--panel-color', 'var(--base-c)');
    info.append(el('h3', 'explorer__info-title', T.chromosomeTitle(chromosome.id)));
    const facts = el('dl', 'facts');
    for (const [term, value] of [
      [T.length, T.lengthValue(chromosome.mb)],
      [T.copies, T.copiesValue(copies)],
      [T.centromere, T.types[chromosome.type]],
    ]) {
      const row = el('div', 'facts__row');
      row.append(el('dt', 'facts__term', term), el('dd', 'facts__value', value));
      facts.append(row);
    }
    info.append(facts);
    if (CHROMOSOME_NOTES[chromosome.id]) info.append(el('p', 'explorer__role', CHROMOSOME_NOTES[chromosome.id]));
    info.append(el('p', 'text-small text-muted', T.chromosomeHint));
  }

  function render() {
    for (const { id, chip } of chipButtons) chip.setAttribute('aria-pressed', String(id === scenario.id));
    renderSummary();
    renderGrid();
    renderLegend();
    renderInfo();
  }

  render();
  return { select: (id) => { selected = id; render(); }, setScenario: (id) => { scenario = SCENARIOS.find((s) => s.id === id) || scenario; render(); } };
}
