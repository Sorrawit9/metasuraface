// Independent implementation. Reference numerical library is separately attributed.
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'../..'),out=path.join(root,'results','v2-library-fit');fs.mkdirSync(out,{recursive:true});
const design=JSON.parse(fs.readFileSync(path.join(root,'design-result.json'),'utf8'));
const lib=JSON.parse(fs.readFileSync(path.join(root,'reference/library-460p2-rcwa-decoded.json'),'utf8'));
const phase=design.phaseMap,pitch=360,N=12,period=N*pitch,orders=[[0,1],[1,0],[0,-1],[-1,0],[0,0]];
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],scale=(a,s)=>[a[0]*s,a[1]*s],conj=a=>[a[0],-a[1]],norm=a=>a[0]*a[0]+a[1]*a[1];
const polar=(t,phi)=>[t*Math.cos(phi),t*Math.sin(phi)];
const library=lib.dxs.values.map((dx,i)=>({index:i,dx:dx*1e9,dy:lib.dys.values[i]*1e9,tx:lib.txs.values[i],ty:lib.tys.values[i],phiX:lib.phiXs.values[i],phiY:lib.phiYs.values[i]})).map(v=>({...v,a:polar(v.tx,v.phiX),b:polar(v.ty,v.phiY)}));
const round=(v,places=6)=>Number(v.toFixed(places));
const wrap=v=>((v%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
const dimensionLookup=new Map(library.map(v=>[Math.round(v.dx)+','+Math.round(v.dy),v]));
function fit(gap,minAmplitude,minFeature=70,robustWeight=0){
 const candidates=library.filter(v=>v.dx>=minFeature-1e-7&&v.dy>=minFeature-1e-7&&Math.hypot(v.dx,v.dy)<=pitch-gap+1e-7&&v.tx>=minAmplitude&&v.ty>=minAmplitude).map(v=>{
   if(!robustWeight)return {...v,fitA:v.a,fitB:v.b,fitPower:v.tx*v.tx+v.ty*v.ty};
   const neighbors=[];for(const dx of [-5,0,5])for(const dy of [-5,0,5]){const item=dimensionLookup.get(Math.round(v.dx+dx)+','+Math.round(v.dy+dy));if(!item||Math.min(item.tx,item.ty)<.7)return null;neighbors.push(item);}
   let fitA=[...v.a],fitB=[...v.b],fitPower=v.tx*v.tx+v.ty*v.ty;for(const item of neighbors){fitA=add(fitA,scale(item.a,robustWeight/9));fitB=add(fitB,scale(item.b,robustWeight/9));fitPower+=robustWeight*(item.tx*item.tx+item.ty*item.ty)/9;}
   return {...v,fitA:scale(fitA,1/(1+robustWeight)),fitB:scale(fitB,1/(1+robustWeight)),fitPower:fitPower/(1+robustWeight)};
 }).filter(Boolean);
 assert(candidates.length>0);
 let best={cost:Infinity};
 function at(offset){const indices=[],costs=[];let total=0;for(const target of phase){const ex=polar(1,target.phaseXRad+offset),ey=polar(1,target.phaseYRad+offset);let cost=Infinity,selected=-1;
   for(let j=0;j<candidates.length;j++){const v=candidates[j];const c=2+v.fitPower-2*(ex[0]*v.fitA[0]+ex[1]*v.fitA[1]+ey[0]*v.fitB[0]+ey[1]*v.fitB[1]);if(c<cost){cost=c;selected=j;}}
   total+=cost;indices.push(candidates[selected].index);costs.push(cost);}
  if(total<best.cost)best={offset:wrap(offset),cost:total,indices,costs};}
 for(let i=0;i<256;i++)at(i*2*Math.PI/256);
 const center=best.offset;for(let i=-32;i<=32;i++)at(center+i*2*Math.PI/(256*32));
 return {...best,gap,minAmplitude,minFeature,robustWeight,candidateCount:candidates.length};
}
function jones(v,theta){const c=Math.cos(theta),s=Math.sin(theta);return [add(scale(v.a,c*c),scale(v.b,s*s)),scale(add(v.a,scale(v.b,-1)),c*s),add(scale(v.a,s*s),scale(v.b,c*c))];}
const sinc=x=>x===0?1:Math.sin(Math.PI*x)/(Math.PI*x);
function fields(cells,m,n){let f=[[0,0],[0,0],[0,0]];for(let i=0;i<144;i++){const c=i%12,r=Math.floor(i/12),w=polar(sinc(m/12)*sinc(n/12)/144,-2*Math.PI*(m*(c+.5)+n*(r+.5))/12);f=f.map((z,k)=>add(z,mul(w,cells[i][k])));}return f;}
function row(f){const [a,b,d]=f;const aa=norm(a)+norm(b),dd=norm(b)+norm(d),cross=add(mul(conj(a),b),mul(conj(b),d));return [(aa+dd)/2,(aa-dd)/2,cross[0],-cross[1]];}
function invert(a){const b=a.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))]);for(let k=0;k<4;k++){let p=k;for(let i=k+1;i<4;i++)if(Math.abs(b[i][k])>Math.abs(b[p][k]))p=i;[b[p],b[k]]=[b[k],b[p]];const q=b[k][k];assert(Math.abs(q)>1e-12);b[k]=b[k].map(v=>v/q);for(let i=0;i<4;i++)if(i!==k){const t=b[i][k];b[i]=b[i].map((v,j)=>v-t*b[k][j]);}}return b.map(r=>r.slice(4));}
function matrixMetrics(cells){const matrix=orders.slice(0,4).map(([m,n])=>row(fields(cells,m,n))),inverse=invert(matrix),eff=matrix.reduce((s,r)=>s+r[0],0),zero=row(fields(cells,0,0))[0];
 const frobenius=a=>Math.sqrt(a.flat().reduce((s,v)=>s+v*v,0));
 return {instrumentMatrix:matrix,inverse,selectedOrderSumSurrogate:eff,zeroOrderSurrogate:zero,frobeniusConditionProduct:frobenius(matrix)*frobenius(inverse),analyzers:matrix.map(r=>({unpolarizedCoefficient:r[0],diattenuation:Math.hypot(...r.slice(1))/r[0],normalizedAnalyzer:r.slice(1).map(v=>v/r[0])}))};}
if(require.main===module){
const fits=[fit(20,0),fit(20,.7),fit(40,.7),fit(20,.85),fit(40,.85,80),fit(40,.85,90),fit(40,.85,100),fit(40,.85,90,1),fit(40,.85,90,4),fit(40,.85,90,100)];
for(const f of fits){f.metrics=matrixMetrics(f.indices.map((j,i)=>jones(library[j],phase[i].axisAngleRad)));console.log(JSON.stringify({gap:f.gap,minFeature:f.minFeature,robustWeight:f.robustWeight,minAmplitude:f.minAmplitude,candidates:f.candidateCount,cost:f.cost,offset:f.offset,selected:f.metrics.selectedOrderSumSurrogate,diattenuation:f.metrics.analyzers.map(a=>a.diattenuation)}));}
fs.writeFileSync(path.join(out,'initial-fits.json'),JSON.stringify(fits,null,2));
fs.writeFileSync(path.join(out,'fit-context.json'),JSON.stringify({pitchNm:pitch,periodNm:period,orders,library,phase},null,2));
}
module.exports={out,root,phase,library,orders,jones,row,fields,invert,matrixMetrics,mul,add,scale,conj,norm,polar,wrap,round};
