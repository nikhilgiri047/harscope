# Design

Network-observatory metaphor: a dark, green/cyan-accented interface with a timing
waterfall as the central instrument. Each request is a stacked bar of HAR timing
phases (DNS, connect, TLS, send, wait/TTFB, receive).

Themes: dark default and light. Motion 180-320ms, staggered stat cards. Reduced
motion disables animation. 360px responsive, no horizontal overflow.

Interactions: filter by text/type, click bar to inspect, toggle cache targets,
simulate caching, compare captures, budget check, keyboard shortcuts.