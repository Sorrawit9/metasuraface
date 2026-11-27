const fs=require('fs'),path=require('path'),assert=require('assert'),{read,budget,instrument,vector,power}=require('./v5-optics.cjs');
const name=process.argv[2],period=+(process.argv[3]||3600),dir=path.join(__dirname,'../../results/v5-coupling-optimization'),data=[0,1,2,3].map(i=>read(path.join(dir,`${name}-s${i}.csv`)));
data.forEach((d,i)=>assert(Math.abs(d.get('basis')[0]-i)<1e-12,'Wrong source basis/units'));
const input=[[[0,0],[1,0]],[[1,0],[0,0]],[[Math.SQRT1_2,0],[Math.SQRT1_2,0]],[[Math.SQRT1_2,0],[0,Math.SQRT1_2]]],budgets=data.map((d,i)=>budget(d,input[i],period));
const ins=instrument(data[1],data[0],period),errors=[];
for(const basis of [2,3]){
 let maxAbs=0,maxField=0;for(const key of data[basis].keys())if(/^T_/.test(key)){
  const x=data[1].get(key),y=data[0].get(key),pred=basis===2?x.map((v,i)=>(v+y[i])*Math.SQRT1_2):[(x[0]-y[1])*Math.SQRT1_2,(x[1]+y[0])*Math.SQRT1_2],actual=data[basis].get(key);maxAbs=Math.max(maxAbs,Math.hypot(...actual.map((v,i)=>v-pred[i])));maxField=Math.max(maxField,Math.hypot(...actual));
 }
 const stokes=basis===2?[1,0,1,0]:[1,0,0,1],pred=ins.matrix.map(r=>r.reduce((s,v,i)=>s+v*stokes[i],0)),actual=ins.orders.map(([m,n])=>power(vector(data[basis],'T',m,n),m,n,period)),reconstructed=ins.inverse.map(r=>r.reduce((s,v,i)=>s+v*actual[i],0));
 errors.push({source:basis===2?'D45':'Cplus',maxComplexFieldError:maxAbs,relativeMaxFieldError:maxAbs/maxField,maxChannelPowerError:Math.max(...actual.map((v,i)=>Math.abs(v-pred[i]))),reconstructedStokes:reconstructed,maxStokesError:Math.max(...reconstructed.map((v,i)=>Math.abs(v-stokes[i])))});
}
const brief=b=>({...b,transmittedModes:undefined,reflectedModes:undefined}),result={name,periodNm:period,inputOrder:['Y','X','D45','Cplus'],budgets:budgets.map(brief),instrument:ins,independentStateChecks:errors,acceptance:{energyWithin2percent:budgets.every(b=>Math.abs(b.closureError)<.02),superpositionWithin1eMinus6:errors.every(e=>e.relativeMaxFieldError<1e-6)},limits:'Single wavelength and normal incidence; numerical checks are not fabrication or astronomical precision qualification.'};
fs.writeFileSync(path.join(dir,name+'-analysis.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
