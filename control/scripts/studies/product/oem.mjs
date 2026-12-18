// Read one product family or list the lightweight directory.
import { oemDirectory, openOemShelf } from '../../../lib/graph/fabricator/oem/index.js';

const name = process.argv.slice(2).join(' ');
console.log(JSON.stringify(name ? await openOemShelf(name) : oemDirectory(), null, 2));
