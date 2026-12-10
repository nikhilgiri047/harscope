import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer } from '../src/server.js';
import { demoHar } from '../src/demo.js';

let server, port;
test.before(async () => {
  server = createServer();
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => { port = server.address().port; resolve(); });
  });
});
test.after(() => { server.close(); });

function req(path, opts = {}) {
  return new Promise((resolve, reject) => {
    const data = opts.body ? JSON.stringify(opts.body) : '';
    const r = http.request({ hostname: '127.0.0.1', port, path, method: opts.method || 'GET', headers: { 'Content-Type': 'application/json' } }, (res) => {
      let buf = '';
      res.on('data', c => buf += c);
      res.on('end', () => {
        let json = {};
        try { json = JSON.parse(buf); } catch {}
        resolve({ status: res.statusCode, body: json });
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

test('health', async () => {
  const r = await req('/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'ok');
});

test('demo', async () => {
  const r = await req('/api/demo');
  assert.equal(r.status, 200);
  assert.ok(r.body.stats.log.entries.length > 0);
});

test('analyze', async () => {
  const r = await req('/api/analyze', { method: 'POST', body: { stats: demoHar } });
  assert.equal(r.status, 200);
  assert.equal(r.body.totals.requests, 10);
});

test('cache-sim', async () => {
  const snap = await req('/api/analyze', { method: 'POST', body: { stats: demoHar } }).then(r => r.body);
  const r = await req('/api/cache-sim', { method: 'POST', body: { stats: snap, targets: 'all-cacheable' } });
  assert.equal(r.status, 200);
  assert.ok(r.body.cachedCount >= 0);
});

test('budget', async () => {
  const r = await req('/api/budget', { method: 'POST', body: { stats: demoHar, budget: { bytes: 1000, ms: 100 } } });
  assert.equal(r.status, 200);
  assert.ok(r.body.bytes);
});

test('diff', async () => {
  const r = await req('/api/diff', { method: 'POST', body: { baseStats: demoHar, currentStats: demoHar } });
  assert.equal(r.status, 200);
  assert.equal(r.body.totalsDelta.requests, 0);
});