// Page script for "3D биопринтиране": table of contents and the bioprinter simulator.

import { buildToc } from '../core/toc.js';
import { mountBioprinter } from '../bioprinting/bioprinter.js';

buildToc(document.getElementById('toc'));
mountBioprinter(document.getElementById('bioprinter'));
