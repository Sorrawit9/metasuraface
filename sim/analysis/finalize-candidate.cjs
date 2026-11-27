const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const {out:baseOut,root,phase,library,orders,jones,row,fields,invert,matrixMetrics,mul,add,scale,conj,norm,polar,wrap,round}=require('./fit-library.cjs');
const robustWeight=Number(process.argv[2]||0),out=path.join(baseOut,'variant-w'+robustWeight);fs.mkdirSync(out,{recursive:true});
const fits=JSON.parse(fs.readFileSync(path.join(baseOut,'initial-fits.json'),'utf8'));
const fit=fits.find(f=>f.minFeature===90&&f.gap===40&&f.minAmplitude===.85&&f.robustWeight===robustWeight);assert(fit);
const pitch=360,period=4320,db=0.1,replicas=230;
const sites=fit.indices.map((idx,i)=>{const v=library[idx],thetaDeg=round(wrap(phase[i].axisAngleRad)*180/Math.PI%180,1);return {site:i+1,column:i%12,row:Math.floor(i/12),xNm:(i%12+.5)*pitch,yNm:(Math.floor(i/12)+.5)*pitch,dxNm:round(v.dx),dyNm:round(v.dy),heightNm:600,thetaDeg,libraryIndex:idx,tx:v.tx,ty:v.ty,phiXRad:v.phiX,phiYRad:v.phiY,targetPhiXRad:wrap(phase[i].phaseXRad+fit.offset),targetPhiYRad:wrap(phase[i].phaseYRad+fit.offset)};});
function polygon(v){const a=v.thetaDeg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[Math.round((v.xNm+x*v.dxNm/2*c-y*v.dyNm/2*s)/db)*db,Math.round((v.yNm+x*v.dxNm/2*s+y*v.dyNm/2*c)/db)*db]);}
const polygons=sites.map(polygon);
function segmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function overlap(a,b){for(const poly of [a,b])for(let i=0;i<4;i++){const edge=[poly[(i+1)%4][0]-poly[i][0],poly[(i+1)%4][1]-poly[i][1]],axis=[-edge[1],edge[0]],ap=a.map(p=>p[0]*axis[0]+p[1]*axis[1]),bp=b.map(p=>p[0]*axis[0]+p[1]*axis[1]);if(Math.max(...ap)<Math.min(...bp)||Math.max(...bp)<Math.min(...ap))return false;}return true;}
let minGap=Infinity,closestPair;
for(let i=0;i<144;i++)for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
 const c=sites[i].column+dx,r=sites[i].row+dy,j=((r+12)%12)*12+(c+12)%12,sx=Math.floor(c/12)*period,sy=Math.floor(r/12)*period;
 const a=polygons[i],b=polygons[j].map(p=>[p[0]+sx,p[1]+sy]);assert(!overlap(a,b),'Polygon collision');
 let distance=Infinity;for(const [p,q] of [[a,b],[b,a]])for(const v of p)for(let e=0;e<4;e++)distance=Math.min(distance,segmentDistance(v,q[e],q[(e+1)%4]));
 if(distance<minGap){minGap=distance;closestPair=[i+1,j+1];}
}
assert(minGap>=40);
const cells=sites.map(s=>jones(library[s.libraryIndex],s.thetaDeg*Math.PI/180)),metrics=matrixMetrics(cells);
function eigSym(a){a=a.map(r=>r.slice());for(let iter=0;iter<100;iter++){let p=0,q=1;for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)if(Math.abs(a[i][j])>Math.abs(a[p][q]))[p,q]=[i,j];if(Math.abs(a[p][q])<1e-16)break;const angle=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=Math.cos(angle),s=Math.sin(angle),pp=a[p][p],qq=a[q][q],pq=a[p][q];for(let k=0;k<4;k++)if(k!==p&&k!==q){const kp=a[k][p],kq=a[k][q];a[k][p]=a[p][k]=c*kp-s*kq;a[k][q]=a[q][k]=s*kp+c*kq;}a[p][p]=c*c*pp-2*s*c*pq+s*s*qq;a[q][q]=s*s*pp+2*s*c*pq+c*c*qq;a[p][q]=a[q][p]=0;}return a.map((r,i)=>r[i]).sort((a,b)=>a-b);}
const gram=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>metrics.instrumentMatrix.reduce((s,r)=>s+r[i]*r[j],0))),eigen=eigSym(gram);
metrics.singularValues=eigen.map(Math.sqrt);metrics.conditionNumber2=Math.sqrt(eigen[3]/eigen[0]);
metrics.averageLocalIntensityTransmission=cells.reduce((s,c)=>s+(norm(c[0])+2*norm(c[1])+norm(c[2]))/2,0)/144;
const phErrors=sites.flatMap(s=>[Math.atan2(Math.sin(s.phiXRad-s.targetPhiXRad),Math.cos(s.phiXRad-s.targetPhiXRad)),Math.atan2(Math.sin(s.phiYRad-s.targetPhiYRad),Math.cos(s.phiYRad-s.targetPhiYRad))]);
metrics.localPhaseErrorRmsRad=Math.sqrt(phErrors.reduce((s,v)=>s+v*v,0)/phErrors.length);
// Discrete-site DFT Parseval is an algebra check, not an electromagnetic energy test.
let dftSum=0;for(let m=0;m<12;m++)for(let n=0;n<12;n++){let f=[[0,0],[0,0],[0,0]];for(let i=0;i<144;i++){const w=polar(1/144,-2*Math.PI*(m*(i%12)+n*Math.floor(i/12))/12);f=f.map((z,k)=>add(z,mul(w,cells[i][k])));}dftSum+=row(f)[0];}
assert(Math.abs(dftSum-metrics.averageLocalIntensityTransmission)<1e-11);
let rngState=20261126;const random=()=>{rngState=(Math.imul(rngState,1664525)+1013904223)>>>0;return rngState/4294967296;};
const apply=(m,v)=>m.map(r=>r.reduce((s,x,i)=>s+x*v[i],0));
let directJonesError=0,inverseError=0;
for(let t=0;t<400;t++){let ex=[random()-.5,random()-.5],ey=[random()-.5,random()-.5];const power=norm(ex)+norm(ey);ex=scale(ex,1/Math.sqrt(power));ey=scale(ey,1/Math.sqrt(power));const cross=mul(conj(ex),ey),stokes=[1,norm(ex)-norm(ey),2*cross[0],2*cross[1]];
 const measured=orders.slice(0,4).map(([m,n])=>{const [a,b,d]=fields(cells,m,n);return norm(add(mul(a,ex),mul(b,ey)))+norm(add(mul(b,ex),mul(d,ey)));});
 apply(metrics.instrumentMatrix,stokes).forEach((v,i)=>directJonesError=Math.max(directJonesError,Math.abs(v-measured[i])));
 apply(metrics.inverse,measured).forEach((v,i)=>inverseError=Math.max(inverseError,Math.abs(v-stokes[i])));
}
assert(directJonesError<1e-12&&inverseError<1e-11);assert(metrics.conditionNumber2<2.5);
const testStates=[[1,0,0,0],[1,1,0,0],[1,-1,0,0],[1,0,1,0],[1,0,-1,0],[1,0,0,1],[1,0,0,-1]];
const lookup=new Map(library.map(v=>[Math.round(v.dx)+','+Math.round(v.dy),v]));
function errorFor(perturbed){const a=matrixMetrics(perturbed).instrumentMatrix;let sum=0,max=0,count=0;for(const state of testStates){const rec=apply(metrics.inverse,apply(a,state));for(let k=1;k<4;k++){const e=rec[k]/rec[0]-state[k];sum+=e*e;max=Math.max(max,Math.abs(e));count++;}}return {rms:Math.sqrt(sum/count),max};}
let sensitivitySum=0,sensitivityMax=0;for(let trial=0;trial<200;trial++){const perturbed=sites.map(s=>{const dx=s.dxNm+5*(Math.floor(random()*3)-1),dy=s.dyNm+5*(Math.floor(random()*3)-1),v=lookup.get(dx+','+dy);assert(v);return jones(v,(s.thetaDeg+(random()-.5))*Math.PI/180);});const e=errorFor(perturbed);sensitivitySum+=e.rms*e.rms;sensitivityMax=Math.max(sensitivityMax,e.max);}
const systematic=[];for(const delta of [-5,5]){const perturbed=sites.map(s=>jones(lookup.get((s.dxNm+delta)+','+(s.dyNm+delta)),s.thetaDeg*Math.PI/180));systematic.push({widthBiasNm:delta,...errorFor(perturbed)});}
const sensitivity={model:'Library-based local surrogate ONLY, not fabricated tolerance validation; no coupling, thickness, material, wavelength or noise errors',random:{trials:200,independentDimensionPerturbationsNm:[-5,0,5],orientationUniformHalfWidthDeg:.5,rmsNormalizedStokesError:Math.sqrt(sensitivitySum/200),maxAbsoluteNormalizedStokesError:sensitivityMax},systematic};
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const result={status:'RESEARCH CANDIDATE: dimensions matched to public 460.2 nm library; NOT new full-wave validation; NOT release for fabrication',revision:'v2-library-fit',designDate:'2026-11-26',purpose:'Four-channel full-Stokes metasurface polarization grating',targetWavelengthNm:460.7,libraryWavelengthNm:460.2,spectralDifferenceNm:.5,pitchNm:pitch,supercellNm:period,grid:[12,12],pillarHeightNm:600,substrateThicknessUmFromLibraryMetadata:300,materials:{pillar:'TiO2',substrate:'SiO2',metadataRefractiveIndices:{incident:1,pillar:2.483,substrate:1.4642,exit:1}},assumptions:['Transmission amplitudes interpreted as in the reference loader; common phase offset permitted','Piecewise-constant rotated local Jones matrices; Fourier surrogate, NOT a full Maxwell solution of mixed neighbors','Rotation of the library response assumed; not validated on square lattice','No prediction at 460.7 nm; 460.2 nm results are a nearby-wavelength starting point','Substrate material, thickness, interfaces and phase-reference planes must match a fresh solver setup'],fit:{minFeatureNm:90,minAmplitude:.85,boundingCircleGapNm:40,robustWeight,commonPhaseOffsetRad:fit.offset,complexMismatchSum:fit.cost,libraryCandidateCount:fit.candidateCount},geometry:{minimumPolygonGapNm:minGap,closestPair,polygonDatabaseGridNm:db,orientationGridDeg:.1,uniqueSizePairs:new Set(sites.map(s=>s.dxNm+','+s.dyNm)).size,dxRangeNm:[Math.min(...sites.map(s=>s.dxNm)),Math.max(...sites.map(s=>s.dxNm))],dyRangeNm:[Math.min(...sites.map(s=>s.dyNm)),Math.max(...sites.map(s=>s.dyNm))],fullArray:{columns:replicas,rows:replicas,activeSideUm:period*replicas/1000,pillarCount:144*replicas*replicas}},metrics,sensitivity,checks:{directJonesVsStokesMaxError:directJonesError,nominalInverseMaxError:inverseError,discreteParsevalError:Math.abs(dftSum-metrics.averageLocalIntensityTransmission),periodicNeighborCollisionChecked:true},provenance:{repository:'https://github.com/noahrbn/Polarization-Grating-Design',libraryPath:'Pillar libraries/TiO2 Library RCWA/library_full_2020_07_20_20modes_460p2nm_converted.mat',librarySha256:sha(path.join(root,'reference/library-460p2-rcwa.mat')),metadataSha256:sha(path.join(root,'reference/rcwa-460p2-metadata.txt')),license:'Reference repository GPL-3.0; included in ../../reference/LICENSE-GPL-3.0.txt',implementation:'Independent Node.js numeric and GDS writer; no reference source code copied'},sites};
fs.writeFileSync(path.join(out,'candidate-result.json'),JSON.stringify(result,null,2));
const keys=['site','column','row','xNm','yNm','dxNm','dyNm','heightNm','thetaDeg','libraryIndex','tx','ty','phiXRad','phiYRad','targetPhiXRad','targetPhiYRad'];
fs.writeFileSync(path.join(out,'pillar-dimensions.csv'),keys.join(',')+'\n'+sites.map(v=>keys.map(k=>v[k]).join(',')).join('\n')+'\n');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="4.32um" height="4.32um" viewBox="0 0 4320 4320"><title>MPG research candidate at library wavelength 460.2 nm; not fabrication validated</title><g fill="black" transform="translate(0 4320) scale(1 -1)">${polygons.map(p=>'<polygon points="'+p.map(v=>v.map(x=>round(x,1)).join(',')).join(' ')+'"/>').join('')}</g></svg>`;
fs.writeFileSync(path.join(out,'supercell-layout.svg'),svg);
// GDSII stream: nanofabrication research layout, units um with a 0.1 nm database grid.
function int16(values){const b=Buffer.alloc(values.length*2);values.forEach((v,i)=>b.writeInt16BE(v,i*2));return b;}
function int32(values){const b=Buffer.alloc(values.length*4);values.forEach((v,i)=>b.writeInt32BE(v,i*4));return b;}
function real8(value){const b=Buffer.alloc(8);if(!value)return b;const sign=value<0?128:0;value=Math.abs(value);let exponent=64;while(value>=1){value/=16;exponent++;}while(value<1/16){value*=16;exponent--;}b[0]=sign|exponent;for(let i=1;i<8;i++){value*=256;b[i]=Math.floor(value);value-=b[i];}return b;}
function record(type,dtype=0,payload=Buffer.alloc(0)){if(payload.length%2)payload=Buffer.concat([payload,Buffer.from([0])]);const header=Buffer.alloc(4);header.writeUInt16BE(payload.length+4);header[2]=type;header[3]=dtype;return Buffer.concat([header,payload]);}
const str=s=>Buffer.from(s,'ascii'),stamp=int16([2026,11,26,0,0,0,2026,11,26,0,0,0]);
const records=[record(0,2,int16([600])),record(1,2,stamp),record(2,6,str('MPG_RESEARCH_460P2')),record(3,5,Buffer.concat([real8(1e-4),real8(1e-10)])),record(5,2,stamp),record(6,6,str('MPG_CELL'))];
for(const p of polygons){records.push(record(8),record(13,2,int16([1])),record(14,2,int16([0])),record(16,3,int32([...p,p[0]].flatMap(v=>v.map(x=>Math.round(x/db))))),record(17));}
records.push(record(7),record(5,2,stamp),record(6,6,str('MPG_ARRAY')),record(11),record(18,6,str('MPG_CELL')),record(19,2,int16([replicas,replicas])));
const origin=-period*replicas/2;records.push(record(16,3,int32([origin,origin,origin+replicas*period,origin,origin,origin+replicas*period].map(v=>Math.round(v/db)))),record(17),record(7),record(4));
fs.writeFileSync(path.join(__dirname,'../../layout','mpg-v2-library-candidate.gds'),Buffer.concat(records));
console.log(JSON.stringify({robustWeight,geometry:result.geometry,efficiencySurrogate:metrics.selectedOrderSumSurrogate,minDiattenuation:Math.min(...metrics.analyzers.map(v=>v.diattenuation)),conditionNumber2:metrics.conditionNumber2,sensitivity,checks:result.checks},null,2));
