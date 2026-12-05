// Page script for "ДНК и гени".
// The 3D explorer is imported dynamically: if Three.js cannot be loaded (for
// example without internet), the rest of the page still works and the visitor
// sees an explanation in Bulgarian instead of a broken page.

import { buildToc } from '../core/toc.js';
import { mountPairingPractice } from '../dna/pairing-practice.js';
import { mountReplicationStepper } from '../dna/replication-stepper.js';
import { TEXT } from '../data/dna-info.js';

buildToc(document.getElementById('toc'));
mountPairingPractice(document.getElementById('pairing-practice'));
mountReplicationStepper(document.getElementById('replication-stepper'));

function showExplorerError(host) {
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

const explorerHost = document.getElementById('dna-explorer');
if (explorerHost) {
  import('../dna/dna-explorer.js')
    .then((module) => {
      document.getElementById('explorer-loading')?.remove();
      module.mountDnaExplorer(explorerHost);
    })
    .catch((error) => {
      console.error(error);
      showExplorerError(explorerHost);
    });
}
