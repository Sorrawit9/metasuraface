const fs=require('fs'),path=require('path'),assert=require('assert');
const {jones,matrixMetrics}=require('./mpg-math.cjs'),dir=path.join(__dirname,'../../results/v3-fem-300nm');
const r=JSON.parse(fs.readFileSync(path.join(dir,'optimized-result.json'),'utf8'));
// Canonicalize rectangular-axis labels and keep square pillars unrotated.
for(const s of r.sites){if(s.dxNm<s.dyNm){[s.dxNm,s.dyNm]=[s.dyNm,s.dxNm];s.thetaDeg=(s.thetaDeg+90)%180;const j=r.library.findIndex(v=>v.dx===s.dxNm&&v.dy===s.dyNm);assert(j>=0);s.libraryIndex=j;const v=r.library[j];s.phiXRad=v.phiX;s.phiYRad=v.phiY;s.tx=v.tx;s.ty=v.ty;}if(s.dxNm===s.dyNm)s.thetaDeg=0;s.thetaDeg=Number(s.thetaDeg.toFixed(1));}
const metrics=matrixMetrics(r.sites.map(s=>jones(r.library[s.libraryIndex],s.thetaDeg*Math.PI/180)));assert(Math.abs(metrics.selectedOrderSumSurrogate-r.metrics.selectedOrderSumSurrogate)<1e-12);r.metrics=metrics;
const db=.1,period=3600,replicas=276;
const polygons=r.sites.map(s=>{const a=s.thetaDeg*Math.PI/180,c=Math.cos(a),t=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[Math.round((s.xNm+x*s.dxNm*c/2-y*s.dyNm*t/2)/db)*db,Math.round((s.yNm+x*s.dxNm*t/2+y*s.dyNm*c/2)/db)*db]);});
function dist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function overlap(a,b){for(const p of [a,b])for(let i=0;i<4;i++){const n=[p[(i+1)%4][1]-p[i][1],p[i][0]-p[(i+1)%4][0]],x=a.map(v=>v[0]*n[0]+v[1]*n[1]),y=b.map(v=>v[0]*n[0]+v[1]*n[1]);if(Math.max(...x)<Math.min(...y)||Math.max(...y)<Math.min(...x))return false;}return true;}
let gap=Infinity,pair=[];for(let i=0;i<144;i++)for(const [dx,dy]of[[1,0],[0,1],[1,1],[-1,1]]){const c=r.sites[i].column+dx,row=r.sites[i].row+dy,j=((row+12)%12)*12+(c+12)%12,a=polygons[i],b=polygons[j].map(v=>[v[0]+Math.floor(c/12)*period,v[1]+Math.floor(row/12)*period]);assert(!overlap(a,b));let g=Infinity;for(const[p,q]of[[a,b],[b,a]])for(const v of p)for(let k=0;k<4;k++)g=Math.min(g,dist(v,q[k],q[(k+1)%4]));if(g<gap){gap=g;pair=[i+1,j+1];}}
assert(gap>=40);
r.geometry={periodicNeighborMinimumPolygonGapNm:gap,closestPair:pair,polygonDatabaseGridNm:db,activeSquareSideUm:period*replicas/1000,array:[replicas,replicas],totalPillars:144*replicas*replicas,uniqueSizePairs:new Set(r.sites.map(s=>s.dxNm+','+s.dyNm)).size,dxRangeNm:[Math.min(...r.sites.map(s=>s.dxNm)),Math.max(...r.sites.map(s=>s.dxNm))],dyRangeNm:[Math.min(...r.sites.map(s=>s.dyNm)),Math.max(...r.sites.map(s=>s.dyNm))],canonicalization:'dx>=dy; square pillars theta=0; removes redundant shapes without changing the local Jones prediction'};
r.assumptions[0]='Global-y polarization verified with explicit Ey excitation up to a common phase of pi; x response obtained by swapping rectangular dimensions.';
r.diffraction={firstOrderInSilicaDeg:Math.asin(460.7/(1.4642*3600))*180/Math.PI,firstOrderAfterIdealPlanarExitToAirDeg:Math.asin(460.7/3600)*180/Math.PI,offsetMmFor10mmLensInAir:10*Math.tan(Math.asin(460.7/3600)),note:'Geometric grating equation only. Backside Fresnel reflections/coating and complete optical train not simulated.'};
fs.writeFileSync(path.join(dir,'finalized-result.json'),JSON.stringify(r,null,2));
const columns=['site','column','row','xNm','yNm','dxNm','dyNm','heightNm','thetaDeg','phiXRad','phiYRad','tx','ty','libraryIndex'];
fs.writeFileSync(path.join(dir,'final-pillar-dimensions.csv'),columns.join(',')+'\n'+r.sites.map(s=>columns.map(k=>s[k]).join(',')).join('\n')+'\n');
fs.writeFileSync(path.join(dir,'final-supercell-layout.svg'),`<svg xmlns="http://www.w3.org/2000/svg" width="3.6um" height="3.6um" viewBox="0 0 3600 3600"><title>MPG V3 research candidate. Local-periodic approximation; not fabrication release.</title><g fill="black" transform="translate(0 3600) scale(1 -1)">${polygons.map(p=>'<polygon points="'+p.map(v=>v.map(x=>x.toFixed(1)).join(',')).join(' ')+'"/>').join('')}</g></svg>`);
function ints(v,size){const b=Buffer.alloc(v.length*size);v.forEach((x,i)=>size===2?b.writeInt16BE(x,i*size):b.writeInt32BE(x,i*size));return b;}
function real8(v){const b=Buffer.alloc(8);let e=64;if(!v)return b;while(v>=1){v/=16;e++;}while(v<1/16){v*=16;e--;}b[0]=e;for(let i=1;i<8;i++){v*=256;b[i]=Math.floor(v);v-=b[i];}return b;}
function rec(t,type=0,b=Buffer.alloc(0)){if(b.length%2)b=Buffer.concat([b,Buffer.from([0])]);const h=Buffer.alloc(4);h.writeUInt16BE(b.length+4);h[2]=t;h[3]=type;return Buffer.concat([h,b]);}
const str=s=>Buffer.from(s),stamp=ints([2026,11,26,0,0,0,2026,11,26,0,0,0],2),records=[rec(0,2,ints([600],2)),rec(1,2,stamp),rec(2,6,str('MPG_V3_RESEARCH')),rec(3,5,Buffer.concat([real8(1e-4),real8(1e-10)])),rec(5,2,stamp),rec(6,6,str('MPG_CELL'))];
for(const p of polygons)records.push(rec(8),rec(13,2,ints([1],2)),rec(14,2,ints([0],2)),rec(16,3,ints([...p,p[0]].flatMap(v=>v.map(x=>Math.round(x/db))),4)),rec(17));
records.push(rec(7),rec(5,2,stamp),rec(6,6,str('MPG_ARRAY')),rec(11),rec(18,6,str('MPG_CELL')),rec(19,2,ints([replicas,replicas],2)));
const origin=-period*replicas/2;records.push(rec(16,3,ints([origin,origin,origin+period*replicas,origin,origin,origin+period*replicas].map(x=>Math.round(x/db)),4)),rec(17),rec(7),rec(4));
fs.writeFileSync(path.join(__dirname,'../../layout','MPG-V3-RESEARCH-NOT-FAB-RELEASE.gds'),Buffer.concat(records));
// Build the V3 COMSOL model with the same validated geometry builder as V2.
let source=fs.readFileSync(path.join(__dirname,'../comsol/MpgSupercell.java'),'utf8').replaceAll('MpgSupercell','MpgSupercellV3').replaceAll('v2-library-fit/','v3-fem-300nm/').replace('variant-w100/pillar-dimensions.csv','final-pillar-dimensions.csv').replaceAll('4320','3600').replaceAll('4321','3601');
fs.writeFileSync(path.join(__dirname,'../comsol/MpgSupercellV3.java'),source);
console.log(JSON.stringify({geometry:r.geometry,diffraction:r.diffraction,metrics:r.metrics},null,2));
