import { forwardContext } from './forward.mjs';
const [op, id, to, ...rest] = process.argv.slice(2);
const result = forwardContext({ op, id, to, text: [id,to,...rest].join(' ') });
console.log(JSON.stringify(result));
if (result.error) process.exitCode = 1;
