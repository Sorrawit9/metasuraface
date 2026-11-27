// Discrete library-constrained design, within the local-periodic approximation.
const fs=require('fs'),path=require('path'),assert=require('assert');
const core=require('./mpg-math.cjs'),{mul,add,scale,conj,norm,polar,jones,fields,matrixMetrics}=core;
const dir=path.join(__dirname,'../../results/v3-fem-300nm'),initial=JSON.parse(fs.readFileSync(path.join(dir,'candidate-result.json'),'utf8'));
const lib=initial.library,orders=[[0,1],[1,0],[0,-1],[-1,0],[0,0]],t=1/Math.sqrt(3),states=[[t,t,t],[t,-t,-t],[-t,t,-t],[-t,-t,t]];
const targets=states.map(([q,u,v])=>{const a=[Math.sqrt((1+q)/2),0],b=[u/(2*a[0]),-v/(2*a[0])];return [mul(a,a),mul(a,b),mul(b,b)];});
const sinc=x=>x===0?1:Math.sin(Math.PI*x)/(Math.PI*x);
const weights=Array.from({length:144},(_,i)=>orders.map(([m,n])=>polar(sinc(m/12)*sinc(n/12)/144,-2*Math.PI*(m*(i%12+.5)+n*(Math.floor(i/12)+.5))/12)));
const candidates=[];lib.forEach((v,j)=>{for(let a=0;a<180;a+=7.5)candidates.push({index:j,theta:a,cell:jones(v,a*Math.PI/180)});});
const choices=initial.sites.map(s=>({index:s.libraryIndex,theta:s.thetaDeg,cell:jones(lib[s.libraryIndex],s.thetaDeg*Math.PI/180)}));
let F=orders.map(([m,n])=>fields(choices.map(s=>s.cell),m,n));
function cost(f){let sum=0;for(let o=0;o<5;o++){let total=norm(f[o][0])+2*norm(f[o][1])+norm(f[o][2]);if(o===4){sum+=.5*total;continue;}let proj=[0,0];for(let k=0;k<3;k++)proj=add(proj,scale(mul(conj(targets[o][k]),f[o][k]),k===1?2:1));sum+=total-1.15*norm(proj);}return sum;}
let objective=cost(F),history=[];
function tryCandidate(i,c){const f=F.map((fo,o)=>fo.map((z,k)=>add(z,mul(weights[i][o],add(c.cell[k],scale(choices[i].cell[k],-1))))));return {cost:cost(f),F:f,candidate:c};}
for(let sweep=0;sweep<24;sweep++){
 let changes=0;
 // Deterministic permutation; a full pass visits each position exactly once.
 for(let pos=0;pos<144;pos++){const i=(pos*73+sweep*37)%144;let best={cost:objective};
  for(const c of candidates){const trial=tryCandidate(i,c);if(trial.cost<best.cost-1e-14)best=trial;}
  const current=choices[i];for(const delta of [-3,-1.5,-.5,.5,1.5,3]){const theta=((current.theta+delta)%180+180)%180,c={index:current.index,theta,cell:jones(lib[current.index],theta*Math.PI/180)},trial=tryCandidate(i,c);if(trial.cost<best.cost-1e-14)best=trial;}
  if(best.candidate){choices[i]=best.candidate;F=best.F;objective=best.cost;changes++;}
 }
 const metrics=matrixMetrics(choices.map(c=>c.cell));history.push({sweep,changes,objective,selectedOrderSurrogate:metrics.selectedOrderSumSurrogate,minDiattenuation:Math.min(...metrics.analyzers.map(a=>a.diattenuation)),zeroOrderSurrogate:metrics.zeroOrderSurrogate});console.log(JSON.stringify(history.at(-1)));
 if(changes===0)break;
}
const sites=choices.map((c,i)=>{const v=lib[c.index];return {...initial.sites[i],dxNm:v.dx,dyNm:v.dy,thetaDeg:Math.round(c.theta*10)/10,phiXRad:v.phiX,phiYRad:v.phiY,tx:v.tx,ty:v.ty,libraryIndex:c.index};});
const cells=sites.map(s=>jones(lib[s.libraryIndex],s.thetaDeg*Math.PI/180)),metrics=matrixMetrics(cells);
const result={...initial,status:'Fresh FEM library + directly optimized mixed-cell Fourier surrogate. Full-supercell Maxwell validation remains pending.',optimization:'Discrete complex-Jones library choice plus orientation search; objective favors four specified tetrahedral analyzers, high selected-order power and suppressed zero order',phaseMapOrigin:'Independent ideal phase-map initialization, then reoptimized directly using FEM library. Per-site phases no longer match the original ideal phase targets.',localPhaseErrorRmsRad:null,commonPhaseOffsetRad:null,complexMismatchSum:null,minimumConservativeGapNm:300-Math.max(...sites.map(s=>Math.hypot(s.dxNm,s.dyNm))),metrics,sites,optimizationHistory:history};
for(let o=0;o<5;o++){const check=fields(choices.map(c=>c.cell),...orders[o]);check.flat().forEach((x,i)=>assert(Math.abs(x-F[o].flat()[i])<1e-10));}
fs.writeFileSync(path.join(dir,'optimized-result.json'),JSON.stringify(result,null,2));
const keys=['site','column','row','xNm','yNm','dxNm','dyNm','heightNm','thetaDeg','phiXRad','phiYRad','tx','ty','libraryIndex'];fs.writeFileSync(path.join(dir,'optimized-pillar-dimensions.csv'),keys.join(',')+'\n'+sites.map(s=>keys.map(k=>s[k]).join(',')).join('\n')+'\n');
console.log(JSON.stringify({final:metrics,minimumConservativeGapNm:result.minimumConservativeGapNm},null,2));
