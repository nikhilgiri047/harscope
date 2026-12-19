'use strict';

function waterfallAnalysis(entries) {
  const phases = { dns: 0, connect: 0, tls: 0, send: 0, wait: 0, receive: 0 };
  for (const e of entries) {
    const t = e.timings || {};
    phases.dns += t.dns || 0;
    phases.connect += t.connect || 0;
    phases.tls += t.ssl || 0;
    phases.send += t.send || 0;
    phases.wait += t.wait || 0;
    phases.receive += t.receive || 0;
  }
  const total = Object.values(phases).reduce((a, b) => a + b, 0);
  const bottleneck = Object.entries(phases).sort((a, b) => b[1] - a[1])[0];
  return { phases, total, bottleneck: bottleneck[0], bottleneckTime: bottleneck[1], ratios: Object.fromEntries(Object.entries(phases).map(([k, v]) => [k, total > 0 ? Math.round((v / total) * 100) : 0])) };
}

function cacheEfficiencyAnalysis(entries) {
  let hits = 0, misses = 0, total = entries.length;
  for (const e of entries) {
    const status = e.response?.status || 0;
    const cacheControl = e.response?.headers?.find(h => h.name.toLowerCase() === 'cache-control')?.value || '';
    if (cacheControl.includes('max-age') || cacheControl.includes('public')) hits++;
    else misses++;
  }
  return { hits, misses, total, hitRate: total > 0 ? Math.round((hits / total) * 100) : 0, recommendation: hits / total < 0.5 ? 'Improve caching strategy' : 'Good cache utilization' };
}

function performanceBudget(entries, budget) {
  const totalTransfer = entries.reduce((a, e) => a + (e.response?.content?.size || 0), 0);
  const totalRequests = entries.length;
  const overBudget = totalTransfer > budget;
  return { totalTransfer, budget, overBudget, excess: overBudget ? totalTransfer - budget : 0, requestCount: totalRequests, avgSize: totalRequests > 0 ? Math.round(totalTransfer / totalRequests) : 0 };
}

export { waterfallAnalysis, cacheEfficiencyAnalysis, performanceBudget };