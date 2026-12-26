const r=x=>Math.round(x*100)/100, sum=a=>r(a.reduce((s,x)=>s+x,0));
const fresh=()=>({w:[{id:'w1',n:'Tunai',a:0}],c:['Kebutuhan','Hiburan','Transportasi','Kuliah','Lainnya'],acc:[],tx:[],pos:[{id:'darurat',n:'Dana Darurat',fix:1},{id:'hiburan',n:'Dana Hiburan',fix:1},{id:'trading',n:'Dana Trading',fix:1}],lim:{w:0,m:0},ev:{},dark:false});
const wallet=(S,id,to='9999')=>sum([S.w.find(w=>w.id===id).a,...S.tx.filter(t=>t.d<=to).map(t=>{
 if(t.t==='tf')return (t.to===id?t.amt:0)-(t.w===id?t.amt:0);
 return t.w!==id?0:t.t==='in'||t.t==='wd'?t.amt:t.t==='out'||t.t==='dep'?-t.amt:0})]);
const total=(S,to)=>sum(S.w.map(w=>wallet(S,w.id,to)));
const usdDelta=t=>t.t==='dep'?t.usd:t.t==='wd'?-t.usd:t.t==='pl'?t.usd:0;
const account=(S,id)=>sum([S.acc.find(a=>a.id===id).a,...S.tx.filter(t=>t.acc===id).map(usdDelta)]);
const posBal=(S,id)=>sum(S.tx.map(t=>t.t==='al'?(t.to===id?t.amt:0)-(t.from===id?t.amt:0):t.t==='dep'&&id==='trading'?-(t.fp||0):0));
const free=S=>r(total(S)-sum(S.pos.map(p=>posBal(S,p.id))));
const byDate=(a,b)=>a.d.localeCompare(b.d)||a.id-b.id;
function stats(S,id){
 const accs=S.acc.filter(a=>!id||a.id===id), tx=S.tx.filter(t=>accs.some(a=>a.id===t.acc)).sort(byDate);
 let bal=sum(accs.map(a=>a.a)),cum=0,peak=0,pb=bal,dd=0,pct=0,n=0,win=0;
 for(const t of tx){bal=r(bal+usdDelta(t));
  if(t.t==='pl'){n++;if(t.usd>0)win++;cum=r(cum+t.usd)}
  if(cum>=peak){peak=cum;pb=bal}
  else{const x=r(peak-cum);dd=Math.max(dd,x);if(pb>0)pct=Math.max(pct,x/pb*100)}}
 return {bal,pl:cum,n,win:n?win/n*100:0,dd,pct}}
// Deposit memakai pos Dana Trading lebih dulu; hasilnya ditolak bila ada saldo minus
function apply(S,id,t){
 const N={...S,tx:S.tx.filter(x=>x.id!==id)};
 if(t){t={...t};if(t.t==='dep')t.fp=Math.max(0,Math.min(t.amt,posBal(N,'trading')));N.tx.push(t)}
 const bad=N.w.find(w=>wallet(N,w.id)<0)||N.acc.find(a=>account(N,a.id)<0)||N.pos.find(p=>posBal(N,p.id)<0);
 if(bad)throw Error('Saldo '+bad.n+' tidak cukup.');
 return N}
const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
function range(p,off=0,now=new Date()){
 let y=now.getFullYear(),m=now.getMonth(),a,b;
 if(p==='w'){a=new Date(y,m,now.getDate()-(now.getDay()+6)%7+off*7);b=new Date(a.getFullYear(),a.getMonth(),a.getDate()+6)}
 else{const k={m:1,q:3,y:12}[p],s=Math.floor(m/k)*k+off*k;a=new Date(y,s,1);b=new Date(y,s+k,0)}
 return [iso(a),iso(b)]}
const flow=(S,[a,b])=>{const x=S.tx.filter(t=>t.d>=a&&t.d<=b),f=k=>sum(x.filter(t=>t.t===k).map(t=>t.amt)),p=x.filter(t=>t.t==='pl');return {in:f('in'),out:f('out'),pl:sum(p.map(t=>t.usd)),n:p.length}};
if(typeof module!=='undefined')module.exports={fresh,wallet,total,account,posBal,free,stats,apply,range,flow};
