const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const results = require('../../results/v5-coupling-optimization/v5-matched-comparison.json');
const matrices = results.map(({ matrix }) => ({ matrix }));
const template = fs.readFileSync(path.join(__dirname, 'mpg-v5-visual-template.html'), 'utf8');
const content = template.replace('__MPG_MATCHED_MATRICES__', JSON.stringify(matrices));
const code = content.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
for (const width of [320, 736]) {
  let change;
  const input = { value: '0', addEventListener: (_, listener) => { change = listener; } };
  const svg = { setAttribute() {} };
  const total = {};
  const nodes = { select: input, '.mpg-v5-spots': svg, '[data-total]': total,
    '[data-matrices]': { textContent: JSON.stringify(matrices) } };
  const root = { querySelector: key => nodes[key], getBoundingClientRect: () => ({ width }) };
  vm.runInNewContext(code, { document: { getElementById: () => root }, ResizeObserver: class { observe() {} } });
  for (let state = 0; state < 5; state++) {
    input.value = String(state);
    change();
    assert.equal(svg.innerHTML.match(/<circle /g).length, 8);
    assert(!svg.innerHTML.includes('NaN'));
    assert.match(total.textContent, /\d+\.\d%.*\d+\.\d%/);
  }
}
fs.writeFileSync(process.argv[2], content);
console.log('Five input states update eight spots and totals at both test widths.');
