// Run from repository root: node docs/test_demo.js
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const dataCtx={window:{}};vm.createContext(dataCtx);vm.runInContext(fs.readFileSync('docs/data.js','utf8'),dataCtx);
const code=fs.readFileSync('docs/app.js','utf8');
const ctx={window:dataCtx.window,document:{getElementById(){throw Error('No DOM expected in numerical tests')}}};
vm.createContext(ctx);vm.runInContext(code.slice(0,code.indexOf('const blue=')),ctx);
const {family,map,summary}=dataCtx.window.ETH_DATA;
const fraction=s=>{const [a,b]=s.split('/').map(Number);return b===undefined?a:a/b};
let checks=0;
function close(a,b){assert(Math.abs(a-b)<2e-12,`${a} vs ${b}`);checks++}
for(const name of ['hamming_grid.csv','boundary_checks.csv']){
  const [head,...lines]=fs.readFileSync('results/'+name,'utf8').trim().split(/\r?\n/),keys=head.split(',');
  for(const line of lines){
    const vals=line.split(','),r=Object.fromEntries(keys.map((k,i)=>[k,vals[i]]));
    const f=family.find(x=>x.n===+r.n&&x.p===r.p);
    const l=fraction(r.lam),v=ctx.hamErrors(f,l);
    close(v.h,fraction(r.hamming_error));close(v.m,fraction(r.modified_error));close(v.b,fraction(r.converse_error));
  }
}
for(const row of map){
 const v0=ctx.mapErrors(row,0);close(v0.v,1-fraction(row.iid_success));close(v0.b,1-fraction(row.converse_iid));
 for(let i=0;i<=100;i++){const v=ctx.mapErrors(row,i/100);assert(v.v+2e-12>=v.b);if(row.certified_all)close(v.v,v.b);checks++}
}
assert.equal(family.length,12);assert.equal(map.length,112);assert.equal(summary.matrices_per_grid,15190);
const html=fs.readFileSync('docs/index.html','utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size);
for(const id of [...code.matchAll(/\$\("([^"]+)"\)/g)].map(x=>x[1]))assert(ids.includes(id),id);
console.log(checks+' numerical/data checks passed; source IDs unique and linked.');
