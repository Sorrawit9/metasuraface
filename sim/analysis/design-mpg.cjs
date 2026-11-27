// Independent ideal-Jones-model design. No electromagnetic pillar model is assumed.
const fs = require('node:fs');
const path = require('node:path');
const N = 12;
const count = N * N;
const wavelengthUm = 0.4607;
const periodUm = 4.29;
const orders = [[0, 1], [1, 0], [0, -1], [-1, 0], [0, 0]];
const t = 1 / Math.sqrt(3);
const states = [[t,t,t], [t,-t,-t], [-t,t,-t], [-t,-t,t]];
const mul = (a,b) => [a[0]*b[0]-a[1]*b[1], a[0]*b[1]+a[1]*b[0]];
const conj = a => [a[0],-a[1]];
const norm = a => a[0]**2+a[1]**2;
const dot = (a,b) => a[0]*b[0]+a[1]*b[1];
const add = (a,b) => [a[0]+b[0], a[1]+b[1]];
const scale = (a,s) => [a[0]*s,a[1]*s];
const targets = states.map(([q,u,v]) => {
  const a = [Math.sqrt((1+q)/2),0];
  const b = [u/(2*a[0]),-v/(2*a[0])];
  return [mul(a,a),mul(a,b),mul(b,b)];
});
const sinc = x => x === 0 ? 1 : Math.sin(Math.PI*x)/(Math.PI*x);
// Piecewise-constant cell aperture factors are included in Fourier amplitudes.
const weights = orders.map(([m,n]) => Array.from({length:count}, (_,p) => {
  const x = p % N, y = Math.floor(p/N);
  const phase = -2*Math.PI*(m*(x+.5)+n*(y+.5))/N;
  const amplitude = sinc(m/N)*sinc(n/N)/count;
  return [amplitude*Math.cos(phase),amplitude*Math.sin(phase)];
}));
function evaluate(params, gradientNeeded = false) {
  const cells = [], derivatives = [];
  for (let p=0;p<count;p++) {
    const px=params[3*p], py=params[3*p+1], angle=params[3*p+2];
    const c=Math.cos(angle), s=Math.sin(angle);
    const ex=[Math.cos(px),Math.sin(px)], ey=[Math.cos(py),Math.sin(py)];
    const difference=add(ex,scale(ey,-1));
    cells.push([add(scale(ex,c*c),scale(ey,s*s)),scale(difference,c*s),add(scale(ex,s*s),scale(ey,c*c))]);
    if (gradientNeeded) {
      const ix=[-ex[1],ex[0]], iy=[-ey[1],ey[0]];
      derivatives.push([
        [scale(ix,c*c),scale(ix,c*s),scale(ix,s*s)],
        [scale(iy,s*s),scale(iy,-c*s),scale(iy,c*c)],
        [scale(difference,-2*c*s),scale(difference,c*c-s*s),scale(difference,2*c*s)]
      ]);
    }
  }
  const fields = weights.map(weight => {
    const f=[[0,0],[0,0],[0,0]];
    for(let p=0;p<count;p++) for(let k=0;k<3;k++) f[k]=add(f[k],mul(weight[p],cells[p][k]));
    return f;
  });
  let loss=0;
  const fieldGradients=[];
  for(let o=0;o<5;o++) {
    const f=fields[o];
    if(o===4) {
      loss += .5*(norm(f[0])+2*norm(f[1])+norm(f[2]));
      fieldGradients.push(f.map(z=>scale(z,.5)));
      continue;
    }
    let coefficient=[0,0];
    for(let k=0;k<3;k++) coefficient=add(coefficient,scale(mul(conj(targets[o][k]),f[k]), k===1 ? 2 : 1));
    const residual=f.map((z,k)=>add(z,scale(mul(coefficient,targets[o][k]),-1)));
    loss += norm(residual[0])+2*norm(residual[1])+norm(residual[2])-.15*norm(coefficient);
    fieldGradients.push(f.map((z,k)=>add(z,scale(mul(coefficient,targets[o][k]),-1.15))));
  }
  let gradient;
  if(gradientNeeded) {
    gradient=new Float64Array(3*count);
    for(let p=0;p<count;p++) for(let parameter=0;parameter<3;parameter++) {
      let value=0;
      for(let o=0;o<5;o++) for(let k=0;k<3;k++) {
        value += 2*(k===1?2:1)*dot(fieldGradients[o][k],mul(weights[o][p],derivatives[p][parameter][k]));
      }
      gradient[3*p+parameter]=value;
    }
  }
  return {loss,fields,gradient,cells};
}
function random(seed) {
  return () => { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; };
}
function optimize(seed,steps) {
  const rng=random(seed);
  const params=Float64Array.from({length:3*count},()=>2*Math.PI*rng());
  const first=new Float64Array(params.length), second=new Float64Array(params.length);
  let bestLoss=Infinity, best;
  for(let step=1;step<=steps;step++) {
    const result=evaluate(params,true);
    if(result.loss<bestLoss) {bestLoss=result.loss;best=Float64Array.from(params);}
    const rate=.035*(.2+.8*(1-step/steps));
    for(let k=0;k<params.length;k++) {
      first[k]=.9*first[k]+.1*result.gradient[k];
      second[k]=.999*second[k]+.001*result.gradient[k]**2;
      params[k]-=rate*(first[k]/(1-.9**step))/(Math.sqrt(second[k]/(1-.999**step))+1e-10);
    }
  }
  return {params:best,...evaluate(best)};
}
function instrumentRow(f) {
  const h00=norm(f[0])+norm(f[1]), h11=norm(f[1])+norm(f[2]);
  const h01=add(mul(conj(f[0]),f[1]),mul(conj(f[1]),f[2]));
  return [(h00+h11)/2,(h00-h11)/2,h01[0],-h01[1]];
}
function inverse(matrix) {
  const rows=matrix.map((r,i)=>[...r,...Array.from({length:4},(_,j)=>+(i===j))]);
  for(let i=0;i<4;i++) {
    let pivot=i;
    for(let j=i+1;j<4;j++) if(Math.abs(rows[j][i])>Math.abs(rows[pivot][i])) pivot=j;
    [rows[i],rows[pivot]]=[rows[pivot],rows[i]];
    if(Math.abs(rows[i][i])<1e-12) throw Error('Singular instrument matrix');
    const d=rows[i][i]; rows[i]=rows[i].map(x=>x/d);
    for(let j=0;j<4;j++) if(j!==i) {const a=rows[j][i]; rows[j]=rows[j].map((x,k)=>x-a*rows[i][k]);}
  }
  return rows.map(r=>r.slice(4));
}
const apply=(matrix,v)=>matrix.map(row=>row.reduce((sum,x,i)=>sum+x*v[i],0));
let best;
for(const seed of [421,919,2026,4607]) {
  const trial=optimize(seed,3000);
  console.log(`seed ${seed}, objective ${trial.loss.toFixed(8)}`);
  if(!best || trial.loss<best.loss) best={...trial,seed};
}
// Check the analytic gradient against central finite differences.
const analytic=evaluate(best.params,true).gradient;
let maxGradientError=0;
for(const k of [0,1,2,91,176,300,431]) {
  const saved=best.params[k], h=1e-5;
  best.params[k]=saved+h;const plus=evaluate(best.params).loss;
  best.params[k]=saved-h;const minus=evaluate(best.params).loss;
  best.params[k]=saved;
  maxGradientError=Math.max(maxGradientError,Math.abs((plus-minus)/(2*h)-analytic[k]));
}
const matrix=best.fields.slice(0,4).map(instrumentRow), inv=inverse(matrix);
const rng=random(7712);
let maxStokesError=0;
for(let n=0;n<1000;n++) {
  let v=[rng()*2-1,rng()*2-1,rng()*2-1];
  const length=Math.hypot(...v);v=v.map(x=>x/Math.max(1,length));
  const input=[1,...v], reconstruction=apply(inv,apply(matrix,input));
  maxStokesError=Math.max(maxStokesError,...input.map((x,i)=>Math.abs(x-reconstruction[i])));
}
let parsevalPower=0;
for(let m=-6;m<6;m++) for(let n=-6;n<6;n++) {
  const f=[[0,0],[0,0],[0,0]];
  for(let p=0;p<count;p++) {
    const phase=-2*Math.PI*(m*(p%N)+n*Math.floor(p/N))/N;
    const w=[Math.cos(phase)/count,Math.sin(phase)/count];
    for(let k=0;k<3;k++) f[k]=add(f[k],mul(w,best.cells[p][k]));
  }
  parsevalPower+=instrumentRow(f)[0];
}
const metrics=matrix.map((row,i)=>({order:orders[i],efficiencyUnpolarized:row[0],diattenuation:Math.hypot(...row.slice(1))/row[0],analyzerStokes:row.slice(1).map(x=>x/row[0]),targetStokes:states[i]}));
const wrap=(x,p)=>((x%p)+p)%p;
const phaseMap=Array.from({length:count},(_,p)=>({column:p%N,row:Math.floor(p/N),xUm:((p%N)+.5)*periodUm/N,yUm:(Math.floor(p/N)+.5)*periodUm/N,phaseXRad:wrap(best.params[3*p],2*Math.PI),phaseYRad:wrap(best.params[3*p+1],2*Math.PI),axisAngleRad:wrap(best.params[3*p+2],Math.PI)}));
const result={status:'Ideal local Jones model; phase and orientation prescription only; no pillar dimensions or full-wave validation',wavelengthUm,periodUm,gridSize:N,seed:best.seed,model:'Lossless reciprocal linear retarders; piecewise-constant cell Fourier coefficients with sinc envelope; monochromatic normal incidence; scalar propagation',stokesConvention:'Q=|Ex|^2-|Ey|^2, U=2 Re(conj(Ex) Ey), V=2 Im(conj(Ex) Ey)',diffractionAngleDegrees:Math.asin(wavelengthUm/periodUm)*180/Math.PI,sensorOffsetMmFor10mmLens:10*Math.tan(Math.asin(wavelengthUm/periodUm)),metrics,totalSelectedEfficiency:matrix.reduce((s,r)=>s+r[0],0),zeroOrderEfficiency:instrumentRow(best.fields[4])[0],instrumentMatrix:matrix,inverseInstrumentMatrix:inv,verification:{maxGradientError,maxStokesError,discreteParsevalPower:parsevalPower},phaseMap};
const testStates=[[1,1,0,0],[1,-1,0,0],[1,0,1,0],[1,0,-1,0],[1,0,0,1],[1,0,0,-1],[1,0,0,0]];
result.referenceMeasurements=testStates.map(input=>({input,channels:apply(matrix,input)}));
// Fixed nominal calibration versus independent phase errors at every sampling site.
// This is a sensitivity example, not a fabrication tolerance prediction.
const errorRandom=random(10019);
const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(errorRandom(),1e-12)))*Math.cos(2*Math.PI*errorRandom());
let squaredError=0, totalComponents=0, peakError=0;
for(let trial=0;trial<100;trial++) {
  const perturbed=Float64Array.from(best.params,(x,k)=>x+(k%3===2?0:.05*gaussian()));
  const perturbedMatrix=evaluate(perturbed).fields.slice(0,4).map(instrumentRow);
  for(const input of testStates) {
    const recovered=apply(inv,apply(perturbedMatrix,input));
    for(let k=1;k<4;k++) {
      const error=recovered[k]/recovered[0]-input[k];
      squaredError+=error**2; totalComponents++; peakError=Math.max(peakError,Math.abs(error));
    }
  }
}
result.phaseSensitivityExample={phaseRmsRadians:.05,trials:100,calibration:'Fixed nominal inverse; errors in two phase delays, orientation unchanged; no fabrication interpretation',rmsNormalizedStokesError:Math.sqrt(squaredError/totalComponents),maxNormalizedStokesError:peakError};
fs.writeFileSync(path.join(__dirname,'../../results/v1-seed/design-result.json'),JSON.stringify(result,null,2));
const keys=Object.keys(phaseMap[0]);
fs.writeFileSync(path.join(__dirname,'../../results/v1-seed/phase-map.csv'),keys.join(',')+'\n'+phaseMap.map(r=>keys.map(k=>r[k]).join(',')).join('\n')+'\n');
if(maxGradientError>1e-7 || maxStokesError>1e-9 || Math.abs(parsevalPower-1)>1e-9) throw Error('Numerical verification failed');
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="850" viewBox="0 0 1400 850"><rect width="1400" height="850" fill="#f6f7f9"/><g font-family="Arial,sans-serif" fill="#192838"><text x="45" y="50" font-size="28" font-weight="bold">Four-channel MPG — first numerical design</text><text x="45" y="80" font-size="17">460.7 nm · 4.29 µm repeat · 12 × 12 ideal birefringent sites</text>';
const textSvg=(x,y,text,size=16)=>`<text x="${x}" y="${y}" font-size="${size}">${text}</text>`;
function heatmap(left,top,key,title,maximum) {
  svg+=textSvg(left,top-18,title,21);
  for(const site of phaseMap) {
    const value=site[key]/maximum;
    svg+=`<rect x="${left+site.column*25}" y="${top+site.row*25}" width="25" height="25" fill="hsl(${240-240*value},65%,52%)"/>`;
  }
  svg+=textSvg(left,top+326,maximum===Math.PI?'Axis rotation: 0 to 180 degrees':'Phase delay: 0 to 2π radians');
}
heatmap(45,135,'phaseXRad','Phase along local axis 1',2*Math.PI);
heatmap(395,135,'phaseYRad','Phase along local axis 2',2*Math.PI);
heatmap(745,135,'axisAngleRad','Local axis orientation',Math.PI);
svg+=textSvg(45,514,'Selected diffraction orders',23);
const centerX=235,centerY=675;
svg+=`<line x1="85" y1="${centerY}" x2="385" y2="${centerY}" stroke="#acb4be"/><line x1="${centerX}" y1="550" x2="${centerX}" y2="800" stroke="#acb4be"/>`;
metrics.forEach((metric,i)=>{
  const x=centerX+metric.order[0]*130,y=centerY-metric.order[1]*100;
  svg+=`<circle cx="${x}" cy="${y}" r="22" fill="#236a9d"/>`;
  svg+=`<text x="${x}" y="${y+5}" text-anchor="middle" fill="#ffffff" font-size="15">${i+1}</text>`;
  svg+=`<text x="${x}" y="${y+43}" text-anchor="middle" font-size="15">${(metric.efficiencyUnpolarized*100).toFixed(2)}%</text>`;
});
svg+=`<circle cx="${centerX}" cy="${centerY}" r="5" fill="#aab2bd"/>`;
svg+=textSvg(485,550,`Selected power: ${(result.totalSelectedEfficiency*100).toFixed(2)}%`,25);
svg+=textSvg(485,588,`Channel polarization selectivity: ${(metrics[0].diattenuation*100).toFixed(2)}%`,20);
svg+=textSvg(485,624,`First-order angle in air: ${result.diffractionAngleDegrees.toFixed(2)} degrees`,20);
svg+=textSvg(485,660,`With a proposed 10 mm lens: spots at ±${result.sensorOffsetMmFor10mmLens.toFixed(2)} mm`,20);
svg+=textSvg(485,704,'Ideal monochromatic normal-incidence Jones / Fourier model.',17);
svg+=textSvg(485,734,'Phase maps specify optical behavior; pillar widths and heights remain to be designed.',17);
svg+=textSvg(485,764,'Material loss, neighboring-pillar coupling and real solar imaging are unverified.',17);
svg+='</g></svg>';
fs.writeFileSync(path.join(__dirname,'../../figures/design-overview.svg'),svg);
console.log(JSON.stringify({...result,phaseMap:undefined},null,2));
