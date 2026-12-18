// Run from the source checkout. JSON on stdout, no equipment I/O.
import { runD4 } from '../../../lib/graph/product/d4-pro.js';
console.log(JSON.stringify(runD4(),null,2));
