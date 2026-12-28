"use strict";
const $=id=>document.getElementById(id),DATA=window.ETH_DATA;
const frac=s=>{if(s==null)return null;const [a,b]=String(s).split("/").map(Number);return b===undefined?a:a/b;};
const pct=(v,d=2)=>(100*v).toFixed(d)+"%";
const round=(v,d=4)=>Number(v).toFixed(d);
const clamp=v=>Math.max(0,Math.min(1,v));
const EPS=1e-12;
function success(c,p,l){
  let u=frac(c.u),g=frac(c.g);
  return Math.max((1-l)*u+l*(1-p),g===null?0:(1-l)*g+l);
}
function hamErrors(f,l){
  const p=frac(f.p),h=clamp(1-success(f.h,p,l)),m=clamp(1-success(f.m,p,l));
  return {h,m,b:Math.min(h,m)};
}
function mapErrors(f,l){
  const p=frac(f.p);
  return {v:clamp(1-success({u:f.iid_success,g:f.high_intercept},p,l)),
    b:clamp(1-success({u:f.converse_iid,g:f.converse_high_intercept},p,l))};
}
function sample(xs,fn){return xs.map(x=>[x,fn(x)]);}
function chart(svg,series,opts={}){
  const small=!!opts.small,W=small?480:800,H=small?250:380;
  const a=small?47:63,z=W-20,t=22,b=H-45;
  const maxVal=Math.max(...series.flatMap(s=>s.points.map(p=>p[1])),.001);
  const order=10**Math.floor(Math.log10(maxVal)),step=[1,2,2.5,5,10].map(x=>x*order).find(x=>x>=maxVal/4)||order;
  const yMax=Math.ceil(maxVal/step)*step;
  const X=x=>a+x*(z-a),Y=y=>b-y/yMax*(b-t);
  let s='<g fill="#526a76" font-size="'+(small?11:12)+'">';
  for(let i=0;i<=4;i++){
    const v=i*yMax/4,y=Y(v);
    s+='<line x1="'+a+'" x2="'+z+'" y1="'+y+'" y2="'+y+'" stroke="#e0e7ea"/><text text-anchor="end" x="'+(a-8)+'" y="'+(y+4)+'">'+(v*100).toFixed(yMax<.06?2:0)+'%</text>';
  }
  for(let i=0;i<=5;i++){const x=X(i/5);s+='<line x1="'+x+'" x2="'+x+'" y1="'+t+'" y2="'+b+'" stroke="#eef2f3"/><text text-anchor="middle" x="'+x+'" y="'+(b+19)+'">'+(i/5).toFixed(1)+'</text>';}
  s+='<text text-anchor="middle" x="'+((a+z)/2)+'" y="'+(H-6)+'">Correlation λ</text>';
  if(!small)s+='<text x="15" y="'+((t+b)/2)+'" transform="rotate(-90 15 '+((t+b)/2)+')" text-anchor="middle">Entanglement infidelity</text>';
  s+='</g><path d="M'+a+' '+t+'V'+b+'H'+z+'" fill="none" stroke="#9db1b9"/>';
  if(opts.threshold!==undefined){let x=X(opts.threshold);s+='<path d="M'+x+' '+t+'V'+b+'" stroke="#9d793c" stroke-dasharray="5 5" fill="none"/><text font-size="11" fill="#785722" x="'+(x+7)+'" y="16">λ* '+round(opts.threshold,3)+'</text>';}
  for(const set of series){s+='<polyline points="'+set.points.map(p=>X(p[0]).toFixed(2)+','+Y(p[1]).toFixed(2)).join(' ')+'" fill="none" stroke="'+set.color+'" stroke-width="'+(set.dash?2.8:3.8)+'" stroke-linejoin="round" stroke-linecap="round" '+(set.dash?'stroke-dasharray="7 6"':'')+'/>'; }
  if(opts.marker!==undefined){const x=X(opts.marker);s+='<path d="M'+x+' '+t+'V'+b+'" stroke="#405767" stroke-width="1.5" fill="none"/>';for(const set of series){const v=set.at(opts.marker);s+='<circle cx="'+x+'" cy="'+Y(v)+'" r="5" stroke="white" stroke-width="1.4" fill="'+set.color+'"/>';}}
  svg.innerHTML=s;
}
const blue="#23758e",amber="#bb6d25",dash="#263b47";
let lambda=.75,selectedN=7,selectedK=4;
function family(){return DATA.family.find(x=>x.n===Number($("size").value)&&x.p===$("noise").value);}
function renderFamily(){
  let f=family(),p=frac(f.p),t=frac(f.lam_star),e=hamErrors(f,lambda),equal=Math.abs(lambda-t)<EPS;
  $("corrValue").textContent=round(lambda,lambda===t?6:3);
  $("hError").textContent=pct(e.h);$("mError").textContent=pct(e.m);$("optError").textContent=pct(e.b);$("threshold").textContent=round(t,4);
  $("winner").textContent=equal?"Both codes attain the bound":lambda<t?"Ordinary Hamming attains bound":"Modified code attains bound";
  $("plotLabel").textContent=f.n+" physical / "+f.k+" logical · p="+pct(p,0);
  const xs=[...new Set([...Array.from({length:201},(_,i)=>i/200),t])].sort((a,b)=>a-b);
  const curves=[{color:blue,key:"h"},{color:amber,key:"m"},{color:dash,key:"b",dash:true}].map(s=>({...s,at:l=>hamErrors(f,l)[s.key],points:sample(xs,l=>hamErrors(f,l)[s.key])}));
  chart($("plot"),curves,{threshold:t,marker:lambda});
  $("chart-description").textContent=`At λ=${round(lambda,4)}, standard infidelity is ${pct(e.h,4)} and modified infidelity is ${pct(e.m,4)}. The exact lower bound on infidelity is ${pct(e.b,4)} and at least one encoding reaches it. Values are computed from audited coefficients; the slider is a visualization.`;
  let gap=100*Math.abs(e.h-e.m);
  $("comparison-title").textContent=equal?"Both encodings reach the same theoretical optimum":(lambda<t?"Ordinary Hamming is certified optimal":"Modified phase code is certified optimal");
  $("comparison-copy").textContent=equal?"At the crossover one single-flip pattern and the shared flip have the same probability. Both constructions meet the converse.":`At this λ, the ${lambda<t?"ordinary":"modified"} encoding lowers whole-block infidelity by ${gap.toFixed(4)} percentage points compared with the other encoding. ${lambda<t?"The individual phase errors still dominate.":"Detecting the more likely shared flip is worth the sacrificed singleton."} This is a fixed-k result, not a per-qubit guarantee.`;
  document.querySelectorAll("[data-lambda]").forEach(x=>x.classList.toggle("active",Math.abs(lambda-Number(x.dataset.lambda))<EPS));
  $("at-threshold").classList.toggle("active",equal);
  $("syndrome-size").textContent=f.r+" check bits · "+(1<<f.r)+" labels";
  function renderCols(cols,root){$(root).innerHTML=cols.map((c,i)=>`<div class="column ${c===0?"bare":""}" aria-label="Qubit ${i+1}, syndrome ${c.toString(2).padStart(f.r,"0")}"><small>q${i+1}${c===0?" · bare":""}</small><code>${c.toString(2).padStart(f.r,"0")}</code></div>`).join("");}
  renderCols(f.h.cols,"ordinary-columns");renderCols(f.m.cols,"modified-columns");
  const xor=cols=>cols.reduce((a,c)=>a^c,0).toString(2).padStart(f.r,"0");
  $("ordinary-syn").textContent=xor(f.h.cols);$("modified-syn").textContent=xor(f.m.cols);
  const one=(1-lambda)*p*(1-p)**(f.n-1),shared=(1-lambda)*p**f.n+lambda*p,max=Math.max(one,shared,1e-20);
  $("singleProb").textContent=pct(one,5);$("sharedProb").textContent=pct(shared,5);
  $("singleBar").style.width=(100*one/max)+"%";$("sharedBar").style.width=(100*shared/max)+"%";
  $("likelihood-note").textContent=equal?"Equal probability at the crossover.":"Bars are scaled to the larger of these two individual pattern probabilities; they do not sum to one.";
}
function setLam(l){lambda=clamp(l);$("corr").value=String(lambda);renderFamily();}
$("corr").addEventListener("input",()=>{lambda=Number($("corr").value);renderFamily();});
$("size").addEventListener("change",renderFamily);$("noise").addEventListener("change",renderFamily);
document.querySelectorAll("[data-lambda]").forEach(x=>x.addEventListener("click",()=>setLam(Number(x.dataset.lambda))));
$("at-threshold").addEventListener("click",()=>setLam(frac(family().lam_star)));
function mapRow(n,k){return DATA.map.find(x=>x.n===n&&x.k===k&&x.p===$("map-noise").value);}
function renderMap(){
  const rows=DATA.map.filter(x=>x.p===$("map-noise").value);
  let html='<div class="axis">n ↓<br>k →</div>';
  for(let k=1;k<=7;k++)html+='<div class="axis">'+k+'</div>';
  for(let n=2;n<=8;n++){html+='<div class="axis">'+n+'</div>';for(let k=1;k<=7;k++){let r=rows.find(x=>x.n===n&&x.k===k);if(!r){html+='<div class="empty" aria-hidden="true"></div>';continue;}let c=r.certified_all?'cert':r.certified_iid?'partial':'gap';let title=`n=${n}, k=${k}: ${r.certified_all?'certified for all correlations':r.certified_iid?'certified at independent noise, not throughout':'positive gap at independent noise'}${r.switch_encoder?', switch required':''}`;html+=`<button class="${c} ${selectedN===n&&selectedK===k?'chosen':''}" data-n="${n}" data-k="${k}" aria-label="${title}" title="${title}" aria-pressed="${selectedN===n&&selectedK===k}">${r.switch_encoder?'↔':'•'}</button>`;}}
  $("matrix").innerHTML=html;
  $("matrix").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{selectedN=Number(b.dataset.n);selectedK=Number(b.dataset.k);renderMap();$("matrix").querySelector(`[data-n="${selectedN}"][data-k="${selectedK}"]`).focus();}));
  const f=mapRow(selectedN,selectedK),t=frac(f.breakpoint),e0=mapErrors(f,0);
  $("map-pair").textContent=`n=${f.n}, k=${f.k}`;$("map-count").textContent=f.matrices.toLocaleString("en-US");$("map-break").textContent=round(t,4);$("map-gap").textContent=(100*(e0.v-e0.b)).toFixed(4)+" pp";$("map-switch").textContent=f.switch_encoder?"Yes":"No; recovery may change";
  $("map-badge").textContent=f.certified_all?"Certified throughout":f.certified_iid?"Certified at λ=0":"Gap at λ=0";
  $("map-badge").className="pill "+(f.certified_all?"good":f.certified_iid?"":"bad");
  const xs=[...new Set([...Array.from({length:101},(_,i)=>i/100),t])].sort((a,b)=>a-b);
  chart($("mapplot"),[{color:blue,points:sample(xs,l=>mapErrors(f,l).v)},{color:dash,dash:true,points:sample(xs,l=>mapErrors(f,l).b)}],{small:true});
  $("map-caption").textContent=f.certified_all?"Best linear code attains the converse for every λ. The unrestricted optimum is therefore certified for this model.":"A positive separation at some λ leaves the unrestricted optimum unknown. This graph compares the best linear-code error to the converse, not an achievable unrestricted optimum.";
}
$("map-noise").addEventListener("change",renderMap);
renderFamily();renderMap();
