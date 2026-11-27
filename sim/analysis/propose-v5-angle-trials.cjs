const fs=require('fs'),path=require('path'),dir=path.join(__dirname,'../../results/v5-coupling-optimization'),cases=[];
for(const source of['bias-xp00-yp10','bias-xp05-yp10'])for(const angle of[-2,2]){
 const base=JSON.parse(fs.readFileSync(path.join(dir,source+'-proposal.json'),'utf8')),name=`pcg5-${source}-angle${angle<0?'m':'p'}02`,r={...base,label:name,factorization:'normal',normalSolver:'pcg',normalGridStepNm:5,normalTolerance:1e-9,normalMaxIterations:1500,designParameters:{...base.designParameters,angleBiasDeg:angle},sites:base.sites.map(s=>({...s,thetaDeg:s.dxNm===s.dyNm?0:(s.thetaDeg+angle+180)%180}))};
 fs.writeFileSync(path.join(dir,name+'-proposal.json'),JSON.stringify(r,null,2));cases.push({name,model:'v5-coupling-optimization/'+name+'-proposal.json'});
}
fs.writeFileSync(path.join(dir,'rcwa-angle-trials-job.json'),JSON.stringify({halfOrders:[13],cases},null,2));console.log('Prepared four constrained angle trials on two leading width families');
