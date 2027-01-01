// One process, one optional worker. No registration, database or graphics
// startup. A request selects the same pure entry points as research-sweep.
import { Worker } from 'node:worker_threads';
import { parseArgs } from 'node:util';
import { once } from 'node:events';
import { freemem } from 'node:os';

const MiB = 1024 ** 2;
const routes = new Map([
  ['model', ['concept', 'simulateConcept']],
  ['inherit', ['concept', 'inheritConcept']],
  ['resume', ['concept', 'resumeConcept']],
  ['play', ['choices', 'rehearseChoices']],
  ['gameplay', ['sword', 'rehearseSwordGame']],
  ['guarded', ['guarded', 'rehearseGuard']],
]);

// Initial allowances in MiB for starting the worker, loading code and
// executing a bounded request. These are conservative estimates, not quotas.
const startMiB = 20;
const costs = {
  concept: { load: 4, work: 12 },
  choices: { load: 8, work: 16 },
  sword: { load: 36, work: 32 },
  guarded: { load: 36, work: 32 },
};

export function headroom() {
  const available = process.availableMemory?.() ?? freemem();
  const rss = process.memoryUsage.rss();
  const limit = process.constrainedMemory?.() || Infinity;
  return {
    rss: Math.ceil(rss / MiB),
    available: Math.max(0, Math.floor(Math.min(available, limit - rss) / MiB)),
  };
}

// Keep an OS reserve independent of any smaller job budget. Available
// memory already excludes resident pages. Only subtract RSS from the cap.
export function admission({ rss, available }, budget, need) {
  const reserve = 256;
  const room = Math.max(0, Math.min(available - reserve, budget - rss));
  return { rss, available, reserve, budget: Number.isFinite(budget) ? budget : null,
    room, need, fits: room >= need };
}

function invoke(worker, request) {
  return new Promise((resolve, reject) => {
    const finish = (fn, value) => {
      worker.off('error', error);
      worker.off('exit', exit);
      worker.off('message', message);
      fn(value);
    };
    const error = e => finish(reject, e);
    const exit = code => error(Error('Worker stopped before reply (' + code + ').'));
    const message = value => finish(resolve, value);
    worker.once('error', error);
    worker.once('exit', exit);
    worker.once('message', message);
    worker.postMessage(request);
  });
}

// The owner submits one operation at a time. Never run two replicas just
// to compare them. Discard the worker and its module cache under pressure.
export function session({ budget = Infinity, measure = headroom } = {}) {
  let worker, busy = false;
  const loaded = new Set(), peaks = new Map();
  async function release() {
    if (worker) await worker.terminate();
    worker = undefined;
    loaded.clear();
  }
  async function run(input) {
    if (busy) throw Error('Wait for the previous request.');
    const names = input && typeof input === 'object' && !Array.isArray(input) ? Object.keys(input) : [];
    if (names.length !== 1 || !routes.has(names[0]))
      throw Error('Pass model, inherit, resume, play, gameplay or guarded alone. Use the normal CLI for other tools.');
    const key = names[0], [family, method] = routes.get(key);
    busy = true;
    try {
      const cost = costs[family];
      function plan() {
        const state = loaded.has(family) ? 'reuse' : worker ? 'extend' : 'start';
        const estimate = cost.work + (state === 'reuse' ? 0 : cost.load) + (worker ? 0 : startMiB);
        const tag = family + '/' + state;
        const need = Math.max(estimate, peaks.get(tag) ?? 0);
        return { key, family, state, tag, ...admission(measure(), budget, need) };
      }
      let decision = plan();
      if (!decision.fits && worker) {
        const prior = decision;
        await release();
        decision = { ...plan(), released: prior };
      }
      if (!decision.fits) return { status: 'deferred', decision };
      worker ??= new Worker(new URL('./wake-worker.mjs', import.meta.url));
      const reply = await invoke(worker, { family, method, value: input[key] });
      if (Object.hasOwn(reply, 'error')) {
        await release();
        return { status: 'error', decision, message: reply.error };
      }
      loaded.add(family);
      const after = measure();
      const growth = Math.max(0, after.rss - decision.rss);
      // Retain unexpected growth for this process. Do not lower allowances
      // because one small job was cheap or the heap happened to shrink.
      if (growth > decision.need) peaks.set(decision.tag, Math.ceil(growth * 1.25));
      const report = { ...decision, after: after.rss, growth, loaded: [...loaded] };
      if (!admission(after, budget, cost.work).fits) {
        await release();
        report.releasedAfter = true;
      }
      return { status: 'ok', decision: report, result: reply.result };
    } catch (error) {
      await release();
      throw error;
    } finally {
      busy = false;
    }
  }
  return { run, release };
}

// Bound the encoded request before parsing. Deliver each answer before
// requesting the next line. No array of accumulated results is held here.
async function* lines(stream) {
  let pending = '';
  stream.setEncoding('utf8');
  for await (const chunk of stream) {
    const pieces = chunk.split('\n');
    pieces[0] = pending + pieces[0];
    pending = pieces.pop();
    for (const line of pieces) {
      if (Buffer.byteLength(line) > 65536) throw Error('Maximum 64 KiB per line.');
      if (line.trim()) yield line;
    }
    if (Buffer.byteLength(pending) > 65536) throw Error('Maximum 64 KiB per line.');
  }
  if (pending.trim()) yield pending;
}

export async function runMachine(args) {
  const { values } = parseArgs({ args, options: { 'memory-mib': { type: 'string' } } });
  const cap = values['memory-mib'];
  if (cap !== undefined && (!/^[1-9]\d*$/.test(cap) || !Number.isSafeInteger(Number(cap))))
    throw Error('Use a positive whole number of MiB.');
  const owner = session({ budget: cap === undefined ? Infinity : Number(cap) });
  let count = 0;
  try {
    for await (const line of lines(process.stdin)) {
      count++;
      let response;
      try { response = await owner.run(JSON.parse(line)); }
      catch (error) { response = { status: 'error', message: error.message.slice(0, 512) }; }
      if (response.status === 'error') process.exitCode = 1;
      else if (response.status === 'deferred' && !process.exitCode) process.exitCode = 2;
      if (!process.stdout.write(JSON.stringify(response) + '\n')) await once(process.stdout, 'drain');
    }
    if (!count) throw Error('Supply one JSON request per line on stdin.');
  } finally {
    await owner.release();
  }
}
