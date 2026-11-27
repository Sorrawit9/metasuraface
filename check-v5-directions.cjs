const assert=require('assert'),{split}=require('./v5-directions.cjs'),{mul,polar,add}=require('./mpg-math.cjs');
for(const q of [.0001,.005,.02])for(const d of [70,100]){
 const down=[.4,-.2],up=[-.1,.3],e0=add(down,up),e1=add(mul(down,polar(1,q*d)),mul(up,polar(1,-q*d))),r=split(e0,e1,q,d);
 for(let k=0;k<2;k++){assert(Math.abs(r.down[k]-down[k])<1e-12);assert(Math.abs(r.up[k]-up[k])<1e-12);}
}
console.log('Two-plane direction separation recovers known counterpropagating complex fields');
