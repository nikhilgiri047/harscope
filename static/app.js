const $ = (id) => document.getElementById(id);
const themeKey = 'harscope-theme';

let current = null;
let selectedId = null;
let cacheTargets = new Set();
let filteredEntries = [];

function setStatus(msg) { $('statusLine').textContent = msg; }
function setTheme(theme) { document.documentElement.dataset.theme = theme; localStorage.setItem(themeKey, theme); }
function initTheme() {
  const saved = localStorage.getItem(themeKey);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(saved || (prefersDark ? 'dark' : 'light'));
}
initTheme();

function fmtBytes(n) {
  if (n == null) return '—';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0, v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(i ? 1 : 0)} ${units[i]}`;
}
function fmtMs(n) { return n == null ? '—' : `${Math.round(n)} ms`; }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function shortUrl(u) { try { const x = new URL(u); return x.pathname + x.search; } catch { return u; } }

async function api(path, body) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(await res.text() || res.statusText);
  return res.json();
}

function renderStats(snap) {
  const cards = [
    { label: 'Requests', value: snap.totals.requests },
    { label: 'Transfer', value: fmtBytes(snap.totals.transferBytes) },
    { label: 'Content', value: fmtBytes(snap.totals.contentBytes) },
    { label: 'Saved by compression', value: fmtBytes(snap.totals.compressionSavedBytes) },
    { label: 'Domains', value: snap.totals.domains },
    { label: 'Errors', value: snap.totals.errors },
    { label: 'Cache hits', value: snap.totals.cacheHits },
    { label: 'Page load', value: fmtMs(snap.totals.pageLoadMs) }
  ];
  const grid = $('statsGrid');
  grid.innerHTML = '';
  cards.forEach((c, i) => {
    const el = document.createElement('div');
    el.className = 'stat';
    el.style.animationDelay = `${i * 40}ms`;
    el.innerHTML = `<div class="label">${c.label}</div><div class="value">${c.value}</div>`;
    grid.appendChild(el);
  });
}

function applyFilter() {
  if (!current) { filteredEntries = []; return; }
  const q = $('filterInput').value.trim().toLowerCase();
  const t = $('typeFilter').value;
  filteredEntries = current.entries.filter(e => {
    if (t && e.type !== t) return false;
    if (!q) return true;
    return e.url.toLowerCase().includes(q) || e.host.toLowerCase().includes(q) || e.type.toLowerCase().includes(q) || String(e.status).includes(q);
  });
}

function renderWaterfall() {
  const svg = $('waterfall');
  const entries = filteredEntries.length ? filteredEntries : (current ? current.entries : []);
  const W = 1000;
  const rowH = 16;
  const top = 34;
  const H = Math.max(420, top + entries.length * rowH + 20);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  if (!entries.length) return;

  const maxEnd = Math.max(...entries.map(e => e.endOffset), 1);
  const xScale = (W - 120) / maxEnd;
  const ns = 'http://www.w3.org/2000/svg';

  // axis
  const axis = document.createElementNS(ns, 'line');
  axis.setAttribute('x1', 100); axis.setAttribute('y1', top - 8);
  axis.setAttribute('x2', W - 20); axis.setAttribute('y2', top - 8);
  axis.setAttribute('stroke', 'rgba(255,255,255,0.2)');
  svg.appendChild(axis);

  const phaseColors = {
    blocked: '#64748b', dns: '#a78bfa', connect: '#38bdf8', ssl: '#22d3ee',
    send: '#22c55e', wait: '#f59e0b', receive: '#fb7185'
  };

  entries.forEach((e, i) => {
    const y = top + i * rowH;
    // label
    const label = document.createElementNS(ns, 'text');
    label.setAttribute('x', 4);
    label.setAttribute('y', y + 11);
    label.setAttribute('fill', 'var(--muted)');
    label.setAttribute('font-size', '10');
    label.setAttribute('font-family', 'var(--mono)');
    const txt = `${e.status} ${shortUrl(e.url)}`;
    label.textContent = txt.length > 46 ? txt.slice(0, 43) + '…' : txt;
    svg.appendChild(label);

    const t = e.timings || {};
    const phases = [
      ['blocked', t.blocked || 0],
      ['dns', t.dns || 0],
      ['connect', Math.max(0, (t.connect || 0) - (t.ssl || 0))],
      ['ssl', t.ssl || 0],
      ['send', t.send || 0],
      ['wait', t.wait || 0],
      ['receive', t.receive || 0]
    ];
    let cursor = e.startOffset;
    phases.forEach(([name, val]) => {
      if (val <= 0) return;
      const r = document.createElementNS(ns, 'rect');
      const x = 100 + cursor * xScale;
      const w = Math.max(1, val * xScale);
      r.setAttribute('x', x);
      r.setAttribute('y', y + 2);
      r.setAttribute('width', w);
      r.setAttribute('height', 10);
      r.setAttribute('fill', phaseColors[name]);
      r.setAttribute('rx', '2');
      r.setAttribute('class', 'bar');
      r.dataset.id = e.id;
      if (cacheTargets.has(e.id)) r.setAttribute('stroke', '#fde047');
      r.addEventListener('mouseenter', (ev) => showTooltip(ev, e));
      r.addEventListener('mousemove', moveTooltip);
      r.addEventListener('mouseleave', hideTooltip);
      r.addEventListener('click', () => selectRequest(e.id));
      svg.appendChild(r);
      cursor += val;
    });
    // cache hit marker
    if (e.cacheHit) {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', 96);
      c.setAttribute('cy', y + 7);
      c.setAttribute('r', 3);
      c.setAttribute('fill', '#fde047');
      svg.appendChild(c);
    }
  });

  // legend
  const legend = $('legend');
  legend.innerHTML = Object.entries(phaseColors).map(([k, v]) => `<span><i style="background:${v}"></i>${k}</span>`).join('') +
    '<span><i style="background:#fde047"></i>cache hit</span>';
}

function showTooltip(e, entry) {
  const t = $('tooltip');
  t.hidden = false;
  t.innerHTML = `<strong>${escapeHtml(entry.method)} ${escapeHtml(shortUrl(entry.url))}</strong><br>
    ${entry.status} · ${fmtBytes(entry.transferSize)} · ${fmtMs(entry.time)}<br>
    ${escapeHtml(entry.host)}${entry.cacheHit ? ' · cached' : ''}`;
  moveTooltip(e);
}
function moveTooltip(e) {
  const t = $('tooltip');
  const wrap = document.querySelector('.waterfall-wrap').getBoundingClientRect();
  t.style.left = `${e.clientX - wrap.left + 12}px`;
  t.style.top = `${e.clientY - wrap.top + 12}px`;
}
function hideTooltip() { $('tooltip').hidden = true; }

function selectRequest(id) {
  selectedId = id;
  const e = current.entries.find(x => x.id === id);
  if (!e) return;
  const view = $('detailView');
  view.innerHTML = `
    <div><span class="k">URL</span><br><code>${escapeHtml(e.url)}</code></div>
    <div><span class="k">Status</span> ${e.status} ${escapeHtml(e.statusText)}</div>
    <div><span class="k">Type</span> ${escapeHtml(e.type)} · <span class="k">MIME</span> ${escapeHtml(e.mimeType)}</div>
    <div><span class="k">Host</span> ${escapeHtml(e.host)} · ${e.firstParty ? 'first-party' : 'third-party'}</div>
    <div><span class="k">Transfer</span> ${fmtBytes(e.transferSize)} · <span class="k">Content</span> ${fmtBytes(e.contentSize)}</div>
    <div><span class="k">Timing</span> ${fmtMs(e.time)} · TTFB ${fmtMs(e.timings.wait)}</div>
    <div><span class="k">DNS/Connect/SSL/Send/Wait/Recv</span><br><code>${e.timings.dns}/${e.timings.connect}/${e.timings.ssl}/${e.timings.send}/${e.timings.wait}/${e.timings.receive} ms</code></div>
    <div><span class="k">Cache hit</span> ${e.cacheHit ? 'yes' : 'no'} · <span class="k">Cacheable</span> ${e.cacheable ? 'yes' : 'no'}</div>
    <div><span class="k">Initiator</span> ${e.initiator ? escapeHtml(typeof e.initiator === 'string' ? e.initiator : JSON.stringify(e.initiator)) : '—'}</div>
  `;
  $('cacheToggleBtn').disabled = false;
}

function renderSlowest(snap) {
  $('slowList').innerHTML = snap.slowest.map(e => `<li>${escapeHtml(shortUrl(e.url))} <span>${fmtMs(e.time)}</span></li>`).join('');
}

function renderSensitive(snap) {
  const list = $('sensitiveList');
  if (!snap.sensitive.length) { list.innerHTML = '<li>None detected</li>'; return; }
  list.innerHTML = snap.sensitive.slice(0, 12).map(s => `<li>${escapeHtml(s.name)} <span>${escapeHtml(shortUrl(s.url))}</span></li>`).join('');
}

function renderDuplicates(snap) {
  const list = $('dupList');
  if (!snap.duplicates.length) { list.innerHTML = '<li>None detected</li>'; return; }
  list.innerHTML = snap.duplicates.map(d => `<li>${escapeHtml(d.key)} <span>${d.count}×</span></li>`).join('');
}

function renderTypeFilter(snap) {
  const sel = $('typeFilter');
  const types = [...new Set(snap.entries.map(e => e.type))].sort();
  sel.innerHTML = '<option value="">All types</option>' + types.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
}

function renderAll(snap) {
  current = snap;
  selectedId = null;
  cacheTargets = new Set();
  $('detailView').textContent = 'Click a bar.';
  $('cacheToggleBtn').disabled = true;
  $('cacheSimView').textContent = '';
  renderStats(snap);
  renderTypeFilter(snap);
  applyFilter();
  renderWaterfall();
  renderSlowest(snap);
  renderSensitive(snap);
  renderDuplicates(snap);
  setStatus(`Analyzed ${snap.totals.requests} requests, ${fmtBytes(snap.totals.transferBytes)}, page load ${fmtMs(snap.totals.pageLoadMs)}.`);
}

async function analyzeCurrent() {
  const text = $('harInput').value.trim();
  if (!text) { setStatus('Paste a HAR first.'); return; }
  try {
    const snap = await api('/api/analyze', { text });
    renderAll(snap);
  } catch (e) {
    setStatus('Analyze failed: ' + e.message);
  }
}

async function loadDemo() {
  const r = await api('/api/demo');
  $('harInput').value = JSON.stringify(r.stats, null, 2);
  setStatus('Demo loaded. Click Analyze.');
}

async function doDiff() {
  const baseText = $('baseInput').value.trim();
  if (!baseText) { setStatus('Paste base HAR first.'); return; }
  if (!current) { setStatus('Analyze current HAR first.'); return; }
  try {
    const r = await api('/api/diff', { baseText, currentStats: current });
    $('diffSummary').innerHTML = `
      Requests ${r.totalsDelta.requests >= 0 ? '+' : ''}${r.totalsDelta.requests} ·
      Bytes ${r.totalsDelta.transferBytes >= 0 ? '+' : ''}${fmtBytes(Math.abs(r.totalsDelta.transferBytes))} ·
      Page load ${r.totalsDelta.pageLoadMs >= 0 ? '+' : ''}${fmtMs(r.totalsDelta.pageLoadMs)}<br>
      Added ${r.added.length} · Removed ${r.removed.length} · Changed ${r.changed.length}
    `;
  } catch (e) {
    setStatus('Diff failed: ' + e.message);
  }
}

function doCacheToggle() {
  if (selectedId == null) return;
  if (cacheTargets.has(selectedId)) cacheTargets.delete(selectedId);
  else cacheTargets.add(selectedId);
  renderWaterfall();
  setStatus(`Cache targets: ${cacheTargets.size}.`);
}

async function doCacheSim() {
  if (!current) return;
  const targets = cacheTargets.size ? [...cacheTargets] : 'all-cacheable';
  try {
    const r = await api('/api/cache-sim', { stats: current, targets });
    $('cacheSimView').innerHTML = `
      <div>Cached ${r.cachedCount} requests.</div>
      <div>Critical path ${fmtMs(r.originalCriticalPathMs)} → ${fmtMs(r.newCriticalPathMs)} (saved ${fmtMs(r.savedCriticalMs)})</div>
      <div>Page load ${fmtMs(r.originalPageLoadMs)} → ${fmtMs(r.newEstimatedPageLoadMs)} (saved ${fmtMs(r.savedPageLoadMs)})</div>
      <div>Saved bytes ${fmtBytes(r.savedBytes)}</div>
    `;
  } catch (e) {
    setStatus('Cache simulation failed: ' + e.message);
  }
}

async function doBudget() {
  if (!current) return;
  const b = { bytes: Number($('budgetBytes').value) || 0, ms: Number($('budgetMs').value) || 0 };
  if (!b.bytes && !b.ms) { setStatus('Enter a budget first.'); return; }
  try {
    const r = await api('/api/budget', { stats: current, budget: b });
    const parts = [];
    if (r.bytes) parts.push(`bytes: ${r.bytes.ok ? 'OK' : 'OVER by ' + fmtBytes(r.bytes.overBy)}`);
    if (r.ms) parts.push(`time: ${r.ms.ok ? 'OK' : 'OVER by ' + fmtMs(r.ms.overBy)}`);
    $('budgetResult').textContent = parts.join(' · ');
  } catch (e) {
    setStatus('Budget check failed: ' + e.message);
  }
}

$('demoBtn').addEventListener('click', loadDemo);
$('analyzeBtn').addEventListener('click', analyzeCurrent);
$('diffBtn').addEventListener('click', doDiff);
$('cacheToggleBtn').addEventListener('click', doCacheToggle);
$('cacheSimBtn').addEventListener('click', doCacheSim);
$('budgetBtn').addEventListener('click', doBudget);
$('themeBtn').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
$('helpBtn').addEventListener('click', () => $('helpDialog').showModal());
$('closeHelp').addEventListener('click', () => $('helpDialog').close());
$('filterInput').addEventListener('input', () => { applyFilter(); renderWaterfall(); });
$('typeFilter').addEventListener('change', () => { applyFilter(); renderWaterfall(); });

document.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (e.key === 'd' || e.key === 'D') loadDemo();
  else if (e.key === 'a' || e.key === 'A') analyzeCurrent();
  else if (e.key === 't' || e.key === 'T') setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  else if (e.key === 'Escape') {
    selectedId = null; $('detailView').textContent = 'Click a bar.'; $('cacheToggleBtn').disabled = true;
  }
});

setStatus('Ready. Load demo or paste a HAR.');