const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path='C:/Users/User/.codex/visualizations/2026/11/14/01a1d912-e20c-7d41-9b89-e2891ed79707/mpg-stokes-design.html';
const html=fs.readFileSync(path,'utf8');
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function element(){return {textContent:'',style:{},attributes:{},setAttribute(k,v){this.attributes[k]=v;},addEventListener(k,f){this[k]=f;}};}
const entries={};function get(k){return entries[k]??=element();}
const root={getBoundingClientRect:()=>({width:736}),querySelector:get};
for(let i=0;i<4;i++)get('[data-channel="'+i+'"]').querySelector=k=>get(i+':'+k);
const sandbox={document:{getElementById:()=>root},window:{addEventListener(){}},ResizeObserver:class{observe(){}},Math,Object};
vm.runInNewContext(code,sandbox);
const expected={unpolarized:[1,0,0,0],H:[1,1,0,0],V:[1,-1,0,0],D:[1,0,1,0],A:[1,0,-1,0],plus:[1,0,0,1],minus:[1,0,0,-1]};
for(const [key,values] of Object.entries(expected)){
  get('[data-input]').value=key;get('[data-input]').change();
  values.forEach((v,i)=>assert(Math.abs(Number(get('[data-result="'+i+'"]').textContent)-v)<1e-8));
  for(let i=0;i<4;i++)assert(parseFloat(get(i+':[data-power]').textContent)>0);
}
root.getBoundingClientRect=()=>({width:320});
vm.runInNewContext(code,sandbox);
assert.equal(get('.optics').attributes.viewBox,'0 0 320 240');
assert(!html.includes('\\"'));
console.log('PASS: seven input states, four reconstructed Stokes values, positive channel powers, 320px geometry, script execution.');
