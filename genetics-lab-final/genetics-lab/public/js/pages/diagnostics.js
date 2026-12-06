// Page script for "Методи за генетична диагностика": table of contents, cards with the
// methods, the PCR animation and calculator, the gel and the sequencing trace.

import { buildToc } from '../core/toc.js';
import { mountReplicationStepper } from '../dna/replication-stepper.js';
import { mountPcrCalculator } from '../diagnostics/pcr-calculator.js';
import { mountGel } from '../diagnostics/gel-electrophoresis.js';
import { mountSequencingTrace } from '../diagnostics/sequencing-trace.js';
import { mountMethodCards } from '../diagnostics/method-cards.js';
import { PCR_STEPPER_TEXT } from '../data/diagnostics-page.js';

buildToc(document.getElementById('toc'));
mountMethodCards(document.getElementById('method-cards'));
mountReplicationStepper(document.getElementById('pcr-stepper'), PCR_STEPPER_TEXT);
mountPcrCalculator(document.getElementById('pcr-calculator'));
mountGel(document.getElementById('gel'));
mountSequencingTrace(document.getElementById('sequencing-trace'));
