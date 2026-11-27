const {jones,fields}=require('./mpg-math.cjs');
const orders=[[0,1],[1,0],[0,-1],[-1,0],[0,0]],factor=-1/Math.sqrt(1.4642);
function localFields(sites,library){const cells=sites.map(s=>jones(library[s.libraryIndex],s.thetaDeg*Math.PI/180));return orders.map(([m,n])=>{const [a,b,d]=fields(cells,-m,-n);return [a,b,b,d].map(z=>z.map(v=>factor*v));});}
function calibratedFields(sites,base,library,measured){const a=localFields(sites,library),b=localFields(base,library);return measured.map((f,o)=>f.map((z,k)=>z.map((v,j)=>v+(a[o][k][j]-b[o][k][j]))));}
module.exports={orders,factor,localFields,calibratedFields};
