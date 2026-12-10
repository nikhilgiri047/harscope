# HarScope

Offline HTTP Archive (HAR) analyzer. Parse a `.har` export, inspect a timing
waterfall by phase, find slow and heavy requests, detect duplicates and sensitive
headers, compare two captures, check budgets, and simulate the impact of caching
selected requests on critical path and page load. One Node process, zero network,
zero runtime dependencies.

## World-first capability

**Cache optimization simulation from recorded initiator relationships.** Select
requests (or all cacheable ones) and HarScope recomputes the critical path and
estimated page load with those requests treated as cache hits, reporting saved
milliseconds and bytes. Comparable offline viewers visualize timings but do not
estimate this cache scenario. See `docs/PRIOR_ART.md`.

## State of the art

HAR analysis is split between browser-style viewers (Netscope, Orca, harviewer),
CLI analyzers (lacspace-har, wiretrail, hargrep, harlite), and local-first web
tools (har-analyzer.dev). They cover waterfalls, summaries, diff, budgets, and
redaction. HarScope differs by combining interactive phase waterfall, sensitive-data
scan, duplicate detection, diff, budget, and cache simulation in one offline
workspace, with critical-path attribution from `_initiator` metadata.

## Run

```bash
npm start    # http://127.0.0.1:8160
```

Or `docker compose up`.