# HarScope

Offline HTTP Archive (HAR) analyzer. Built for front-end and performance engineers who need to analyze network requests and estimate cache impact.

![HarScope dashboard](docs/screenshots/overview.png)

## Quick start

```bash
cd harscope
npm test           # 13 tests, node --test
npm run lint       # syntax check
npm start          # http://127.0.0.1:8160
```

Expected: a local dashboard opens with a waterfall view of HAR requests.

## Why it exists

Offline HAR viewers visualize timings. HarScope estimates the effect of a cache scenario before you change a header — showing slowest requests, sensitive headers, and budget compliance.

## Who it's for

- Front-end engineers debugging network performance
- Performance engineers optimizing page load
- Security teams scanning for sensitive headers in captures
- Teams comparing captures before and after optimization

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

## Badges

![tests](https://img.shields.io/badge/tests-13%20passing-brightgreen)
![runtime deps](https://img.shields.io/badge/runtime%20deps-0-blue)
![network](https://img.shields.io/badge/network-offline-lightgrey)
![license](https://img.shields.io/badge/license-MIT-green)

## Documentation

- `docs/` — HAR format guide, waterfall phases, budget method

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

See [SECURITY.md](SECURITY.md).


## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=nikhilgiri047/harscope&type=Date)](https://star-history.com/#nikhilgiri047/harscope&Date)

## License

MIT