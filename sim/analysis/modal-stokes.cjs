// General (not assumed symmetric) transmission Jones matrix -> Stokes analyzer.
const {mul,add,conj}=require('./mpg-math.cjs');
function analyzer(colX,colY,m,n,periodNm,wavelengthNm=460.7,index=1.4642){
 const rho=Math.hypot(m,n),c=Math.sqrt(1-(wavelengthNm*rho/(index*periodNm))**2);if(!(c>0))throw Error('Evanescent or cutoff order');
 const ux=rho?m/rho:0,uy=rho?n/rho:0,k=rho?1/c-c:0;
 const g=[[index*(c+k*ux*ux),index*k*ux*uy],[index*k*ux*uy,index*(c+k*uy*uy)]];
 function inner(a,b){let z=[0,0];for(let i=0;i<2;i++)for(let j=0;j<2;j++){const term=mul(conj(a[i]),b[j]);z=add(z,[g[i][j]*term[0],g[i][j]*term[1]]);}return z;}
 const a=inner(colX,colX)[0],d=inner(colY,colY)[0],b=inner(colX,colY);
 return [(a+d)/2,(a-d)/2,b[0],-b[1]];
}
module.exports={analyzer};
if(require.main===module){
 const fs=require('fs'),path=require('path'),{invert}=require('./mpg-math.cjs'),dir=path.join(__dirname,'../../results/v4-full-wave');
 function read(name){const lines=fs.readFileSync(path.join(dir,name),'utf8').trim().split(/\r?\n/);lines.shift();return new Map(lines.map(l=>{const[k,a,b]=l.split(',');return[k,[Number(a),Number(b)]];}));}
 const suffix=process.argv[2]||'rough',x=read('pml-full-x-'+suffix+'-results.csv'),y=read('pml-full-y-'+suffix+'-results.csv'),orders=[[0,1],[1,0],[0,-1],[-1,0]];
 const matrix=orders.map(([m,n])=>analyzer([x.get(`F_${m}_${n}_Ex`),x.get(`F_${m}_${n}_Ey`)],[y.get(`F_${m}_${n}_Ex`),y.get(`F_${m}_${n}_Ey`)],m,n,3600));
 const result={status:'Two-basis full-field FEM pilot only; mesh/PML convergence and experimental calibration remain required',convention:'I=|Ex|^2+|Ey|^2, Q=|Ex|^2-|Ey|^2, U=2Re(conjEx Ey), V=2Im(conjEx Ey)',assumption:'X and Y sources have identical amplitude and complex phase reference at the same source sheet',physicalOrders:orders,instrumentMatrix:matrix,inverse:invert(matrix),diattenuation:matrix.map(r=>Math.hypot(...r.slice(1))/r[0]),note:'Requires actual complex X and Y simulation data; no X field is inferred from the old symmetric local model.'};
 fs.writeFileSync(path.join(dir,'full-stokes-pilot.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}
