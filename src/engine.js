import crypto from 'node:crypto';

function parseInput(input) {
  if (typeof input === 'string') {
    const t = input.trim();
    if (!t) throw new Error('empty input');
    try { return JSON.parse(t); } catch { throw new Error('input is not valid JSON'); }
  }
  if (!input || typeof input !== 'object') throw new Error('input must be an object');
  return input;
}

function num(x) { const n = Number(x); return Number.isFinite(n) ? n : 0; }
function str(x) { return x == null ? '' : String(x); }
function safeUrl(u) {
  try { return new URL(u); } catch { return null; }
}
function registrable(host) {
  const h = str(host).toLowerCase().replace(/^www\./, '');
  const parts = h.split('.').filter(Boolean);
  if (parts.length <= 2) return h;
  return parts.slice(-2).join('.');
}
function normalizeTiming(t) {
  const o = t || {};
  const fields = ['blocked', 'dns', 'connect', 'ssl', 'send', 'wait', 'receive', '_queued'];
  const out = {};
  let sum = 0;
  for (const f of fields) {
    const v = num(o[f]);
    out[f] = v >= 0 ? v : 0;
    sum += out[f];
  }
  return { ...out, _sum: sum };
}

function inferType(entry) {
  if (entry._resourceType) return str(entry._resourceType);
  const mime = str(entry.response?.content?.mimeType).toLowerCase();
  if (mime.includes('html')) return 'document';
  if (mime.includes('javascript')) return 'script';
  if (mime.includes('css')) return 'stylesheet';
  if (mime.startsWith('image/')) return 'image';
  if (mime.includes('font')) return 'font';
  if (mime.includes('json') || mime.includes('xml')) return 'xhr';
  return 'other';
}

function isCacheHit(e) {
  if (e._fromCache === true || e._fromCache === 'disk' || e._fromCache === 'memory') return true;
  if (num(e.response?.status) === 304) return true;
  const cache = e.cache || {};
  if (cache.afterRequest && (cache.afterRequest.expires || cache.afterRequest.lastAccess)) return true;
  return false;
}

function isCacheable(e) {
  if (e.method !== 'GET') return false;
  const status = num(e.response?.status);
  if (![200, 204, 301, 302, 307, 308].includes(status)) return false;
  const headers = (e.response?.headers || []).map(h => ({ name: str(h.name).toLowerCase(), value: str(h.value) }));
  const cc = headers.find(h => h.name === 'cache-control')?.value.toLowerCase() || '';
  if (cc.includes('no-store') || cc.includes('private')) return false;
  if (cc.includes('max-age') || headers.some(h => h.name === 'expires') || headers.some(h => h.name === 'etag') || headers.some(h => h.name === 'last-modified')) return true;
  return false;
}

function sensitiveHeaders(entries) {
  const findings = [];
  const sensitive = new Set(['authorization', 'cookie', 'set-cookie', 'x-api-key', 'proxy-authorization']);
  for (const e of entries) {
    for (const h of [...(e.requestHeaders || []), ...(e.responseHeaders || [])]) {
      if (sensitive.has(str(h.name).toLowerCase())) {
        findings.push({ id: e.id, kind: 'header', name: h.name, url: e.url });
      }
    }
    try {
      const u = new URL(e.url);
      for (const [k] of u.searchParams.entries()) {
        if (/pass|token|secret|key|auth|session/i.test(k)) findings.push({ id: e.id, kind: 'query', name: k, url: e.url });
      }
    } catch {}
  }
  return findings;
}

function buildInitiatorEdges(entries) {
  const byUrl = new Map();
  for (const e of entries) byUrl.set(e.url, e);
  const byBase = new Map();
  for (const e of entries) byBase.set(e.url.split('?')[0], e);
  const edges = new Map(entries.map(e => [e.id, []]));
  const parents = new Map(entries.map(e => [e.id, null]));
  for (const e of entries) {
    let src = null;
    const init = e.initiator;
    if (typeof init === 'string') src = init;
    else if (init && typeof init === 'object') src = init.url || init.stack?.callFrames?.[0]?.url || init.stack?.[0]?.url;
    if (!src) continue;
    const target = byUrl.get(src) || byBase.get(String(src).split('?')[0]);
    if (target && target.id !== e.id) {
      edges.get(target.id).push(e.id);
      parents.set(e.id, target.id);
    }
  }
  return { edges, parents };
}

function computeCriticalPath(entries, edges, cachedSet) {
  const byId = new Map(entries.map(e => [e.id, e]));
  const children = edges;
  const memo = new Map();
  const visiting = new Set();
  function dur(e) { return cachedSet.has(e.id) ? 0 : (e.time || 0); }
  function dfs(id) {
    if (memo.has(id)) return memo.get(id);
    if (visiting.has(id)) return dur(byId.get(id));
    visiting.add(id);
    const e = byId.get(id);
    let bestChild = 0;
    let bestId = null;
    for (const c of children.get(id) || []) {
      const v = dfs(c);
      if (v > bestChild) { bestChild = v; bestId = c; }
    }
    visiting.delete(id);
    const val = dur(e) + bestChild;
    memo.set(id, val);
    return val;
  }
  for (const e of entries) dfs(e.id);
  // roots: nodes with no parent edge. If none, treat all as roots.
  const hasParent = new Set();
  for (const [, cs] of children) for (const c of cs) hasParent.add(c);
  const roots = entries.map(e => e.id).filter(id => !hasParent.has(id));
  const rootList = roots.length ? roots : entries.map(e => e.id);
  let bestRoot = rootList[0];
  for (const id of rootList) if ((memo.get(id) || 0) > (memo.get(bestRoot) || 0)) bestRoot = id;
  const path = [];
  let cur = bestRoot;
  const pathSet = new Set();
  while (cur != null && !pathSet.has(cur)) {
    pathSet.add(cur);
    path.push(cur);
    const e = byId.get(cur);
    const targetVal = (memo.get(cur) || 0) - dur(e);
    const next = (children.get(cur) || []).find(c => Math.abs((memo.get(c) || 0) - targetVal) < 0.001);
    cur = next != null ? next : null;
  }
  const total = memo.get(bestRoot) || 0;
  return {
    totalMs: total,
    pathIds: path,
    entries: path.map(id => byId.get(id)),
    hasGraph: edges && [...edges.values()].some(v => v.length > 0)
  };
}

function hostStats(entries) {
  const map = new Map();
  for (const e of entries) {
    if (!map.has(e.host)) map.set(e.host, { host: e.host, count: 0, transferBytes: 0, contentBytes: 0, timeMs: 0, errors: 0 });
    const h = map.get(e.host);
    h.count++;
    h.transferBytes += e.transferSize;
    h.contentBytes += e.contentSize;
    h.timeMs += e.time;
    if (e.status >= 400 || e.status === 0) h.errors++;
  }
  return [...map.values()].sort((a, b) => b.transferBytes - a.transferBytes);
}

function typeStats(entries) {
  const map = new Map();
  for (const e of entries) {
    if (!map.has(e.type)) map.set(e.type, { type: e.type, count: 0, transferBytes: 0, contentBytes: 0 });
    const t = map.get(e.type);
    t.count++;
    t.transferBytes += e.transferSize;
    t.contentBytes += e.contentSize;
  }
  return [...map.values()].sort((a, b) => b.transferBytes - a.transferBytes);
}

function statusStats(entries) {
  const map = new Map();
  for (const e of entries) {
    const key = `${Math.floor(e.status / 100)}xx`;
    if (!map.has(key)) map.set(key, { statusGroup: key, count: 0 });
    map.get(key).count++;
  }
  return [...map.values()].sort((a, b) => a.statusGroup.localeCompare(b.statusGroup));
}

export function normalizeHar(input) {
  const obj = parseInput(input);
  // idempotent: accept already-normalized snapshots
  if (obj && obj.format === 'har' && Array.isArray(obj.entries) && obj.entries.length && obj.entries[0] && obj.entries[0].request === undefined && typeof obj.entries[0].url === 'string') {
    return obj;
  }
  const log = obj.log || obj;
  const pagesRaw = Array.isArray(log.pages) ? log.pages : [];
  const entriesRaw = Array.isArray(log.entries) ? log.entries : [];
  if (!entriesRaw.length) throw new Error('HAR has no entries');

  const pageStarts = new Map();
  const pageIds = [];
  for (const p of pagesRaw) {
    const id = p.id || `page-${pageIds.length}`;
    pageIds.push(id);
    pageStarts.set(id, new Date(p.startedDateTime || entriesRaw[0].startedDateTime).getTime());
  }
  if (!pageIds.length) {
    pageIds.push('page-0');
    pageStarts.set('page-0', new Date(entriesRaw[0].startedDateTime).getTime());
  }

  const minStart = Math.min(...entriesRaw.map(e => new Date(e.startedDateTime).getTime()));
  if (!pageStarts.size) pageStarts.set('page-0', minStart);

  const entries = entriesRaw.map((e, idx) => {
    const pageId = e.pageref || pageIds[0];
    const pageStart = pageStarts.get(pageId) ?? pageStarts.get(pageIds[0]) ?? minStart;
    const start = new Date(e.startedDateTime).getTime();
    const offset = start - pageStart;
    const timings = normalizeTiming(e.timings);
    const total = num(e.time) > 0 ? num(e.time) : (timings._sum || 0);
    const url = str(e.request?.url);
    const u = safeUrl(url);
    const host = u?.hostname || '';
    const path = u ? (u.pathname + u.search) : url;
    const transferSize = num(e.response?.bodySize ?? e._transferSize ?? 0);
    const contentSize = num(e.response?.content?.size ?? 0);
    const mimeType = str(e.response?.content?.mimeType);
    const type = inferType({ ...e, response: { ...e.response, content: { ...(e.response?.content || {}), mimeType } } });
    const method = str(e.request?.method || 'GET').toUpperCase();
    const status = num(e.response?.status);
    const initiator = e._initiator || null;
    const rec = {
      id: idx,
      pageId,
      startedDateTime: e.startedDateTime,
      startOffset: offset,
      endOffset: offset + total,
      time: total,
      timings,
      method,
      url,
      host,
      path,
      status,
      statusText: str(e.response?.statusText),
      mimeType,
      type,
      transferSize: transferSize >= 0 ? transferSize : 0,
      contentSize: contentSize >= 0 ? contentSize : 0,
      cacheHit: isCacheHit(e),
      cacheable: isCacheable({ method, response: e.response, request: e.request }),
      initiator,
      ip: str(e.serverIPAddress),
      connection: str(e.connection),
      priority: str(e._priority),
      firstParty: false,
      redirectURL: str(e.response?.redirectURL),
      requestHeaders: e.request?.headers || [],
      responseHeaders: e.response?.headers || [],
      queryString: e.request?.queryString || [],
      postData: e.request?.postData || null,
      responseBody: e.response?.content?.text || null,
      raw: e
    };
    return rec;
  });

  // first-party detection
  const primaryEntry = entries.find(e => e.type === 'document') || entries[0];
  const primaryHost = primaryEntry?.host || '';
  const primaryReg = registrable(primaryHost);
  for (const e of entries) e.firstParty = registrable(e.host) === primaryReg && primaryReg !== '';

  const pages = pagesRaw.length ? pagesRaw.map((p, i) => {
    const id = p.id || `page-${i}`;
    const start = pageStarts.get(id);
    const pageEntries = entries.filter(e => e.pageId === id);
    const onLoad = num(p.pageTimings?.onLoad);
    const onContentLoad = num(p.pageTimings?.onContentLoad);
    const maxEnd = pageEntries.length ? Math.max(...pageEntries.map(e => e.endOffset)) : 0;
    return { id, title: str(p.title), startedDateTime: p.startedDateTime, start, onLoad: onLoad || maxEnd, onContentLoad: onContentLoad || 0, requestCount: pageEntries.length };
  }) : [{ id: pageIds[0], title: 'Page 1', startedDateTime: entriesRaw[0].startedDateTime, start: pageStarts.get(pageIds[0]), onLoad: Math.max(...entries.map(e => e.endOffset)), onContentLoad: 0, requestCount: entries.length }];

  const { edges, parents } = buildInitiatorEdges(entries);
  const critical = computeCriticalPath(entries, edges, new Set());
  const transferBytes = entries.reduce((a, e) => a + e.transferSize, 0);
  const contentBytes = entries.reduce((a, e) => a + e.contentSize, 0);
  const hosts = hostStats(entries);
  const types = typeStats(entries);
  const statuses = statusStats(entries);
  const sensitive = sensitiveHeaders(entries);
  const redirects = entries.filter(e => e.status >= 300 && e.status < 400);
  const errors = entries.filter(e => e.status >= 400 || e.status === 0);
  const cacheHits = entries.filter(e => e.cacheHit);
  const cacheableUncached = entries.filter(e => e.cacheable && !e.cacheHit);
  const duplicates = findDuplicates(entries);
  const slowest = [...entries].sort((a, b) => b.time - a.time).slice(0, 10);
  const largest = [...entries].sort((a, b) => b.transferSize - a.transferSize).slice(0, 10);

  const snapshot = {
    format: 'har',
    version: str(log.version || '1.2'),
    creator: log.creator || null,
    browser: log.browser || null,
    pages,
    entries,
    totals: {
      requests: entries.length,
      transferBytes,
      contentBytes,
      compressionSavedBytes: Math.max(0, contentBytes - transferBytes),
      domains: new Set(entries.map(e => e.host).filter(Boolean)).size,
      errors: errors.length,
      redirects: redirects.length,
      cacheHits: cacheHits.length,
      cacheableUncached: cacheableUncached.length,
      pageLoadMs: pages[0]?.onLoad || Math.max(...entries.map(e => e.endOffset), 0),
      contentLoadMs: pages[0]?.onContentLoad || 0,
      criticalPathMs: critical.totalMs,
      firstPartyBytes: entries.filter(e => e.firstParty).reduce((a, e) => a + e.transferSize, 0),
      thirdPartyBytes: entries.filter(e => !e.firstParty).reduce((a, e) => a + e.transferSize, 0)
    },
    hosts,
    types,
    statuses,
    redirects,
    errors,
    cacheHits,
    cacheableUncached,
    duplicates,
    slowest,
    largest,
    sensitive,
    criticalPath: critical,
    hasInitiatorGraph: critical.hasGraph,
    edges: Object.fromEntries([...edges.entries()].map(([k, v]) => [k, v])),
    parents: Object.fromEntries([...parents.entries()])
  };
  return snapshot;
}

function findDuplicates(entries) {
  const map = new Map();
  for (const e of entries) {
    const key = `${e.method} ${e.url}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(e);
  }
  return [...map.entries()].filter(([, v]) => v.length > 1).map(([key, v]) => ({ key, count: v.length, ids: v.map(e => e.id) }));
}

function keyOf(e) { return `${e.method} ${e.url}`; }

export function diffHars(base, current) {
  const baseEntries = base.entries || [];
  const curEntries = current.entries || [];
  const baseMap = new Map(baseEntries.map(e => [keyOf(e), e]));
  const curMap = new Map(curEntries.map(e => [keyOf(e), e]));
  const added = [];
  const removed = [];
  const changed = [];
  for (const [k, e] of curMap) {
    const b = baseMap.get(k);
    if (!b) added.push({ key: k, status: e.status, time: e.time, transferSize: e.transferSize });
    else if (b.status !== e.status || b.time !== e.time || b.transferSize !== e.transferSize) {
      changed.push({ key: k, before: { status: b.status, time: b.time, transferSize: b.transferSize }, after: { status: e.status, time: e.time, transferSize: e.transferSize } });
    }
  }
  for (const [k, e] of baseMap) {
    if (!curMap.has(k)) removed.push({ key: k, status: e.status, time: e.time, transferSize: e.transferSize });
  }
  return {
    baseTotal: base.totals,
    currentTotal: current.totals,
    totalsDelta: {
      requests: current.totals.requests - base.totals.requests,
      transferBytes: current.totals.transferBytes - base.totals.transferBytes,
      pageLoadMs: current.totals.pageLoadMs - base.totals.pageLoadMs,
      errors: current.totals.errors - base.totals.errors
    },
    added,
    removed,
    changed
  };
}

export function cacheSimulation(snapshot, targetIds) {
  const ids = new Set(Array.isArray(targetIds) ? targetIds : []);
  if (targetIds === 'all-cacheable') {
    for (const e of snapshot.cacheableUncached) ids.add(e.id);
  }
  const cached = [...ids].filter(id => snapshot.entries.some(e => e.id === id));
  const cachedSet = new Set(cached);
  const newCritical = computeCriticalPath(snapshot.entries, new Map(Object.entries(snapshot.edges).map(([k, v]) => [Number(k), v])), cachedSet);
  const newPageLoad = Math.max(...snapshot.entries.map(e => cachedSet.has(e.id) ? e.startOffset : e.endOffset), 0);
  const savedBytes = snapshot.entries.filter(e => cachedSet.has(e.id)).reduce((a, e) => a + e.transferSize, 0);
  return {
    cachedIds: cached,
    cachedCount: cached.length,
    originalCriticalPathMs: snapshot.totals.criticalPathMs,
    newCriticalPathMs: newCritical.totalMs,
    originalPageLoadMs: snapshot.totals.pageLoadMs,
    newEstimatedPageLoadMs: newPageLoad,
    savedCriticalMs: snapshot.totals.criticalPathMs - newCritical.totalMs,
    savedPageLoadMs: snapshot.totals.pageLoadMs - newPageLoad,
    savedBytes
  };
}

export function budgetStatus(snapshot, budget) {
  const b = budget || {};
  const bytes = num(b.bytes);
  const ms = num(b.ms);
  const out = { bytes: null, ms: null };
  if (bytes) {
    const overBy = snapshot.totals.transferBytes - bytes;
    out.bytes = { budget: bytes, overBy, ok: overBy <= 0 };
  }
  if (ms) {
    const overBy = snapshot.totals.pageLoadMs - ms;
    out.ms = { budget: ms, overBy, ok: overBy <= 0 };
  }
  return out;
}

export function redactHar(snapshot) {
  // returns a copy with sensitive header values masked
  const copy = JSON.parse(JSON.stringify(snapshot));
  for (const e of copy.entries) {
    for (const h of [...(e.requestHeaders || []), ...(e.responseHeaders || [])]) {
      if (/authorization|cookie|token|secret|key/i.test(h.name)) h.value = '[REDACTED]';
    }
  }
  return copy;
}