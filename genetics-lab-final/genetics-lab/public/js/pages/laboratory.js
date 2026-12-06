// Page script for "Интерактивна лаборатория".
// The six tools are mounted lazily, the first time their tab is opened, and each one is
// imported dynamically: if one tool cannot load (for example the 3D tools without the Three.js
// CDN), the others keep working and the visitor sees an explanation in Bulgarian.

import { mountTabs } from '../core/tabs.js';
import { TEXT } from '../data/dna-info.js';

const loaders = {
  dna: (host) => import('../dna/dna-explorer.js').then((m) => m.mountDnaExplorer(host)),
  mutations: (host) => import('../mutations/mutation-simulator.js').then((m) => m.mountMutationSimulator(host)),
  chromosome: (host) => import('../chromosome/chromosome-explorer.js').then((m) => m.mountChromosomeExplorer(host)),
  karyotype: (host) => import('../chromosome/karyotype-explorer.js').then((m) => m.mountKaryotypeExplorer(host)),
  bioprinting: (host) => import('../bioprinting/bioprinter.js').then((m) => m.mountBioprinter(host)),
  quiz: (host) => import('../lab/quiz.js').then((m) => m.mountQuiz(host)),
};

function showError(host) {
  host.replaceChildren();
  const panel = document.createElement('div');
  panel.className = 'panel panel--danger';
  const title = document.createElement('h3');
  title.className = 'panel__title';
  title.textContent = TEXT.libraryErrorTitle;
  const text = document.createElement('p');
  text.textContent = TEXT.libraryError;
  panel.append(title, text);
  host.append(panel);
}

const mounted = new Set();

function openTool(id, panel) {
  if (mounted.has(id)) return;
  mounted.add(id);
  const host = panel.querySelector('[data-tool]');
  loaders[id](host).catch((error) => {
    console.error(error);
    showError(host);
  });
}

const tabs = mountTabs(document.getElementById('lab-tabs'), { onShow: openTool });

// A link to a tool from another page (laboratory.html#karyotype): bring the tools into view.
if (tabs.ids.includes(location.hash.slice(1))) {
  document.getElementById('lab-tabs').scrollIntoView({ block: 'start' });
}
