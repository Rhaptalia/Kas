let S=fresh(),page=0,db,F={a:'',b:'',c:'',w:''},per='m',off=0,accF='';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
const rp=n=>'Rp'+Math.round(n).toLocaleString('id-ID'),us=n=>'$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const today=()=>range('w',0)&&new Date().toLocaleDateString('sv');
const name=(l,id)=>l.find(x=>x.id===id)?.n??'Dana bebas';
const sign=(n,f)=>`<b class="${n<0?'down':'up'}">${f(n)}</b>`;
const line=(a,b)=>`<div class="row"><span>${a}</span><span>${b}</span></div>`,card=x=>`<div class="card">${x}</div>`;
let acts=[];const btn=(l,fn,cls='')=>`<button class="${cls}" data-i="${acts.push(fn)-1}">${l}</button>`;
function save(N){const t=db.transaction('k','readwrite');t.objectStore('k').put(N,'s');t.oncomplete=()=>{S=N;draw()};t.onerror=t.onabort=()=>alert('Gagal menyimpan data.')}
function form(title,fields,done){
 const d=$('dialog');
 d.innerHTML=`<form><h2>${title}</h2>${fields.map(([k,l,type,v,o])=>`<label>${l}${type==='select'?`<select name="${k}">${o.map(([i,n])=>`<option value="${esc(i)}"${i===v?' selected':''}>${esc(n)}</option>`).join('')}</select>`:`<input name="${k}" type="${type}" value="${esc(v)}" ${type==='number'?'step="any" inputmode="decimal"':''} ${k==='note'?'':'required'}>`}</label>`).join('')}<div class="btns"><button class="p">Simpan</button><button type="button" id="x">Batal</button></div></form>`;
 $('#x').onclick=()=>d.close();
 d.firstChild.onsubmit=e=>{e.preventDefault();try{const o=Object.fromEntries(new FormData(e.target));for(const k in o)o[k]=o[k].trim();done(o);d.close()}catch(x){alert(x.message)}};
 d.open||d.showModal()}
const need=(c,m)=>{if(!c)throw Error(m)};
const num=(v,min)=>{const n=Number(v);need(v!==''&&Number.isFinite(n)&&(min===undefined||n>=min),'Angka tidak valid.');return n};
const pos=v=>{const n=num(v,0);need(n>0,'Jumlah harus lebih dari 0.');return n};
const TYPES={in:'Pemasukan',out:'Pengeluaran',tf:'Transfer dompet',dep:'Deposit trading',wd:'Withdrawal trading',pl:'Posisi trading',al:'Pindah pos dana'};
function edit(type,t={}){
 if(['dep','wd','pl'].includes(type)&&!S.acc.length)return alert('Tambah akun trading dulu di menu Trading.');
 if(type==='tf'&&S.w.length<2)return alert('Tambah dompet kedua di Pengaturan.');
 const opt=l=>l.map(x=>[x.id,x.n]),W=(k,l)=>[k,l,'select',t[k],opt(S.w)],A=['acc','Akun','select',t.acc,opt(S.acc)],amt=['amt','Jumlah (Rp)','number',t.amt],usd=['usd',type==='pl'?'Profit/loss USD (rugi pakai minus)':'Jumlah (USD)',type==='pl'?'text':'number',t.usd],P=(k,l)=>[k,l,'select',t[k]??'',[['','Dana bebas'],...opt(S.pos)]];
 const f={in:[W('w','Ke dompet'),amt],out:[W('w','Dari dompet'),['cat','Kategori','select',t.cat,S.c.map(c=>[c,c])],amt],tf:[W('w','Dari'),W('to','Ke'),amt],dep:[W('w','Dari dompet'),A,amt,usd],wd:[A,W('w','Ke dompet'),usd,amt],pl:[A,['inst','Instrumen','text',t.inst??'XAUUSD'],usd],al:[P('from','Dari'),P('to','Ke'),amt]}[type];
 form((t.id?'Ubah ':'')+TYPES[type],[['d','Tanggal','date',t.d??today()],...f,['note',type==='pl'?'Catatan strategi':'Catatan','text',t.note]],o=>{
  const n={...o,t:type,id:t.id??Date.now()};
  if('amt' in n){n.amt=Math.round(pos(n.amt));need(n.amt>0,'Jumlah minimal Rp1.')}
  if('usd' in n){n.usd=Math.round((type==='pl'?num(n.usd.replace(',','.')):pos(n.usd))*100)/100;need(type==='pl'||n.usd>0,'Jumlah minimal $0.01.')}
  if(type==='tf')need(n.w!==n.to,'Dompet asal dan tujuan harus berbeda.');
  if(type==='al')need(n.from!==n.to,'Pos asal dan tujuan harus berbeda.');
  const N=apply(S,t.id,n);
  if(type==='out'){for(const [p,l,label] of [['w',N.lim.w,'mingguan'],['m',N.lim.m,'bulanan']]){const g=range(p,0,new Date(n.d+'T00:00'));if(l&&flow(N,g).out>l)alert('Peringatan: batas '+label+' terlampaui.')}}
  save(N)})}
const del=t=>()=>{if(confirm('Hapus catatan ini?'))try{save(apply(S,t.id))}catch(e){alert(e.message)}};
function list(tx){return tx.sort((a,b)=>byDate(b,a)).map(t=>{
 const what={in:name(S.w,t.w),out:`${t.cat}, ${name(S.w,t.w)}`,tf:`${name(S.w,t.w)} ke ${name(S.w,t.to)}`,dep:`${name(S.w,t.w)} ke ${name(S.acc,t.acc)}`,wd:`${name(S.acc,t.acc)} ke ${name(S.w,t.w)}`,pl:`${t.inst}, ${name(S.acc,t.acc)}`,al:`${name(S.pos,t.from)} ke ${name(S.pos,t.to)}`}[t.t];
 return card(line(`<b>${TYPES[t.t]}</b><small>${t.d}, ${esc(what)}${t.note?', '+esc(t.note):''}</small>`,t.t==='pl'?sign(t.usd,us):rp(t.amt)+(t.usd?`<small>${us(t.usd)}</small>`:''))+`<div class="btns">${btn('Ubah',()=>edit(t.t,t))}${btn('Hapus',del(t))}</div>`)}).join('')||card('Belum ada catatan.')}
function bars(labels,series){const max=Math.max(1,...series.flat()),w=320/labels.length;return `<svg viewBox="0 0 320 120">${labels.map((l,i)=>series.map((s,j)=>`<rect x="${i*w+6+j*(w-12)/series.length}" y="${100-Math.max(0,s[i])/max*95}" width="${(w-14)/series.length}" height="${Math.max(0,s[i])/max*95}" opacity="${1-j*.6}"><title>${rp(s[i])}</title></rect>`).join('')+`<text x="${i*w+w/2}" y="114" text-anchor="middle">${l}</text>`).join('')}</svg><small>Tertinggi: ${rp(max)}</small>`}
const goals=()=>S.pos.map(p=>{const b=posBal(S,p.id),pc=p.target?b/p.target*100:0;return card(line(esc(p.n),`<b>${rp(b)}</b>`)+(p.target?`<progress max="100" value="${pc}"></progress><small>${pc.toFixed(0)}% dari ${rp(p.target)}</small>`:'')+`<div class="btns">${btn(p.target?'Ubah target':'Pasang target',()=>goal(p))}${p.fix?'':btn('Hapus',()=>drop('pos',p,S.tx.some(t=>t.from===p.id||t.to===p.id)))}</div>`)}).join('');
function goal(p){form(p?'Target '+esc(p.n):'Target baru',[['n','Nama','text',p?.n],['target','Target (Rp)','number',p?.target]],o=>{const x={...p,id:p?.id??'p'+Date.now(),n:o.n,target:pos(o.target)};need(o.n,'Nama wajib diisi.');save({...S,pos:p?S.pos.map(q=>q.id===p.id?x:q):[...S.pos,x]})})}
function item(key,x){const bal=key==='w'||key==='acc';form(x?'Ubah':'Tambah',[['n','Nama','text',x?.n],...(bal?[['a',key==='w'?'Saldo awal (Rp)':'Saldo awal (USD)','number',x?.a??0]]:[])],o=>{need(o.n,'Nama wajib diisi.');const v={id:x?.id??key+Date.now(),n:o.n,a:num(o.a,0)},N={...S,[key]:x?S[key].map(y=>y.id===x.id?v:y):[...S[key],v]};apply(N);save(N)})}
function drop(key,x,used){if(used)return alert('Masih dipakai di riwayat, tidak bisa dihapus.');if(confirm('Hapus '+(x.n??x)+'?'))save({...S,[key]:S[key].filter(y=>y!==x)})}
const summary=id=>{const s=stats(S,id);return card(line('Saldo akun',us(s.bal))+line('Total profit/loss',sign(s.pl,us))+line('Win rate',s.win.toFixed(1)+'%')+line('Jumlah transaksi',s.n)+line('Drawdown maksimum',`${us(s.dd)} (${s.pct.toFixed(1)}%)`))};
function wealth(){
 const last=S.tx.filter(t=>t.t==='dep'||t.t==='wd').sort(byDate).pop(),kurs=S.kurs||(last?Math.round(last.amt/last.usd):0),usd=sum(S.acc.map(a=>account(S,a.id)));
 const parts=[['Dompet (dana bebas)',Math.max(0,free(S))],['Tabungan (target)',sum(S.pos.filter(p=>!p.fix).map(p=>posBal(S,p.id)))],...S.pos.filter(p=>p.fix).map(p=>[p.n,posBal(S,p.id)]),['Akun trading',usd*kurs]];
 const all=sum(parts.map(p=>p[1])),col=['#14808f','#e0a526','#c4453c','#8a5cc2','#3f9a5a','#3b6fd1'];let at=0;
 const stops=parts.map((p,i)=>`${col[i]} ${at}% ${at+=all?p[1]/all*100:0}%`).join();
 return '<h2>Total kekayaan saat ini</h2>'+card(`<div class="big">${rp(all)}</div>`+(all?`<div role="img" aria-label="Diagram pie pembagian kekayaan" style="width:200px;height:200px;border-radius:50%;margin:12px auto;background:conic-gradient(${stops})"></div>`:'<small>Belum ada saldo.</small>')+parts.map((p,i)=>line(`<b style="color:${col[i]}">\u25CF</b> ${esc(p[0])}`,`${all?(p[1]/all*100).toFixed(1):0}%<small>${rp(p[1])}</small>`)).join('')+(free(S)<0?'<small class="down">Alokasi pos melebihi saldo dompet, angka belum akurat.</small>':'')+`<label>Kurs 1 USD (Rp)<input type="number" id="kurs" inputmode="decimal" value="${kurs||''}"></label>`+(usd&&!kurs?'<small class="down">Isi kurs agar akun trading ikut terhitung.</small>':''))}
function recap(m){
 const end=m+'-31',T={...S,tx:S.tx.filter(t=>t.d<=end)},tx=T.tx.filter(t=>t.d>=m+'-01').sort(byDate),f=flow(S,[m+'-01',end]);
 const last=T.tx.filter(t=>t.t==='dep'||t.t==='wd').sort(byDate).pop(),kurs=S.kurs||(last?last.amt/last.usd:0);
 const parts=[['Dompet (dana bebas)',Math.max(0,free(T))],['Tabungan (target)',sum(S.pos.filter(p=>!p.fix).map(p=>posBal(T,p.id)))],...S.pos.filter(p=>p.fix).map(p=>[p.n,posBal(T,p.id)]),['Akun trading',sum(S.acc.map(a=>account(T,a.id)))*kurs]];
 const all=sum(parts.map(p=>p[1])),col=['#14808f','#e0a526','#c4453c','#8a5cc2','#3f9a5a','#3b6fd1'];
 const pages=[];let c,y;
 const page=()=>{const cv=document.createElement('canvas');cv.width=1240;cv.height=1754;c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,1240,1754);pages.push(cv);y=100};
 const text=(a,x,yy,size=26,bold='',color='#13262b',align='left')=>{c.font=`${bold} ${size}px sans-serif`;c.fillStyle=color;c.textAlign=align;c.fillText(a,x,yy)};
 const row=(a,b,bold)=>{if(y>1660)page();text(a.length>62?a.slice(0,61)+'…':a,80,y,26,bold);text(b,1160,y,26,bold,'#13262b','right');c.fillStyle='#d3dfe0';c.fillRect(80,y+14,1080,1);y+=48};
 const head=a=>{if(y>1560)page();y+=30;text(a,80,y,32,'bold','#14505c');y+=52};
 page();text('Rekap Keuangan Bulanan',80,y,46,'bold','#14505c');y+=44;text('Periode '+new Date(m+'-01T00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'})+', dibuat '+today(),80,y);
 head('Posisi kekayaan akhir periode: '+rp(all));
 let at=-Math.PI/2;const top=y;
 parts.forEach(([n,v],i)=>{const q=all?v/all:0;c.fillStyle=col[i];if(q){c.beginPath();c.moveTo(280,top+200);c.arc(280,top+200,200,at,at+=q*2*Math.PI);c.fill()}
  c.fillRect(540,top+30+i*62,26,26);text(n,584,top+52+i*62);text((q*100).toFixed(1)+'%  '+rp(v),1160,top+52+i*62,26,'bold','#13262b','right')});
 y=top+440;
 head('Ringkasan');row('Total pemasukan',rp(f.in));row('Total pengeluaran',rp(f.out));row('Selisih',rp(f.in-f.out),'bold');
 for(const p of S.pos)row('Masuk bersih ke '+p.n,rp(posBal({...S,tx},p.id)));
 const tot=k=>sum(tx.filter(t=>t.t===k).map(t=>t.amt));row('Deposit trading',rp(tot('dep')));row('Withdrawal trading',rp(tot('wd')));row('Profit/loss trading',us(f.pl));
 head('Rincian transaksi');
 for(const t of tx)row(`${t.d.slice(8)}  ${TYPES[t.t]}: ${t.cat??t.inst??(t.t==='al'?name(S.pos,t.from)+' ke '+name(S.pos,t.to):t.t==='tf'?name(S.w,t.w)+' ke '+name(S.w,t.to):name(S.w,t.w))}${t.note?' ('+t.note+')':''}`,t.t==='pl'?us(t.usd):(t.t==='out'?'-':'')+rp(t.amt));
 if(!tx.length)row('Belum ada transaksi di bulan ini.','');
 pdf(pages,'rekap-'+m+'.pdf')}
// PDF sederhana: satu gambar JPEG per halaman A4
function pdf(pages,file){
 const parts=[],off=[];let len=0;const put=x=>{const b=typeof x==='string'?new TextEncoder().encode(x):x;parts.push(b);len+=b.length};
 const obj=(n,dict,data)=>{off[n]=len;put(`${n} 0 obj\n${dict}\n`);if(data){put('stream\n');put(data);put('\nendstream\n')}put('endobj\n')};
 put('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>3+i*3+' 0 R').join(' ')}]>>`);
 pages.forEach((cv,i)=>{const n=3+i*3,img=Uint8Array.from(atob(cv.toDataURL('image/jpeg',.9).split(',')[1]),x=>x.charCodeAt(0)),draw='q 595 0 0 842 0 0 cm /I Do Q';
  obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);obj(n+1,`<</Length ${draw.length}>>`,draw);
  obj(n+2,`<</Type/XObject/Subtype/Image/Width 1240/Height 1754/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>`,img)});
 const x=len;put(`xref\n0 ${off.length}\n0000000000 65535 f \n${off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'application/pdf'}));a.download=file;a.click()}
const pages=[
['Beranda',()=>{const now=range('m'),m=flow(S,now),ms=[-5,-4,-3,-2,-1,0].map(i=>range('m',i)),tg=S.pos.filter(p=>p.target),have=tg.reduce((a,p)=>a+posBal(S,p.id),0),want=tg.reduce((a,p)=>a+p.target,0);
 return `<div class="card hero"><small>Total saldo pribadi</small><div class="big">${rp(total(S))}</div>`+S.w.map(w=>line(esc(w.n),rp(wallet(S,w.id)))).join('')+`</div><div class="grid">${card('<small>↓ Masuk bulan ini</small>'+sign(m.in,rp))}${card('<small>↑ Keluar bulan ini</small><b class="down">'+rp(m.out)+'</b>')}</div>`+card([['w','minggu'],['m','bulan']].map(([p,l])=>S.lim[p]?line('Sisa batas '+l+' ini',sign(S.lim[p]-flow(S,range(p)).out,rp)):'').join('')||'<small>Batas pengeluaran belum diatur.</small>')+head('Kekayaan bersih','Laporan')+card(bars(ms.map(g=>g[0].slice(5,7)+'/'+g[0].slice(2,4)),[ms.map(g=>total(S,g[1]))]))+head('Trading','Trading')+summary()+head('Tabungan','Tabungan')+card(want?line('Terkumpul',rp(have))+line('Dari target',(have/want*100).toFixed(0)+'%'):'Belum ada target.')+'<div class="btns">'+btn(icon('Pengaturan')+'Pengaturan',()=>{page=5;draw()})+'</div>'}],
['Transaksi',()=>{const sel=(k,l,o)=>`<label>${l}<select data-f="${k}"><option value="">Semua</option>${o.map(([i,n])=>`<option value="${esc(i)}"${F[k]===i?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`,date=(k,l)=>`<label>${l}<input type="date" data-f="${k}" value="${F[k]}"></label>`;
 return card(date('a','Dari tanggal')+date('b','Sampai tanggal')+sel('c','Kategori',S.c.map(c=>[c,c]))+sel('w','Dompet',S.w.map(w=>[w.id,w.n])))+list(S.tx.filter(t=>!['pl','al'].includes(t.t)&&(!F.a||t.d>=F.a)&&(!F.b||t.d<=F.b)&&(!F.c||t.cat===F.c)&&(!F.w||t.w===F.w||t.to===F.w)))}],
['Trading',()=>{const month=today().slice(0,7);return S.acc.map(a=>card(line(esc(a.n),us(account(S,a.id)))+`<div class="btns">${btn('Ubah',()=>item('acc',a))}${btn('Hapus',()=>drop('acc',a,S.tx.some(t=>t.acc===a.id)))}</div>`)).join('')+`<div class="btns">${btn('Tambah akun',()=>item('acc'),'p')}${['pl','dep','wd'].map(k=>btn(TYPES[k],()=>edit(k))).join('')}</div><label>Statistik untuk<select id="acc"><option value="">Semua akun</option>${S.acc.map(a=>`<option value="${a.id}"${accF===a.id?' selected':''}>${esc(a.n)}</option>`).join('')}</select></label>`+summary(accF)+'<h2>Evaluasi bulanan</h2>'+Object.entries({[month]:'',...S.ev}).sort().reverse().map(([m,x])=>card(`<b>${m}</b><textarea data-ev="${m}" rows="3">${esc(x)}</textarea>`)).join('')+'<h2>Riwayat</h2>'+list(S.tx.filter(t=>t.acc&&(!accF||t.acc===accF)))}],
['Tabungan',()=>card(line('Dana bebas',sign(free(S),rp))+(free(S)<0?'<b class="down">Alokasi melebihi saldo. Kurangi isi pos.</b>':''))+goals()+`<div class="btns">${btn('Pindahkan dana',()=>edit('al'),'p')}${btn('Target baru',()=>goal())}</div><h2>Riwayat alokasi</h2>`+list(S.tx.filter(t=>t.t==='al'))],
['Laporan',()=>{const g=range(per,off),c=flow(S,g),p=flow(S,range(per,off-1)),gs=[-3,-2,-1,0].map(i=>range(per,off+i)),diff=(a,b,f)=>`${f(a)}<small>sebelumnya ${f(b)}, selisih ${f(a-b)}</small>`;
 return head('Rekap bulanan','Transaksi')+card(`<label>Pilih bulan<input type="month" id="rm" value="${today().slice(0,7)}"></label>`+btn('Download PDF',()=>{const m=$('#rm').value;m?recap(m):alert('Pilih bulan dulu.')},'p'))+wealth()+'<h2>Arus kas per periode</h2>'+`<div class="btns">${[['w','Mingguan'],['m','Bulanan'],['q','Kuartalan'],['y','Tahunan']].map(([k,l])=>btn(l,()=>{per=k;off=0;draw()},per===k?'p':'')).join('')}</div><div class="btns">${btn('Sebelumnya',()=>{off--;draw()})}${btn('Berikutnya',()=>{off++;draw()})}</div>`+card(`<b>${g[0]} s.d. ${g[1]}</b>`+line('Pemasukan',diff(c.in,p.in,rp))+line('Pengeluaran',diff(c.out,p.out,rp))+line('Selisih kas',diff(c.in-c.out,p.in-p.out,rp))+line('Profit/loss trading',diff(c.pl,p.pl,us))+line('Posisi trading',diff(c.n,p.n,String)))+card(bars(gs.map(x=>x[0].slice(2,per==='w'?10:7)),['in','out'].map(k=>gs.map(x=>flow(S,x)[k])))+'<small>Gelap: pemasukan. Pudar: pengeluaran.</small>')}],
['Pengaturan',()=>'<h2>Dompet</h2>'+S.w.map(w=>card(line(esc(w.n),btn('Ubah',()=>item('w',w))+btn('Hapus',()=>drop('w',w,S.w.length<2||S.tx.some(t=>t.w===w.id||t.to===w.id)))))).join('')+btn('Tambah dompet',()=>item('w'),'p')+'<h2>Kategori</h2>'+card(S.c.map((c,i)=>line(esc(c),i>4?btn('Hapus',()=>drop('c',c,S.tx.some(t=>t.cat===c))):'')).join(''))+btn('Tambah kategori',()=>form('Kategori baru',[['n','Nama','text']],o=>{need(o.n&&!S.c.includes(o.n),'Nama kosong atau sudah ada.');save({...S,c:[...S.c,o.n]})}))+'<h2>Lainnya</h2><div class="btns">'+btn('Batas pengeluaran',()=>form('Batas (0 = tanpa batas)',[['w','Per minggu (Rp)','number',S.lim.w],['m','Per bulan (Rp)','number',S.lim.m]],o=>save({...S,lim:{w:num(o.w,0),m:num(o.m,0)}})))+btn('Mode gelap',()=>save({...S,dark:!S.dark}))+btn('Backup data',backup)+btn('Reset semua data',reset,'down')+'</div><label>Restore dari file backup<input type="file" id="res" accept=".json"></label>']];
function backup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='backup-keuangan-'+today()+'.json';a.click()}
function reset(){
 if(confirm('PERINGATAN: semua dompet, transaksi, akun trading, tabungan, kategori, batas, dan evaluasi akan dihapus. Lanjut?')&&confirm('Yakin? Data tidak bisa dikembalikan tanpa file backup. Tekan OK untuk reset.')){F={a:'',b:'',c:'',w:''};accF='';off=0;page=0;save({...fresh(),dark:S.dark})}}
async function restore(file){try{const N=JSON.parse(await file.text());need(['w','c','acc','tx','pos'].every(k=>Array.isArray(N[k]))&&N.lim&&N.ev,'x');apply(N);if(confirm('Ganti semua data dengan isi backup?'))save(N)}catch{alert('File backup tidak valid.')}}
const P={Beranda:'M3 11l9-8 9 8M5 10v10h14V10',Transaksi:'M4 8h15l-4-4M20 16H5l4 4',Trading:'M3 17l6-6 4 4 8-8M15 7h6v6',Tabungan:'M4 8h16v12H4zM4 8l12-4v4M15 14h1',Laporan:'M5 21V11M12 21V3M19 21v-7',Pengaturan:'M4 7h16M4 17h16M9 4v6M15 14v6'};
const icon=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const head=(t,i)=>`<h2>${icon(i)}${t}</h2>`;
const H={'Total kekayaan saat ini':'Tabungan','Arus kas per periode':'Transaksi',Riwayat:'Transaksi','Riwayat alokasi':'Transaksi',Dompet:'Tabungan',Lainnya:'Pengaturan'};
function draw(){acts=[];document.documentElement.className=S.dark?'dark':'';$('#v').innerHTML=`<h1>${icon(pages[page][0])}${pages[page][0]}</h1>`+pages[page][1]().replace(/<h2>([^<]+)<\/h2>/g,(m,t)=>head(t,H[t]??'Laporan'));$('nav').innerHTML=pages.slice(0,5).map((p,i)=>btn(icon(p[0])+p[0],()=>{page=i;scrollTo(0,0);draw()},i===page?'on':'')).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b)acts[b.dataset.i]()});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.f){F[t.dataset.f]=t.value;draw()}else if(t.id==='acc'){accF=t.value;draw()}else if(t.dataset.ev)save({...S,ev:{...S.ev,[t.dataset.ev]:t.value}});else if(t.id==='kurs')save({...S,kurs:Math.max(0,Number(t.value)||0)});else if(t.id==='res'&&t.files[0])restore(t.files[0])});
$('#fab').onclick=()=>form('Catat apa?',[['k','Jenis','select','out',Object.entries(TYPES)]],o=>setTimeout(()=>edit(o.k)));
const q=indexedDB.open('kas',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onerror=()=>alert('Penyimpanan browser tidak bisa dibuka.');
q.onsuccess=()=>{db=q.result;const g=db.transaction('k').objectStore('k').get('s');g.onsuccess=()=>{S=g.result??S;draw()}};
navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js');
