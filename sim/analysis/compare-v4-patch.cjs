const fs=require('fs'),path=require('path'),assert=require('assert'),{jones,add,scale,norm}=require('./mpg-math.cjs');
const dir=path.join(__dirname,'../../results/v4-full-wave'),r=JSON.parse(fs.readFileSync(path.join(__dirname,'../../results/v3-fem-300nm/finalized-result.json'),'utf8')),patch=JSON.parse(fs.readFileSync(path.join(dir,'patch-selection.json'),'utf8'));
let f=[[0,0],[0,0],[0,0]];for(const s of patch.sites){const c=jones(r.library[s.libraryIndex],s.thetaDeg*Math.PI/180);f=f.map((v,k)=>add(v,scale(c[k],.25)));}
const text=fs.readFileSync(path.join(dir,'patch-2x2-quadratic-S-results.txt'),'utf8');
const real=JSON.parse(text.match(/Real=(\[[\s\S]*?\])\nImag=/)[1]),imag=JSON.parse(text.match(/Imag=(\[[\s\S]*\])/)[1]);
assert.equal(real.length,6);const measured={Rtotal:real[0][0],Ttotal:real[1][0],energySum:real[2][0],zeroCoPower:real[3][0],zeroOrthPower:real[4][0],zeroCoAmplitude:[real[5][0],imag[5][0]]};
assert(Math.abs(measured.energySum-1)<1e-3);
const prediction={zeroCoAmplitude:f[2],zeroCoPower:norm(f[2]),zeroOrthPower:norm(f[1]),zeroTotalPower:norm(f[2])+norm(f[1])};
const comparison={kind:'Four-pillar mixed-neighbor periodic benchmark. Not the full 144-pillar device.',originalSites:patch.originalSites,input:'COMSOL default S polarization, global y up to sign',rigorousFEM:measured,localApproximation:prediction,absoluteCoAmplitudeDifference:Math.hypot(f[2][0]-measured.zeroCoAmplitude[0],f[2][1]-measured.zeroCoAmplitude[1]),absoluteZeroTotalPowerDifference:Math.abs(prediction.zeroTotalPower-measured.zeroCoPower-measured.zeroOrthPower),limitations:['Artificial 2x2 repetition changes neighbors across patch edges','Zero-order comparison only; says nothing directly about the four full-device diffraction channels','A mesh convergence check of this mixed-neighbor benchmark is still required']};
fs.writeFileSync(path.join(dir,'patch-comparison.json'),JSON.stringify(comparison,null,2));console.log(JSON.stringify(comparison,null,2));
