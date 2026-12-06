// Page script for "Генетични мутации": table of contents, the mutation simulator
// and the viewer of chromosome rearrangements.

import { buildToc } from '../core/toc.js';
import { mountMutationSimulator } from '../mutations/mutation-simulator.js';
import { mountRearrangements } from '../mutations/rearrangements.js';

buildToc(document.getElementById('toc'));
mountMutationSimulator(document.getElementById('mutation-simulator'));
mountRearrangements(document.getElementById('rearrangements'));
