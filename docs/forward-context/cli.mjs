import { readFileSync } from "node:fs";
import { openPCB, readPCB } from "./pcb.mjs";
import { forwardContext } from './forward.mjs';
const [op, id, to, ...rest] = process.argv.slice(2);
let result;
try {
  const request = { op, id, to, focus: rest[0], text: [id,to,...rest].join(" ").trim() };
  const { PCB, OFFSET, BUDGET } = process.env;
  if (BUDGET) request.budget = Number(BUDGET);
  result = PCB ? openPCB(readPCB(readFileSync(PCB,"utf8")))({ ...request, offset:Number(OFFSET ?? 0) }) : forwardContext(request);
} catch (err) { result = {error:err.message}; }
console.log(JSON.stringify(result));
if (result.error) process.exitCode = 1;
