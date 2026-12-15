# Embervale authored coverage (report only)

The separate PR check instruments game.ts, main.ts and scene.ts before transpilation
and reports exact authored line and branch counters. It runs engine tests and shop regressions, deterministic entry tests for
both missing WebGL and ordinary gameplay, and a separate desktop Chromium
WebGL quest/forge/bank/shop/equipment scenario. The deterministic scene tests
use real Three.js scene objects and raycasting with a recording renderer
in place of the GPU. They check selection, ground movement, combat markers,
campfire and loot state, and resize and disposal behavior.
The browser scenario requires the actual rendering canvas and serves only a
temporary instrumented build via loopback. Neither scenario substitutes for
the other, and no saved coverage is used.

The existing independent PR browser suite, Pages workflow, app and root dependencies
are unchanged. This report does not assert mobile/cooking parity, GPU speed, or
enforce a coverage-percentage gate. The hosted run must establish the actual numbers.

With both locked npm trees already present, and Node 24.20.0, use
`npm run --prefix coverage-tools coverage`. For offline bundle/unit/fallback
verification only use `node coverage-tools/report.cjs --prepare-only`, which
exits before browser startup and deliberately does not print whole-app coverage.
