// Developer preview of the two chromosome components (see dev/chromosomes.html).

import { mountChromosomeExplorer } from '../chromosome/chromosome-explorer.js';
import { mountKaryotypeExplorer } from '../chromosome/karyotype-explorer.js';

mountChromosomeExplorer(document.getElementById('chromosome-explorer'));
mountKaryotypeExplorer(document.getElementById('karyotype-explorer'));
