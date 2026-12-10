# Prior art

- Netscope — desktop HAR viewer with sortable request table and waterfall. https://github.com/dru89/netscope
- HAR Viewer (web) — browser-based HAR inspection with filters and statistics. https://harviewer.com/about.html
- Orca HAR Viewer — DevTools-style network log with waterfall and redaction. https://github.com/Sergei-Popov/orca-har-viewer
- HAR Analyzer (flaviocopes) — summaries by domain, status, cache, transfer size, slow requests. https://flaviocopes.com/tools/har-analyzer
- lacspace-har — CLI HAR analyzer with totals, slowest/largest, first vs third party, cache/compression, issue flags, diff, budget, redaction. https://developer.lacspace.com/tools/har
- harlite — HAR to SQLite with analysis and HTML reports. https://crates.io/crates/harlite
- wiretrail — deterministic HAR CLI with storms, duplicates, retries, auth flows, slow calls, regression diff. https://crates.io/crates/wiretrail
- hargrep — Unix-style HAR querying. https://github.com/brunojm/hargrep
- har-analyzer.dev — local-first HAR analysis, k6/JMeter export. https://har-analyzer.dev/

Gaps targeted:
1. Most viewers are browse-only; HarScope adds cache optimization simulation from a recorded initiator graph.
2. Diff, budget, and sensitive-data scanning are often separate tools; HarScope keeps them in one workspace.
3. Critical-path attribution from `_initiator` metadata is not commonly exposed in lightweight offline tools.