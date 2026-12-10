import { normalizeHar, cacheSimulation } from '../src/engine.js';
import { demoHar } from '../src/demo.js';

const N = 1000;
const t0 = performance.now();
for (let i = 0; i < N; i++) {
  const snap = normalizeHar(demoHar);
  cacheSimulation(snap, 'all-cacheable');
}
const ms = performance.now() - t0;
console.log(JSON.stringify({ iterations: N, totalMs: ms, perSnapshotMs: ms / N, requests: demoHar.log.entries.length }, null, 2));