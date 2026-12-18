// Full shelf by name, compact model context with --brief <family> [topics...].
import { oemDirectory, openOemShelf, primeOem } from '../../../lib/graph/fabricator/oem/index.js';

const args = process.argv.slice(2);
let result;
if (args[0] === '--brief') {
  const [, product, ...topics] = args;
  result = await primeOem({ product, topics: topics.length ? topics : undefined });
} else {
  result = args.length ? await openOemShelf(args.join(' ')) : oemDirectory();
}
console.log(JSON.stringify(result, null, 2));
