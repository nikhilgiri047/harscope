# Benchmarks

Machine: Windows 11, Node.js v22.23.2, local dev machine.

Command: `node scripts/benchmark.js`

Result: 1000 analyses of the 10-request demo HAR, including normalization,
aggregation, critical-path attribution, and cache simulation: **123.145 ms total**,
**0.123 ms per capture**. No network, no dependencies.