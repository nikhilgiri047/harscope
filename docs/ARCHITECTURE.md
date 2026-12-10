# Architecture

```
static (HTML/CSS/JS, strict CSP)
        |
        v
node:http server (src/server.js)
        |
        v
engine.js
  - normalizeHar: HAR 1.2 parser and analyzer
  - initiator graph + critical path
  - cacheSimulation
  - diffHars
  - budgetStatus, redactHar
```

No dependencies. Captures are never persisted. Critical path uses `_initiator`
metadata when present and falls back to page-load timing otherwise.