// Page script for "Наследствени заболявания": table of contents, the Punnett square
// and the filterable cards with examples.

import { buildToc } from '../core/toc.js';
import { mountPunnettSquare } from '../diseases/punnett-square.js';
import { mountDiseaseCards } from '../diseases/disease-cards.js';

buildToc(document.getElementById('toc'));
mountPunnettSquare(document.getElementById('punnett-square'));
mountDiseaseCards(document.getElementById('disease-cards'));
