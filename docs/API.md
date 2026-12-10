# API

- `GET /api/health` -> `{ status, version }`
- `GET /api/demo` -> `{ stats }`
- `POST /api/analyze` body `{ text }` or `{ stats }` -> normalized HAR snapshot
- `POST /api/diff` body `{ baseText|baseStats, currentText|currentStats }` -> diff
- `POST /api/cache-sim` body `{ stats|text, targets }` -> cache simulation (`targets` may be array of ids or `"all-cacheable"`)
- `POST /api/budget` body `{ stats|text, budget: { bytes, ms } }` -> budget status
- `POST /api/redact` body `{ stats|text }` -> redacted snapshot copy