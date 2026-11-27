// Independent complex Jones/Fourier mathematics; all whole-device predictions
// based on these routines remain a local-periodic approximation.
const assert=require('assert');
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],scale=(a,s)=>[a[0]*s,a[1]*s],conj=a=>[a[0],-a[1]],norm=a=>a[0]*a[0]+a[1]*a[1],polar=(t,p)=>[t*Math.cos(p),t*Math.sin(p)],wrap=v=>((v%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
function jones(v,theta){const c=Math.cos(theta),s=Math.sin(theta);return [add(scale(v.a,c*c),scale(v.b,s*s)),scale(add(v.a,scale(v.b,-1)),c*s),add(scale(v.a,s*s),scale(v.b,c*c))];}
const sinc=x=>x===0?1:Math.sin(Math.PI*x)/(Math.PI*x);
function fields(cells,m,n){let f=[[0,0],[0,0],[0,0]];for(let i=0;i<144;i++){const c=i%12,r=Math.floor(i/12),w=polar(sinc(m/12)*sinc(n/12)/144,-2*Math.PI*(m*(c+.5)+n*(r+.5))/12);f=f.map((z,k)=>add(z,mul(w,cells[i][k])));}return f;}
function row(f){const [a,b,d]=f,aa=norm(a)+norm(b),dd=norm(b)+norm(d),cross=add(mul(conj(a),b),mul(conj(b),d));return [(aa+dd)/2,(aa-dd)/2,cross[0],-cross[1]];}
function invert(a){const b=a.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))]);for(let k=0;k<4;k++){let p=k;for(let i=k+1;i<4;i++)if(Math.abs(b[i][k])>Math.abs(b[p][k]))p=i;[b[p],b[k]]=[b[k],b[p]];const q=b[k][k];assert(Math.abs(q)>1e-12);b[k]=b[k].map(v=>v/q);for(let i=0;i<4;i++)if(i!==k){const t=b[i][k];b[i]=b[i].map((v,j)=>v-t*b[k][j]);}}return b.map(r=>r.slice(4));}
function matrixMetrics(cells){const matrix=[[0,1],[1,0],[0,-1],[-1,0]].map(([m,n])=>row(fields(cells,m,n))),inverse=invert(matrix),frobenius=a=>Math.sqrt(a.flat().reduce((s,v)=>s+v*v,0));return {instrumentMatrix:matrix,inverse,selectedOrderSumSurrogate:matrix.reduce((s,r)=>s+r[0],0),zeroOrderSurrogate:row(fields(cells,0,0))[0],frobeniusConditionProduct:frobenius(matrix)*frobenius(inverse),analyzers:matrix.map(r=>({unpolarizedCoefficient:r[0],diattenuation:Math.hypot(...r.slice(1))/r[0],normalizedAnalyzer:r.slice(1).map(v=>v/r[0])}))};}
module.exports={mul,add,scale,conj,norm,polar,wrap,jones,fields,row,invert,matrixMetrics};
