const fs=require('fs'),path=require('path'),assert=require('assert'),{read,budget}=require('./v5-optics.cjs'),dir=path.join(__dirname,'../../results/v5-coupling-optimization');
const sources=[[[0,0],[1,0]],[[1,0],[0,0]],[[Math.SQRT1_2,0],[Math.SQRT1_2,0]],[[Math.SQRT1_2,0],[0,Math.SQRT1_2]]],cases=[];
for(const name of['patch-basis-verified','control-swept8','bare-background-control','pillar-background-control']){
 const data=[0,1,2,3].map(s=>read(path.join(dir,`${name}-s${s}.csv`))),budgets=data.map((d,s)=>budget(d,sources[s],600)),errors=[];
 for(let s=2;s<4;s++){let error=0;for(const [key,z]of data[s])if(/^[TS]_/.test(key)){const x=data[1].get(key),y=data[0].get(key),prediction=s===2?x.map((v,k)=>(v+y[k])*Math.SQRT1_2):[(x[0]-y[1])*Math.SQRT1_2,(x[1]+y[0])*Math.SQRT1_2];error=Math.max(error,Math.hypot(...z.map((v,k)=>v-prediction[k])));}errors.push(error);assert(error<1e-8,'Source linearity/phase failed '+name);}
 const closure=Math.max(...budgets.map(b=>Math.abs(b.closureError)));assert(closure<.02,'Control energy residual >2% '+name);
 const r={name,maximumEnergyResidual:closure,maximumComplexSuperpositionError:Math.max(...errors),Y:{T:budgets[0].transmission,R:budgets[0].reflection},X:{T:budgets[1].transmission,R:budgets[1].reflection}};
 if(name==='bare-background-control'){const n=1.4642,expectedT=4*n/(1+n)**2,expectedR=((1-n)/(1+n))**2;r.analyticFresnel={expectedT,expectedR,maximumTError:Math.max(...budgets.map(b=>Math.abs(b.transmission-expectedT)))};assert(r.analyticFresnel.maximumTError<.001);}
 cases.push(r);
}
fs.writeFileSync(path.join(dir,'control-validation.json'),JSON.stringify({status:'Small reference/control tests only; full-device convergence remains separate',cases},null,2));console.log(JSON.stringify(cases,null,2));
