const assert=require('assert'),{fit}=require('./v5-incident.cjs'),{mul,add,polar}=require('./mpg-math.cjs');
const z=[750,800,850,900,950,1000,1050],q=2*Math.PI/460.7,down=[.7,.3],up=[-.1,.2],samples=z.map(v=>add(mul(down,polar(1,q*v)),mul(up,polar(1,-q*v)))),r=fit(z,samples,q);
for(let k=0;k<2;k++){assert(Math.abs(r.down[k]-down[k])<1e-12);assert(Math.abs(r.up[k]-up[k])<1e-12);}assert(r.rmsError<1e-12);console.log('Seven-plane complex least-squares incident/reflected field fit recovers exact waves');
