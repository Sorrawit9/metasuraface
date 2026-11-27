const assert=require('assert'),{calibratedFields,localFields}=require('./v5-surrogate.cjs'),base=require('../../results/v3-fem-300nm/finalized-result.json');
const baseline=localFields(base.sites,base.library),mock=baseline.map((f,o)=>f.map((z,k)=>[.7*z[0]+.01*(o+1),.7*z[1]-.02*(k+1)]));
assert.deepEqual(calibratedFields(base.sites,base.sites,base.library,mock),mock);
const changed=base.sites.map(s=>({...s}));changed[0].thetaDeg+=5;
const pred=calibratedFields(changed,base.sites,base.library,mock),direct=localFields(changed,base.library);
for(let o=0;o<5;o++)for(let k=0;k<4;k++)for(let j=0;j<2;j++)assert(Math.abs(pred[o][k][j]-(mock[o][k][j]+direct[o][k][j]-baseline[o][k][j]))<1e-14);
console.log('Full-field correction reproduces baseline exactly; local perturbation identity verified');
