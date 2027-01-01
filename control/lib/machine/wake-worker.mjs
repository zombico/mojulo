// Only these pure operations can run outside the studio. No paths, source
// code, host callbacks or capabilities are accepted from the request.
import { parentPort } from 'node:worker_threads';

const loaders = {
  concept: () => import('../world/concept.js'),
  choices: () => import('../world/choices.js'),
  sword: () => import('../world/sword-game.js'),
  guarded: () => import('../world/duel/rehearse-guard.mjs'),
};

parentPort.on('message', async ({ family, method, value }) => {
  try {
    const api = await loaders[family]();
    const result = api[method](value);
    parentPort.postMessage({ result });
  } catch (error) {
    parentPort.postMessage({ error: String(error.message).slice(0, 512) });
  }
});
