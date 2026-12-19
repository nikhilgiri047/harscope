# Prior Art and Gap Analysis: HarScope

HarScope sits next to established tools in this space. This page describes what common
alternatives cover and where HarScope adds value.

## Capability comparison

| Capability | HarScope | Typical alternative |
| --- | :---: | :---: |
| Offline HAR analysis with cache simulation | Yes | DevTools only |
| Sensitive-data scan of captures | Yes | No |
| Diff two captures | Yes | Manual |

## The gap this project closes

Browser DevTools shows one HAR at a time and forgets it when you close the tab. HarScope parses HAR files offline, breaks requests into timing phases, simulates cache savings, finds sensitive headers, and compares two captures to show what changed.

## What is intentionally out of scope

- No hosted service, user accounts, or cloud sync.
- No telemetry: all analysis runs locally on your machine.
- Input formats and languages are limited to those listed in the README.

## Status

This gap analysis is reviewed with each release. Comments and corrections are welcome in
[Discussions](https://github.com/nikhilgiri047/harscope/discussions).
