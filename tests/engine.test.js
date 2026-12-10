import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeHar, diffHars, cacheSimulation, budgetStatus } from '../src/engine.js';
import { demoHar } from '../src/demo.js';

test('normalize har', () => {
  const snap = normalizeHar(demoHar);
  assert.equal(snap.format, 'har');
  assert.equal(snap.totals.requests, 10);
  assert.ok(snap.totals.transferBytes > 0);
  assert.ok(snap.totals.pageLoadMs > 0);
  assert.ok(Array.isArray(snap.entries));
  assert.ok(snap.hosts.length > 0);
});

test('cache hits and cacheable', () => {
  const snap = normalizeHar(demoHar);
  assert.ok(snap.totals.cacheHits >= 1);
  assert.ok(snap.totals.cacheableUncached >= 1);
});

test('critical path', () => {
  const snap = normalizeHar(demoHar);
  assert.ok(snap.totals.criticalPathMs > 0);
  assert.ok(Array.isArray(snap.criticalPath.pathIds));
});

test('cache simulation', () => {
  const snap = normalizeHar(demoHar);
  const ids = snap.cacheableUncached.map(e => e.id);
  const r = cacheSimulation(snap, ids);
  assert.equal(r.cachedCount, ids.length);
  assert.ok(r.savedBytes > 0);
});

test('diff hars', () => {
  const base = normalizeHar(demoHar);
  const cur = normalizeHar(demoHar);
  // remove a unique request from current
  cur.entries = cur.entries.filter(e => !e.url.endsWith('/'));
  cur.totals.requests = cur.entries.length;
  const d = diffHars(base, cur);
  assert.equal(d.removed.length, 1);
});

test('budget status', () => {
  const snap = normalizeHar(demoHar);
  const b = budgetStatus(snap, { bytes: 1000, ms: 100 });
  assert.ok(b.bytes.overBy > 0);
  assert.ok(b.ms.overBy > 0);
});

test('sensitive findings', () => {
  const har = JSON.parse(JSON.stringify(demoHar));
  har.log.entries[0].request.headers.push({ name: 'Authorization', value: 'Bearer secret' });
  const snap = normalizeHar(har);
  assert.ok(snap.sensitive.length >= 1);
});