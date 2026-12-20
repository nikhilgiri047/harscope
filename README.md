# harscope

> **Most HAR tools show you a waterfall. HarScope shows you what changed.**

Offline HTTP Archive (HAR) analyzer: waterfall, timing phases, cache simulation, diff, sensitive-data scan, and critical-path attribution. Zero dependencies. Runs entirely offline.

**Who it's for:** web performance engineers analyzing HAR captures, front-end teams checking cache and transfer budgets, and security reviewers scanning captures for leaked tokens.

<p align="center">
  <a href="https://github.com/nikhilgiri047/harscope/actions/workflows/ci.yml"><img src="https://github.com/nikhilgiri047/harscope/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/nikhilgiri047/harscope/releases"><img src="https://img.shields.io/github/v/release/nikhilgiri047/harscope?color=7c3aed&label=release" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/runtime-Node.js%2018%2B-339933?logo=node.js&logoColor=white" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/dependencies-zero-0ea5e9" alt="Zero dependencies" />
</p>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="HarScope dashboard: waterfall, timing phases, and cache simulation" width="100%" />
</p>

### The 6 analysis features

Analyze your HAR file and receive:

- **Waterfall** — blocked, DNS, connect, SSL, send, wait, receive, and cache-hit phases
- **Cache simulation** — potential savings from cache headers
- **Sensitive-data scan** — auth headers, cookies, and tokens
- **Diff** — compare two captures
- **Critical-path attribution** — find the slowest request chain
- **Duplicate detection** — find repeated requests

### What you'll get

Analyze your HAR capture and receive:

- **Waterfall view** — blocked, DNS, connect, SSL, send, wait, receive, cache-hit phases
- **Summary cards** — requests, transfer size, content size, compression savings, domains, errors, cache hits
- **Slowest and largest request rankings**
- **Sensitive header and data scan** — auth headers, cookies, and tokens
- **Duplicate request detection**
- **Capture diff** — compare two HAR files
- **Critical-path attribution**
- **Cache simulation**
- **Light and dark themes** and strict CSP

## Contents

- [Why harscope?](#why-harscope)
- [Key features](#key-features)
- [Quick start](#quick-start)
- [Example output](#example-output)
- [The 6 analysis features](#the-6-analysis-features)
- [How it works](#how-it-works)
- [API](#api)
- [Dashboard](#dashboard)
- [Limitations](#limitations)
- [Documentation](#documentation)
- [FAQ](#faq)
- [Getting help](#getting-help)
- [Contributing](#contributing)
- [License](#license)
- [Roadmap](#roadmap)

## Why harscope?

Browser DevTools shows one HAR at a time and forgets it when you close the tab. HarScope parses HAR files offline, breaks requests into timing phases, simulates cache savings, finds sensitive headers, and compares two captures to show what changed.

| | HarScope | Typical alternative |
| --- | :---: | :---: |
| Offline HAR analysis with cache simulation | Yes | DevTools only |
| Sensitive-data scan of captures | Yes | No |
| Diff two captures | Yes | Manual |
| Critical-path attribution | Yes | Visual only |

## Key features

- Parse .har files, including demo captures
- Waterfall with blocked, DNS, connect, SSL, send, wait, receive, and cache-hit phases
- Summary cards: requests, transfer size, content size, compression savings, domains, errors, cache hits
- Slowest and largest request rankings
- Sensitive header and data scan for auth headers, cookies, and tokens
- Duplicate request detection and capture diff between two HAR files
- Critical-path attribution and cache simulation
- Light and dark themes, strict CSP

## Quick start

**Requirements:** Node.js 18+. Zero runtime dependencies.

1. Install:

   ```bash
   npm install
   ```

2. Start the dashboard:

   ```bash
   npm start
   ```

   A local dashboard opens on port 8160 with a waterfall view of HAR requests.

3. Serve from CLI:

   ```bash
   node src/cli.js serve --port 8160
   ```

## Example output

```
HarScope v1.0.0
File: capture.har (47 requests, 3 domains)

Summary:
  Requests: 47
  Transfer size: 2.3 MB
  Content size: 5.1 MB
  Compression savings: 55%
  Domains: 3
  Errors: 2
  Cache hits: 18

Waterfall (top 5 by duration):
  1. GET /api/data — 1,240ms (wait: 1,100ms)
  2. GET /images/hero.jpg — 890ms (receive: 720ms)
  3. GET /app.js — 340ms (DNS: 45ms, connect: 80ms, SSL: 120ms)
  4. GET /styles.css — 280ms
  5. GET /favicon.ico — 120ms

Sensitive data:
  ⚠️  Authorization header in request #3
  ⚠️  Cookie header in request #7

Cache simulation:
  Potential savings: 1.2 MB (52% of transfer)
  Cacheable requests: 23
```

## The 6 analysis features

**Waterfall** — blocked, DNS, connect, SSL, send, wait, receive, and cache-hit phases. See exactly where time is spent per request.

**Cache simulation** — potential savings from cache headers. Shows how much bandwidth you could save with proper caching.

**Sensitive-data scan** — auth headers, cookies, and tokens. Flags potential security leaks in captures.

**Diff** — compare two captures. See what changed between two HAR files.

**Critical-path attribution** — find the slowest request chain. Identifies which requests block the page load.

**Duplicate detection** — find repeated requests. Identifies redundant network calls.

## How it works

The analysis is deterministic and explainable. Core building blocks:

- HAR timing phase decomposition
- Cache simulation and transfer savings
- Critical-path attribution
- Sensitive-data pattern matching

Every result is computed locally. No cloud calls, no telemetry, no hidden heuristics.

## API

```js
import { analyze, getWaterfall, getCacheSimulation, getSensitiveData } from 'harscope';

const result = analyze('capture.har');
console.log(result.requests, result.transferSize, result.domains);

const waterfall = getWaterfall(result);
console.log(waterfall.phases, waterfall.slowest);

const cache = getCacheSimulation(result);
console.log(cache.savings, cache.cacheableRequests);

const sensitive = getSensitiveData(result);
console.log(sensitive.headers, sensitive.cookies, sensitive.tokens);
```

Advanced helpers are available on the same instance: `getSummary, getDiff, getDuplicates, getCriticalPath`.

## Dashboard

The local dashboard (`ui/dashboard.html`) shows the waterfall view, timing phases, and cache simulation. It supports light and dark themes. It runs fully offline: no CDNs, no network calls.

## Limitations

- Input must be a HAR (HTTP Archive) file.
- Cache simulation uses heuristic rules; actual browser caching may differ.
- Sensitive-data scan uses pattern matching; false positives are possible.
- The dashboard shows sample data; load your own HAR file to see real numbers.

## Documentation

- [`docs/`](docs/) — architecture, API, and benchmarks (API.md, ARCHITECTURE.md, BENCHMARKS.md, DESIGN.md)
- [PRIOR_ART.md](PRIOR_ART.md) — prior art and where this project adds value
- [SECURITY.md](SECURITY.md) — how to report a vulnerability
- [CONTRIBUTING.md](CONTRIBUTING.md) — development setup and pull request rules
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards

## FAQ

**Does it run in a browser?** The dashboard is plain HTML/CSS/JS and works offline. The harscope engine runs on Node.js.

**Can I use it in CI?** Yes. Call the API functions in a Node script and fail the build on performance regressions.

**Does it send data anywhere?** No. All computation runs on your machine.

**Why not just use Chrome DevTools?** DevTools shows one HAR at a time and forgets it. HarScope analyzes offline and compares captures.

## Getting help

- Open an [issue](https://github.com/nikhilgiri047/harscope/issues) for bugs or feature requests.
- Start a [discussion](https://github.com/nikhilgiri047/harscope/discussions) for questions.
- See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the test suite, and keep changes focused.

```bash
npm install
npm test
```

## License

MIT &copy; [nikhilgiri047](https://github.com/nikhilgiri047/harscope). See [LICENSE](LICENSE). This project is free to use, modify, and distribute.

## Roadmap

- [ ] GitHub Action for CI performance checking
- [ ] More HAR features (WebSocket, Server-Sent Events)
- [ ] VS Code extension with inline analysis
- [ ] More sensitive-data patterns

## Star this repo

If harscope helps you analyze HAR captures, please star the repo. It helps others discover the project.

## Star history

<p align="center">
  <a href="https://star-history.com/#nikhilgiri047/harscope&Date"><img src="https://api.star-history.com/svg?repos=nikhilgiri047/harscope&type=Date" alt="Star history chart" width="600" /></a>
</p>
