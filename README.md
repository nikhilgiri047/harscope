# HarScope

Offline HTTP Archive (HAR) analyzer.

One Node process. Zero npm dependencies. Zero network calls.

## What it does

Parse a `.har` export, inspect a phase-by-phase timing waterfall, find slow and heavy requests, detect duplicates and sensitive headers, compare captures, check budgets, and simulate caching.

## Visual proof

![HarScope dashboard](docs/screenshots/overview.png)

## Quick start

```bash
cd harscope
npm test           # 13 tests, node --test
npm run lint       # syntax check
npm start          # http://127.0.0.1:8160
```

## Key features

- Parse `.har` files, including demo captures
- Waterfall with blocked / DNS / connect / SSL / send / wait / receive / cache-hit phases
- Summary cards: requests, transfer size, content size, saved by compression, domains, errors, cache hits, page load
- Slowest requests and largest requests rankings
- Sensitive header and data scan (auth headers, cookies, tokens)
- Duplicate request detection
- Capture diff between two HAR files
- Budget checks for bytes and milliseconds
- Cache simulation with selectable cache targets
- Light and dark themes, keyboard shortcuts, 360px layout, strict CSP

## Why it matters

Offline HAR viewers visualize timings; HarScope estimates the effect of a cache scenario before you change a header.

## License

MIT
