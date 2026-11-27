const fs=require('fs'),path=require('path'),{read,power}=require('./v5-optics.cjs'),{mul,add,polar}=require('./mpg-math.cjs');
function split(e0,e1,q,d){const numerator=add(e1,mul(e0,polar(-1,-q*d))),den=2*Math.sin(q*d),down=[numerator[1]/den,-numerator[0]/den],up=e0.map((v,k)=>v-down[k]);return {down,up};}
module.exports={split};
if(require.main===module){const name=process.argv[2],s=+(process.argv[3]||0),period=+(process.argv[4]||3600),basis=+(process.argv[5]||s),dir=path.join(__dirname,'../../results/v5-coupling-optimization'),bottom=[600,530].map(h=>read(path.join(dir,`${name}-B${h}-s${s}.csv`))),top=[1200,1300].map(h=>read(path.join(dir,`${name}-A${h}-s${s}.csv`))),norm=z=>z[0]**2+z[1]**2,arrays=[];
for(const [maps,index,d,side]of[[bottom,1.4642,70,'bottom'],[top,1,100,'top']]){
 for(const map of maps)if(Math.abs(map.get('area')[0]-1)>1e-6)throw Error('Incorrect plane area');
 const modes=[];for(const key of maps[0].keys()){const match=key.match(/^F_(-?\d+)_(-?\d+)_Ex$/);if(!match)continue;const m=+match[1],n=+match[2],q=2*Math.PI*index/460.7*Math.sqrt(1-(460.7*Math.hypot(m,n)/(index*period))**2),parts=['Ex','Ey'].map(c=>split(maps[0].get(`F_${m}_${n}_${c}`),maps[1].get(`F_${m}_${n}_${c}`),q,d)),out=parts.map(p=>side==='bottom'?p.down:p.up),back=parts.map(p=>side==='bottom'?p.up:p.down);
  if(side==='top'&&!m&&!n){const source=basis===0?[[0,0],[1,0]]:basis===1?[[1,0],[0,0]]:basis===2?[[Math.SQRT1_2,0],[Math.SQRT1_2,0]]:[[Math.SQRT1_2,0],[0,Math.SQRT1_2]];for(let c=0;c<2;c++){const emitted=mul(source[c],polar(1,-2*Math.PI*100/460.7));out[c]=out[c].map((v,j)=>v-emitted[j]);}}
  modes.push({order:[m,n],outgoing:power(out,m,n,period,index),incoming:power(back,m,n,period,index),outField:out,backField:back});
 }arrays.push({side,outgoing:modes.reduce((s,m)=>s+m.outgoing,0),incoming:modes.reduce((s,m)=>s+m.incoming,0),selectedFour:modes.filter(m=>Math.abs(m.order[0])+Math.abs(m.order[1])===1).reduce((s,m)=>s+m.outgoing,0),modes});
}
const result={name,solution:s,basis,periodNm:period,method:'Two-plane analytic homogeneous-medium decomposition of tangential electric fields; finite-element dispersion and cut-plane interpolation remain numerical errors.',bottom:arrays[0],top:arrays[1],outgoingSum:arrays[0].outgoing+arrays[1].outgoing};fs.writeFileSync(path.join(dir,`${name}-directions-s${s}.json`),JSON.stringify(result,null,2));console.log(JSON.stringify({...result,bottom:{...result.bottom,modes:undefined},top:{...result.top,modes:undefined}},null,2));
}
