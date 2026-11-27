const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { read, budget, orders, eigenSymmetric } = require('./v5-optics.cjs');
const { invert } = require('./mpg-math.cjs');

const dir = path.join(__dirname,'../../results/v5-coupling-optimization');
const pitch = 300, period = 3600, lambda = 460.7, silica = 1.4642;
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const mul = (a, b) => a.map(row => b[0].map((_, j) => dot(row, b.map(r => r[j]))));
const pct = value => (100 * value).toFixed(3) + '%';
const json = name => JSON.parse(fs.readFileSync(path.join(dir, name + '.json'), 'utf8'));

function caseAudit(name) {
  const meta = json(name + '-summary');
  const saved = json(name + '-analysis');
  const budgets = [0, 1, 2, 3].map(index => budget(read(path.join(dir, `${name}-s${index}.csv`)),
    [[0, 0], [0, 0]], period));
  const channelPower = (input, order) => budgets[input].transmittedModes.find(mode =>
    mode.order.every((v, i) => v === order[i])).power;
  // Independent instrument extraction from four intensity-only illuminations.
  const stokesRow = ([y, x, diagonal, circular]) => {
    const unpolarized = (x + y) / 2;
    return [unpolarized, (x - y) / 2, diagonal - unpolarized, circular - unpolarized];
  };
  const matrix = orders.map(order => stokesRow(budgets.map((_, i) => channelPower(i, order))));
  const aggregateRows = Object.fromEntries(['selectedFour', 'zero', 'otherTransmission', 'reflection'].map(key =>
    [key, stokesRow(budgets.map(b => b[key]))]));
  const maxMatrixDiff = Math.max(...matrix.flatMap((row, i) =>
    row.map((v, j) => Math.abs(v - saved.instrument.matrix[i][j]))));
  assert(maxMatrixDiff < 1e-9, 'Independent intensity matrix check failed');
  for (const [i, q, u, v] of matrix) assert(i >= Math.hypot(q, u, v) - 1e-10);
  const allPowerDiff = Math.max(...budgets.flatMap(({ transmission, reflection }, i) => {
    const native = [1, 0, 2, 3][i];
    return [Math.abs(transmission - meta.transmission[native]), Math.abs(reflection - meta.reflection[native])];
  }));
  assert(allPowerDiff < 1e-10, 'Mode export differs from native MATLAB power');

  const averages = {};
  for (const key of ['selectedFour', 'zero', 'otherTransmission', 'reflection', 'closure']) {
    averages[key] = (budgets[0][key] + budgets[1][key]) / 2;
  }
  let outsideEscapeCone = 0, directAirFour = 0, directAirOther = 0;
  for (const input of budgets.slice(0, 2)) for (const mode of input.transmittedModes) {
    const [m, n] = mode.order;
    const rho = Math.hypot(m, n), kTransverse = lambda * rho / period;
    if (kTransverse >= 1) { outsideEscapeCone += mode.power / 2; continue; }
    const unit = rho === 0 ? [1, 0] : [m / rho, n / rho];
    const [ex, ey] = mode.field;
    const parallel = ex.map((v, i) => v * unit[0] + ey[i] * unit[1]);
    const perpendicular = ex.map((v, i) => -v * unit[1] + ey[i] * unit[0]);
    const cGlass = Math.sqrt(1 - (kTransverse / silica) ** 2);
    const cAir = Math.sqrt(1 - kTransverse ** 2);
    const te = silica * cGlass, tm = silica / cGlass;
    const coupling = (a, b) => 4 * a * b / (a + b) ** 2;
    const exiting = te * dot(perpendicular, perpendicular) * coupling(te, cAir)
      + tm * dot(parallel, parallel) * coupling(tm, 1 / cAir);
    if (Math.abs(m) + Math.abs(n) === 1) directAirFour += exiting / 2;
    else if (rho > 0) directAirOther += exiting / 2;
  }
  const returned = mul(invert(matrix), matrix);
  assert(returned.every((r, i) => r.every((v, j) => Math.abs(v - Number(i === j)) < 1e-12)));
  return { name, harmonicCount: meta.harmonicCount, averages, matrix, aggregateRows, maxMatrixDiff, allPowerDiff,
    maxEnergyResidual: Math.max(...budgets.map(b => Math.abs(b.closureError))),
    condition: saved.instrument.condition2, outsideEscapeCone, directAirFour, directAirOther };
}

const root = 'rcwa-c5-';
const names = ['baseline-p300', 'bias-xp05-yp10'];
const highest = process.argv[2] || '37';
// Every harmonic level up to the requested one for which both designs have saved results.
const levels = [...new Set(fs.readdirSync(dir).map(f => f.match(/^rcwa-c5-baseline-p300-m(\d+)-summary\.json$/)?.[1]).filter(Boolean).map(Number))]
  .filter(M => M <= Number(highest) && names.every(name => fs.existsSync(path.join(dir, `${root}${name}-m${M}-analysis.json`)))).sort((a, b) => a - b);
assert(levels.includes(Number(highest)) && levels.length >= 2, 'Need analysed results at the requested and at least one lower M');
const cases = levels.flatMap(M => names.map(name => caseAudit(`${root}${name}-m${M}`)));
const baseline = json('c5-baseline-p300-proposal');
const revised = json('c5-bias-xp05-yp10-proposal');
const dims = fs.readFileSync(path.join(dir, 'V5-pillar-dimensions.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
assert.equal(dims.length, 144);
assert.equal(revised.sites.length, dims.length);
for (const [i, site] of revised.sites.entries()) {
  const old = baseline.sites[i];
  assert.equal(site.xNm, (i % 12 + 0.5) * pitch);
  assert.equal(site.yNm, (Math.floor(i / 12) + 0.5) * pitch);
  const [long, short] = [old.dxNm + 5, old.dyNm + 10].sort((a, b) => b - a);
  assert.equal(site.dxNm, long);
  assert.equal(site.dyNm, short);
  assert.equal(site.heightNm, 600);
  const expectedTheta = long === short ? 0 : (old.thetaDeg + (old.dxNm + 5 < old.dyNm + 10 ? 90 : 0)) % 180;
  assert(Math.abs(site.thetaDeg - expectedTheta) < 1e-10);
  assert.deepEqual(dims[i].split(',').map(Number),
    ['site','column','row','xNm','yNm','dxNm','dyNm','heightNm','thetaDeg'].map(k => site[k]));
}
const geometry = json('c5-bias-xp05-yp10-geometry-checks');
assert(geometry.collisionCheck && geometry.minimumPolygonGapNm > 40 && geometry.gdsBoundaries === 144);
const gds = fs.readFileSync(path.join(__dirname,'../../layout','c5-bias-xp05-yp10-RESEARCH.gds'));
let isBoundary = false, polygons = 0;
for (let offset = 0; offset < gds.length;) {
  const size = gds.readUInt16BE(offset), record = gds[offset + 2];
  assert(size >= 4 && offset + size <= gds.length);
  if (record === 8) isBoundary = true;
  if (record === 17) isBoundary = false;
  if (record === 16 && isBoundary) {
    assert.equal(size, 44);
    const s = revised.sites[polygons++], t = s.thetaDeg * Math.PI / 180;
    for (const [i, fraction] of [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].entries()) {
      const u = fraction[0] * s.dxNm / 2, v = fraction[1] * s.dyNm / 2;
      const x = s.xNm + u * Math.cos(t) - v * Math.sin(t);
      const y = s.yNm + u * Math.sin(t) + v * Math.cos(t);
      assert.equal(gds.readInt32BE(offset + 4 + 8 * i), Math.round(10 * x));
      assert.equal(gds.readInt32BE(offset + 8 + 8 * i), Math.round(10 * y));
    }
  }
  offset += size;
}
assert.equal(polygons, 144);
function calibrationDrift(before, after) {
  // Apply a lower-resolution calibration to data from a higher-resolution model.
  const transfer = mul(invert(before.matrix), after.matrix);
  const unpolarized = transfer.slice(1).map(row => row[0] / transfer[0][0]);
  return { coarse: before.name, fine: after.name, unpolarizedRecoveredQUV: unpolarized,
    maxFalsePolarizationComponent: Math.max(...unpolarized.map(Math.abs)) };
}
const calibrationChecks = names.flatMap(name => {
  const series = cases.filter(c => c.name.startsWith(root + name + '-m'));
  return series.slice(1).map((c, i) => calibrationDrift(series[i], c));
});
const polarizationRanges = [];
function shotNoise(matrix, inverse, stokes) {
  const counts = matrix.map(row => dot(row, stokes));
  const derivative = inverse.slice(1).map((row, i) => row.map((v, j) => v - stokes[i + 1] * inverse[0][j]));
  const covariance = derivative.map(row => derivative.map(other => dot(row, other.map((v, k) => v * counts[k]))));
  return eigenSymmetric(covariance).at(-1);
}
function testWeakPolarization(original, revised) {
  const a = invert(original), b = invert(revised);
  const ratios = [];
  for (const degree of [0, 0.01, 0.03, 0.05]) {
    for (let i = 0; i < 600; i++) {
      const z = 1 - 2 * (i + 0.5) / 600;
      const angle = i * Math.PI * (3 - Math.sqrt(5));
      const r = Math.sqrt(1 - z * z);
      const state = [1, degree * r * Math.cos(angle), degree * r * Math.sin(angle), degree * z];
      ratios.push(shotNoise(revised, b, state) / shotNoise(original, a, state));
    }
  }
  return { checkedStates: ratios.length, sampledDegreesOfPolarization: [0, 0.01, 0.03, 0.05],
    ratioRange: [Math.min(...ratios), Math.max(...ratios)],
    unpolarizedRatio: ratios[0], assumption: 'Ideal Poisson counts, exact calibration, same incident photon count.' };
}
for (let i = 0; i < cases.length; i += 2) {
  const a = cases[i], b = cases[i + 1];
  const ranges = Object.fromEntries(Object.keys(a.aggregateRows).map(key => {
    const delta = b.aggregateRows[key].map((value, j) => value - a.aggregateRows[key][j]);
    const span = Math.hypot(...delta.slice(1));
    return [key, { minimum: delta[0] - span, maximum: delta[0] + span, unpolarized: delta[0] }];
  }));
  polarizationRanges.push({ original: a.name, revised: b.name, ranges,
    weakPolarizationShotNoise: testWeakPolarization(a.matrix, b.matrix) });
}
const result = { cases, calibrationChecks, polarizationRanges, geometry, gdsPolygonsComparedToSource: polygons,
  escapeConeNote: 'Single ideal planar silica-air interface. Excludes return propagation and multiple reflection.' };
fs.writeFileSync(path.join(dir, `v5-detailed-audit-m${highest}.json`), JSON.stringify(result, null, 2));
for (const c of cases) console.log(c.name, `η4=${pct(c.averages.selectedFour)}`,
  `zero=${pct(c.averages.zero)}`, `outsideEscapeCone=${pct(c.outsideEscapeCone)}`,
  `airFour=${pct(c.directAirFour)}`, `airOther=${pct(c.directAirOther)}`);
for (const c of calibrationChecks) console.log(c.coarse, '→', c.fine,
  'maximum numerical false Q/U/V for unpolarized input', pct(c.maxFalsePolarizationComponent));
