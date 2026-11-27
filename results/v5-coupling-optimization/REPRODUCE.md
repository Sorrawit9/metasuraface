# V5 periodic MPG simulation

Each case uses a square 3.6 µm repeat containing 144 TiO₂ pillars, height 600 nm, at wavelength 460.7 nm and normal incidence. The ambient index is 1 and substrate index is 1.4642. The pillar index is 2.483. The output plane is the pillar and substrate interface. The external media are semi-infinite.

The MATLAB functions evaluate the vector Fourier modal problem with analytic Fourier coefficients for rotated rectangles. The circular basis retains orders satisfying `m²+n² ≤ M²`. A sampled auxiliary normal field supplies the in-plane permittivity correction. Its periodic Laplace problem is solved to the residual reported in each summary. This residual measures the solution on the chosen auxiliary grid. Compare the two grid spacings to assess sensitivity to sampling.

The output CSV files `s0` through `s3` contain Y, X, +45°, and the state `(1,i)/sqrt(2)`. The RCWA summary lists the first two in X, Y order. The JSON analysis uses Y, X order and gives the matrix that maps `[I,Q,U,V]` to power in `(0,+1),(+1,0),(0,−1),(−1,0)`. The sign convention for V is `2 Im(conj(Ex) Ey)`. The input power for each solver right-hand side is one. No energy residual is assigned to material absorption.

Use MATLAB R2025a to run `run_rcwa_v5` from `sim/rcwa/`. The wrapper finds the repository's `results/` folder from its own location and reads `results/v5-coupling-optimization/rcwa-job.json`. Copy the desired `*-job.json` to this name before starting. This folder contains the matched job definitions and model profiles. Use fresh case labels or a fresh result directory for new runs. The wrapper hashes the model and source, so changing either prevents unintentional reuse of a previous result.

In Node.js, from the repository root, run `node sim/analysis/analyze-v5-bases.cjs CASE`, where `CASE` is the CSV filename without `-s0.csv`. Then use `node sim/analysis/check-v5-convergence.cjs COARSE_CASE FINE_CASE harmonic` or replace `harmonic` with `auxiliary-grid` for matched harmonic orders and different auxiliary grids. The convergence check compares selected power, analyzer rows, condition number, and predicted Stokes response. The `fields.mat` files preserve mode-resolved complex fields; they are not stored in the repository.

The native COMSOL study for the original layout is a separate FEM comparison with mesh and absorbing-boundary sensitivity. Numerical tolerances used to rank these research layouts are distinct from an astronomical calibration specification.

Primary references are [SIMPol](https://doi.org/10.1126/sciadv.aee8035), [RCWA formulation and implementation](https://empossible.net/wp-content/uploads/2019/08/Lecture-7b-RCWA-Implementation.pdf), and [normal-vector Fourier factorization](https://doi.org/10.1364/OE.16.017295).
