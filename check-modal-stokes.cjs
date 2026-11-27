const assert=require('assert'),{analyzer}=require('./modal-stokes.cjs'),{mul,add,norm,conj,scale}=require('./mpg-math.cjs');
let seed=84911;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};let maxError=0;
for(const[m,n]of[[0,0],[0,1],[1,0],[-2,1]])for(let t=0;t<100;t++){
 const x=[[random()*.3,random()*.3],[random()*.3,random()*.3]],y=[[random()*.3,random()*.3],[random()*.3,random()*.3]],r=analyzer(x,y,m,n,3600);
 let ex=[random()-.5,random()-.5],ey=[random()-.5,random()-.5];const p=norm(ex)+norm(ey);ex=scale(ex,1/Math.sqrt(p));ey=scale(ey,1/Math.sqrt(p));const cross=mul(conj(ex),ey),s=[1,norm(ex)-norm(ey),2*cross[0],2*cross[1]];
 const out=[add(mul(x[0],ex),mul(y[0],ey)),add(mul(x[1],ex),mul(y[1],ey))],rho=Math.hypot(m,n),c=Math.sqrt(1-(460.7*rho/(1.4642*3600))**2);let direct;
 if(!rho)direct=1.4642*(norm(out[0])+norm(out[1]));else{const para=add(scale(out[0],m/rho),scale(out[1],n/rho)),perp=add(scale(out[0],-n/rho),scale(out[1],m/rho));direct=1.4642*(c*norm(perp)+norm(para)/c);}
 const predicted=r.reduce((sum,v,i)=>sum+v*s[i],0);maxError=Math.max(maxError,Math.abs(direct-predicted));assert(Math.abs(direct-predicted)<1e-12);assert(Math.hypot(...r.slice(1))<=r[0]+1e-12);
}
console.log('PASS: 400 nonsymmetric Jones/oblique-mode cases; max direct-field vs Stokes error '+maxError+'. No new X-input FEM result is claimed.');
