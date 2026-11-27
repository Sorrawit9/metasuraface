# MPG metasurface: four-channel full-Stokes polarization grating at 460.7 nm

A TiO₂-on-silica metasurface polarization grating (MPG) that splits light into four diffraction orders,
(0,+1), (+1,0), (0,−1) and (−1,0). Each order analyses a different polarization state, so the four
intensities together give the full Stokes vector I, Q, U, V (the idea behind
[SIMPol](https://doi.org/10.1126/sciadv.aee8035)). One period is 12 × 12 = 144 rectangular pillars.

**Status:** design and simulation only. Nothing here has been fabricated or measured, and no layout is
approved for fabrication (the GDS files are labelled `RESEARCH`).

![How the polarization grating works](figures/mpg_how_it_works.png)

The four spots behind the grating each carry a different analyzer state; the 4 × 4 instrument matrix
turns the four measured powers back into I, Q, U, V. The closer the analyzer states are to a regular
tetrahedron on the Poincaré sphere, the less measurement noise is amplified.

![Original and V5 unit cells](figures/V5-metasurface-layout.png)

## Headline numbers (simulation, V5 RCWA at M = 45)

| item | value |
|---|---|
| wavelength / incidence | 460.7 nm, normal |
| pillars | TiO₂ (n = 2.483, k = 0 assumed), 600 nm tall, rectangular, pitch 300 nm |
| period / pillars per period | 3.6 × 3.6 µm / 144 |
| substrate | SiO₂ (n = 1.4642), semi-infinite in the model |
| light into the four target orders (unpolarized) | original 67.96 % · V5 64.77 % |
| zero order | original 0.63 % · V5 0.06 % |
| Stokes matrix condition number (lower is better, ideal √3 ≈ 1.73) | original 1.930 · V5 1.847 |
| shot-noise variance ratio V5 / original (worst direction, equal photons in) | 0.96–1.02 (a tie) |
| harmonic convergence M = 41 → 45 | passes every screening check for both layouts |
| narrowest gap (V5) | 56.9 nm between sites 71 and 72 (height : gap ≈ 10.5 : 1) |
| full array in the GDS | 276 × 276 periods, 993.6 µm square, 10,969,344 pillars |

**Conclusion so far:** V5 (every pillar +5 nm in x, +10 nm in y) loses 3.2 percentage points of
useful light and gains only a ~4 % lower condition number; shot noise is a tie. In this model the
original layout is the better choice. Details: [`docs/V5-AUDIT-TH.md`](docs/V5-AUDIT-TH.md) (Thai).

![Where the light goes](figures/mpg_light_budget.png)

![Convergence with harmonic order](figures/mpg_convergence.png)

The light loss of V5 is the same at every resolution; its condition-number and shot-noise advantages
shrink as the harmonic order M grows, and at M = 45 the shot-noise ratio straddles 1.
Figures are drawn by `python figures/mpg_figures.py 45` from `results/v5-coupling-optimization/v5-detailed-audit-m45.json`.

## Folders

```
docs/                       SPEC.md (requirements + every design decision), V5-AUDIT-TH.md (V5 audit, Thai)
figures/                    every figure, and the scripts that draw them
layout/                     GDS files: v2 candidate, v3 research layout, V5 baseline / bias / p280 variants
sim/analysis/               Node.js scripts: design, library fits, layout export, RCWA analysis, audit
sim/rcwa/                   MATLAB vector RCWA solver, V5 run wrapper and tests
sim/comsol/                 COMSOL 6.4 Java builders (unit cells, supercells, patches, PML, verification)
sim/tools/                  render-overview.ps1; legacy-packaging/ holds the old zip-bundle scripts
results/v1-seed/            phase map, seed geometry, preliminary geometry spec
results/v2-library-fit/     v2: pillar library fitted to the researchers' table, first COMSOL unit cells
results/v3-fem-300nm/       v3: fresh COMSOL library at p = 300 nm, 144-site design
results/v4-full-wave/       v4: full-pattern COMSOL checks of the v3 layout (2×2 patches, PML, whole cell)
results/v5-coupling-optimization/  V5: whole-cell RCWA results, layout variants, convergence checks
```

Run the Node scripts from the repository root, e.g. `node sim/analysis/audit-v5.cjs 45`: they locate
`results/`, `layout/`, `docs/` and `figures/` relative to their own folder. `sim/rcwa/run_rcwa_v5.m` also
finds `results/` from its own location. The COMSOL Java builders use the placeholder root
`C:/path/to/metasurface/results/`: set it to your checkout before running them. The scripts in
`sim/tools/legacy-packaging/` built the old zip bundles and do not run as-is in this layout.

## Solvers and scripts

| step | files |
|---|---|
| design target, phase map | `design-mpg.cjs`, `build-geometry-seed.cjs` → `results/v1-seed/`; `sim/tools/render-overview.ps1` → `figures/design-overview.png` |
| pillar library fit (v2, v3) | `fit-library.cjs`, `fit-fresh-library.cjs`, `optimize-fresh-discrete.cjs`, `finalize-candidate.cjs`, `publish-fresh-design.cjs` |
| COMSOL unit cells and supercells | `MpgUnitCell.java`, `MpgUnitRefine.java`, `MpgFreshLibrary.java`, `MpgSupercell.java`, `MpgSupercellV3.java`, `MpgRotationCheck.java` |
| v4 full-wave checks | `MpgPatch*.java`, `MpgPml.java`, `MpgSweptPml.java`, `MpgFull*.java`, `prepare-v4-patch.cjs`, `compare-v4-*.cjs`, `analyze-v4-pml.cjs`, `check-v4*.cjs`, `write-v4-report.cjs` |
| vector RCWA solver (MATLAB) | `mpg_rcwa.m`, `mpg_normal_projection.m`, `mpg_harmonic_frame.m`, `run_rcwa_v5.m`; tests `test_mpg_*.m`, `check_rcwa_unitcell.m` |
| V5 layout variants | `propose-v5-bias-grid.cjs`, `propose-v5-angle-trials.cjs`, `propose-v5-pitch.cjs`, `optimize-v5.cjs`, `v5-surrogate.cjs`, `export-v5-layout.cjs` |
| V5 analysis and audit | `analyze-v5-bases.cjs`, `analyze-v5-rcwa.cjs`, `rank-v5-rcwa.cjs`, `check-v5-*.cjs`, `report-v5-comparison.cjs`, `audit-v5.cjs`, `write-v5-audit.cjs` |
| shared maths | `mpg-math.cjs`, `v5-optics.cjs`, `modal-stokes.cjs`, `read-mat5.cjs` |
| figures | `figures/mpg_figures.py` (how it works, light budget, convergence), `figures/plot_metasurface.py`, `figures/plot_metasurface_th.py` (layout) |

The `.cjs` files live in `sim/analysis/`, the `.m` files in `sim/rcwa/`, the `.java` files in `sim/comsol/`.

Reproducing a V5 run: see [`results/v5-coupling-optimization/REPRODUCE.md`](results/v5-coupling-optimization/REPRODUCE.md).
In short, copy a `*-job.json` to `results/v5-coupling-optimization/rcwa-job.json`, run `run_rcwa_v5` from
`sim/rcwa/` in MATLAB (R2025a; M = 45 took 22–24 min per layout on 8 threads, matrix size 12,722), then
from the repository root:

```
node sim/analysis/analyze-v5-bases.cjs <case>
node sim/analysis/check-v5-convergence.cjs <coarse> <fine> harmonic
node sim/analysis/audit-v5.cjs <M>
node sim/analysis/write-v5-audit.cjs <M>
```

`run_rcwa_v5.m` hashes the solver sources into each result; because moving it into this layout changed
its text, re-running an existing case label stops with a signature mismatch. Use a new case label.
The figures: `python figures/plot_metasurface_th.py results/v5-coupling-optimization figures/V5-metasurface-layout-TH.png`.

Node.js for the `.cjs` scripts, MATLAB for the RCWA, COMSOL Multiphysics 6.4 with its Java API for the
FEM models, Python 3 with numpy and matplotlib for the figures.

## Not in this repository

- COMSOL `.mph` models (20–214 MB each): rebuild them with the Java builders.
- RCWA field dumps `*-fields.mat`: written by `run_rcwa_v5.m`, not read by any analysis script.
- The researchers' reference library and code used as the v2 starting point (third-party, GPL).

## Documents

- [`docs/SPEC.md`](docs/SPEC.md): requirements and every design decision, v2 to V5, with the numbers behind them
- [`docs/V5-AUDIT-TH.md`](docs/V5-AUDIT-TH.md): detailed V5 audit, M = 33–45 trend, caveats (Thai)
- `results/v3-fem-300nm/START-HERE-TH.txt`, `results/v4-full-wave/START-HERE-TH-V4.txt`, `results/v5-coupling-optimization/START-HERE-TH-V5.md`: per-version notes (Thai)

## Next

Confirm the V5 verdict with a second auxiliary grid or M = 49, check that the chosen layout's narrowest gap
and 600 nm height can be fabricated in TiO₂, and plan calibration of the 4 × 4 matrix on a real device.
