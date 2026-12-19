<div align="center">
  <img src="docs/banner.svg" alt="HarScope banner" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/nikhilgiri047/harscope/actions/workflows/ci.yml"><img src="https://github.com/nikhilgiri047/harscope/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/nikhilgiri047/harscope/releases"><img src="https://img.shields.io/github/v/release/nikhilgiri047/harscope?color=7c3aed&label=release" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/runtime-Node.js%2018%2B-339933?logo=node.js&logoColor=white" alt="Node.js 18+" />
  <a href="https://github.com/nikhilgiri047/harscope/stargazers"><img src="https://img.shields.io/github/stars/nikhilgiri047/harscope?style=social" alt="GitHub stars" /></a>
</p>

<h3 align="center">Read HAR files like a performance engineer: waterfall, cache, and critical path.</h3>

<p align="center">Offline HTTP Archive (HAR) analyzer: waterfall, timing phases, cache simulation, diff, sensitive-data scan, and critical-path attribution.</p>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> &middot;
  <a href="#key-features"><strong>Features</strong></a> &middot;
  <a href="#how-it-works"><strong>How it works</strong></a> &middot;
  <a href="https://github.com/nikhilgiri047/harscope/discussions"><strong>Discussions</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="HarScope dashboard" width="100%" />
</p>

## Why HarScope?

Browser DevTools shows one HAR at a time and forgets it when you close the tab. HarScope parses HAR files offline, breaks requests into timing phases, simulates cache savings, finds sensitive headers, and compares two captures to show what changed.

| | HarScope | Typical alternative |
| --- | :---: | :---: |
| Offline HAR analysis with cache simulation | Yes | DevTools only |
| Sensitive-data scan of captures | Yes | No |
| Diff two captures | Yes | Manual |

## Who it's for

- Web performance engineers analyzing HAR captures
- Front-end teams checking cache and transfer budgets
- Security reviewers scanning captures for leaked tokens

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

```bash
npm install
npm test
npm start
```

A local dashboard opens on port 8160 with a waterfall view of HAR requests.

## Usage

```bash
node src/cli.js serve --port 8160
npm run lint
```

## How it works

The analysis is deterministic and explainable. Core building blocks:

- HAR timing phase decomposition
- Cache simulation and transfer savings
- Critical-path attribution

Every result is computed locally. No cloud calls, no telemetry, no hidden heuristics.

## Documentation

- [`docs/`](docs/) — architecture, API, and benchmarks (API.md, ARCHITECTURE.md, BENCHMARKS.md, DESIGN.md)
- [PRIOR_ART.md](PRIOR_ART.md) — prior art and where this project adds value
- [SECURITY.md](SECURITY.md) — how to report a vulnerability
- [CONTRIBUTING.md](CONTRIBUTING.md) — development setup and pull request rules
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the test suite, and keep changes focused.

## License

MIT &copy; [nikhilgiri047](https://github.com/nikhilgiri047/harscope). See [LICENSE](LICENSE).
