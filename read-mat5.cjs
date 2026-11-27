// Minimal MATLAB v5 numeric-array reader; no external packages.
const fs=require('fs'),zlib=require('zlib');
function readMat(file){
 const input=fs.readFileSync(file);if(input.toString('ascii',126,128)!=='IM')throw Error('Expected little-endian MAT v5');
 const variables={};
 function tag(buffer,offset){
  const word=buffer.readUInt32LE(offset),small=word>>>16;
  if(small)return {type:word&65535,length:small,data:buffer.subarray(offset+4,offset+4+small),next:offset+8};
  const length=buffer.readUInt32LE(offset+4),type=word;
  return {type,length,data:buffer.subarray(offset+8,offset+8+length),next:offset+8+(type===15?length:Math.ceil(length/8)*8)};
 }
 function numbers(t){const types={1:[1,'readInt8'],2:[1,'readUInt8'],3:[2,'readInt16LE'],4:[2,'readUInt16LE'],5:[4,'readInt32LE'],6:[4,'readUInt32LE'],7:[4,'readFloatLE'],9:[8,'readDoubleLE']};
  if(!types[t.type])throw Error('Unsupported numeric data type '+t.type);const [size,reader]=types[t.type];return Array.from({length:t.length/size},(_,i)=>t.data[reader](i*size));}
 function parse(buffer,start=0){let offset=start;while(offset+8<=buffer.length){const t=tag(buffer,offset);offset=t.next;if(t.type===15){parse(zlib.inflateSync(t.data));continue;}if(t.type!==14)continue;
   let p=0;const flags=tag(t.data,p);p=flags.next;const dimensions=tag(t.data,p);p=dimensions.next;const name=tag(t.data,p);p=name.next;
   const key=name.data.toString('utf8'),real=tag(t.data,p);p=real.next;
   variables[key]={dimensions:numbers(dimensions),values:numbers(real),complex:!!(flags.data.readUInt32LE(0)&2048)};
   if(variables[key].complex)variables[key].imag=numbers(tag(t.data,p));
  }}parse(input,128);return variables;
}
if(require.main===module){const v=readMat(process.argv[2]);for(const [k,a] of Object.entries(v))console.log(k,JSON.stringify({dimensions:a.dimensions,complex:a.complex,min:Math.min(...a.values),max:Math.max(...a.values),first:a.values.slice(0,5)}));fs.writeFileSync(process.argv[3]||process.argv[2]+'.json',JSON.stringify(v));}
module.exports=readMat;
