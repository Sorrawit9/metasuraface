# MPG metasurface: requirements and design decisions

All numbers are from simulation. Nothing has been fabricated or measured. Material indices are
assumed (TiO₂ n = 2.483, SiO₂ n = 1.4642, k = 0), not measured on a deposited film.

## Requirements

| item | requirement |
|---|---|
| function | four-channel full-Stokes analyzer: four diffraction orders, each a different analyzer state, together giving I, Q, U, V |
| analyzer states | close to a tetrahedron on the Poincaré sphere (best-conditioned 4 × 4 matrix, condition number √3 ≈ 1.73) |
| wavelength | 460.7 nm, normal incidence |
| structure | TiO₂ pillars of one common height on fused silica, air above |
| not a lens | the pattern is a grating; no focusing |

## Design history

| version | what changed | main result | folder |
|---|---|---|---|
| seed | phase map, rectangular seed pillars 200 × 100 nm, pitch 357.5 nm, period 4.29 µm | geometry only, not phase-matched | `results/v1-seed/` |
| v2 | library fitted to the researchers' table (460.2 nm, p 360 nm, 600 nm tall) | first COMSOL unit cells; table conditions differ from ours | `results/v2-library-fit/` |
| v3 | fresh COMSOL library at 460.7 nm, **pitch 300 nm**, 12 × 12 = 144 sites, 3.6 µm period | local-periodic surrogate: ~77 % into the four orders; research GDS | `results/v3-fem-300nm/` |
| v4 | full-pattern COMSOL checks of v3 | local surrogate fails: whole cell 47 % (Y input, rough mesh) vs 77 % predicted | `results/v4-full-wave/` |
| V5 | whole-cell vector RCWA; layout variants, incl. +5/+10 nm pillar bias | bias variant loses 3.2 pp of light for no noise gain; original kept | `results/v5-coupling-optimization/` |

## Decisions

### Pitch 300 nm instead of 360 nm (v3)

For a uniform pillar array, a pitch above λ/n of the glass lets pitch-level diffraction orders propagate
in the substrate. At 460.7 nm and n = 1.4642, λ/n ≈ 314.6 nm. 360 nm is above it, 300 nm is below, so
300 nm closes those extra orders at normal incidence while the 3.6 µm supercell orders still form.
Oblique incidence must be checked again.

### Nine pillar cross-sections, one height (v3)

The v3 layout uses nine cross-sections chosen from the fresh library (long side 105–225 nm, short side
90–150 nm), all 600 nm tall, each placed at its own angle. Square pillars take angle 0 to avoid duplicate
shapes. Narrowest edge-to-edge gap after CAD rounding: 64.38 nm. Tiling the supercell gives no collisions
across its edges. GDS database grid 0.1 nm (numerical resolution, not fabrication accuracy).

### The local-periodic surrogate is not enough (v4)

Each pillar was simulated alone in a periodic array; the full pattern was then predicted by combining those
local Jones matrices. Full-wave checks showed this breaks down where neighbours differ:

| test | local surrogate | full COMSOL |
|---|---|---|
| 2 × 2 identical pillars (control) | — | zero-order amplitude within 0.0015 of the library; R + T = 1.0000 |
| 2 × 2 strongly mixed neighbours (sites 122, 123, 134, 135), zero order | 0.29 % | 21.36 % (port) / 20.47 % (PML) |
| whole 144-pillar cell, Y input, four orders | 77.39 % | 47.21 % (rough mesh, single polarization, not converged) |

Decision: stop relying on the surrogate and simulate the whole cell with all pillars at once.

### Whole-cell RCWA as the comparison tool (V5)

Vector RCWA with exact Fourier coefficients of rotated rectangles, a circular harmonic set (m² + n² ≤ M²)
and normal-vector factorization on an auxiliary grid. X and Y inputs give the complex fields; the Stokes
matrix is built from them and checked against independent +45° and circular solves. Screening thresholds
between consecutive M: four-order power change ≤ 2 pp, normalized analyzer components ≤ 0.02, condition
number and shot-noise variance ≤ 5 %, energy closure within 2 %. These are engineering screening limits,
not an instrument calibration specification.

The refined COMSOL run of the original layout (mesh 160/80 nm) gives 62.18 % into the four orders with raw
energy closure ~95.3 %, against 68 % from RCWA. COMSOL is used to diagnose mesh and PML error; the V5
before/after comparison uses RCWA, which has exact outgoing half-space boundaries.

### V5 pillar bias rejected

V5 enlarges every pillar by +5 nm along its x axis and +10 nm along y (positions unchanged; some pillars
swap long/short labels and turn their reference axis by 90° to keep the same shape).

| M | condition original | condition V5 | shot-noise ratio V5/original | four-order light V5 − original |
|---:|---:|---:|---:|---:|
| 33 | 1.998 | 1.783 | 0.82–0.85 | −3.02 pp |
| 37 | 1.943 | 1.779 | 0.88–0.92 | −3.09 pp |
| 41 | 1.917 | 1.822 | 0.95–1.00 | −3.10 pp |
| 45 | 1.930 | 1.847 | 0.96–1.02 | −3.19 pp |

The light loss is stable at every M; the condition and noise advantages shrink with M and the noise ratio
straddles 1 at M = 45. M = 41 → 45 passes all screening checks for both layouts. Decision: keep the
original layout. Full audit in [`V5-AUDIT-TH.md`](V5-AUDIT-TH.md).

## Open items

| item | status |
|---|---|
| second check of the V5 verdict | auxiliary-grid change or M = 49 not yet run |
| measured TiO₂ film n, k and dispersion | not in the model |
| finite array (~1 mm), wavelength band, oblique incidence | not simulated |
| backside of the substrate (air interface, coating) | single-pass estimate only, in the audit |
| fabrication of 600 nm pillars with ~57–64 nm gaps | not checked with a process |
| calibration of the 4 × 4 matrix | must be measured on the real device |
