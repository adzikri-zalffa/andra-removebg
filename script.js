'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const st={get(k,d){try{return localStorage.getItem(k)||d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const blob=(c,t='image/png',q)=>new Promise(r=>c.toBlob(r,t,q));
const loadImg=u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
const clone=c=>{const n=mk(c.width,c.height);n.getContext('2d').drawImage(c,0,0);return n};
const EXT={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};
const kb=n=>n>1048576?(n/1048576).toFixed(2)+' MB':Math.round(n/1024)+' KB';
const hex=(r,g,b)=>'#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('');
async function fileToCanvas(f,max){const u=URL.createObjectURL(f);try{const i=await loadImg(u),s=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=mk(Math.round(i.naturalWidth*s),Math.round(i.naturalHeight*s));c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(u)}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3800)}
function save(b,name){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function chips(sel,fn){$(sel).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$(sel+' button').forEach(x=>x.classList.toggle('on',x===b));fn(b.dataset.v)})}
function wireDrop(drop,input,fn){
  input.onchange=()=>{if(input.files[0])fn(input.files[0]);input.value=''};
  drop.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();input.click()}});
  ['dragover','dragenter'].forEach(e=>drop.addEventListener(e,ev=>{ev.preventDefault();drop.classList.add('hot')}));
  ['dragleave','drop'].forEach(e=>drop.addEventListener(e,()=>drop.classList.remove('hot')));
  drop.addEventListener('drop',ev=>{ev.preventDefault();if(ev.dataTransfer.files[0])fn(ev.dataTransfer.files[0])});
}

/* ---------- Akun, riwayat, statistik (tersimpan di perangkat) ---------- */
const KEY='arb-data',LABEL={remove:'Hapus latar',erase:'Hapus objek',tools:'Alat gambar',qr:'Pembuat QR'};
const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fmtDate=(t,short)=>new Date(t).toLocaleString('id-ID',short?{day:'numeric',month:'long',year:'numeric'}:{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const num=v=>Math.max(0,Number(v)||0);
function clean(o){
  o=o&&typeof o==='object'?o:{};const u=o.user||{},s=o.stats||{},by=s.by||{};
  const img=v=>typeof v==='string'&&v.startsWith('data:image/')&&v.length<400000?v:'';
  return{
    user:{name:String(u.name||'').slice(0,24),avatar:img(u.avatar),since:num(u.since)||Date.now()},
    hist:(Array.isArray(o.hist)?o.hist:[]).filter(h=>h&&LABEL[h.k]&&img(h.t)).slice(0,40).map(h=>({id:num(h.id),k:h.k,t:h.t,f:String(h.f||'png').slice(0,4),s:num(h.s),w:num(h.w),h:num(h.h),at:num(h.at)})),
    stats:{visits:num(s.visits),bytes:num(s.bytes),by:{remove:num(by.remove),erase:num(by.erase),tools:num(by.tools),qr:num(by.qr)},
      act:Object.fromEntries(Object.entries(s.act||{}).slice(-400).map(([k,v])=>[String(k).slice(0,10),num(v)])),
      seen:Object.fromEntries(Object.keys(s.seen||{}).slice(-800).map(k=>[String(k).slice(0,10),1]))}
  };
}
let DB;try{DB=clean(JSON.parse(st.get(KEY,'null')))}catch(e){DB=clean(null)}
function saveDB(){try{localStorage.setItem(KEY,JSON.stringify(DB))}catch(e){if(DB.hist.length>5){DB.hist.length=Math.floor(DB.hist.length/2);saveDB()}}}
function thumb(c){const s=Math.min(1,180/Math.max(c.width,c.height)),t=mk(Math.max(1,Math.round(c.width*s)),Math.max(1,Math.round(c.height*s))),x=t.getContext('2d');x.fillStyle='#2a2a2f';x.fillRect(0,0,t.width,t.height);x.drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.7)}
function log(kind,c,fmt,size){
  DB.hist.unshift({id:Date.now(),k:kind,t:thumb(c),f:EXT[fmt]||'png',s:size,w:c.width,h:c.height,at:Date.now()});
  if(DB.hist.length>40)DB.hist.length=40;
  const S=DB.stats,d=dayKey();S.by[kind]++;S.bytes+=size;S.act[d]=(S.act[d]||0)+1;
  saveDB();renderAll();
}
function renderUser(){
  const u=DB.user,n=u.name||'Tamu';
  [$('#acImg'),$('#avBig')].forEach(el=>{if(u.avatar){el.style.backgroundImage='url("'+u.avatar+'")';el.textContent=''}else{el.style.backgroundImage='';el.textContent=n[0].toUpperCase()}});
  $('#acName').textContent=n;$('#acSub').textContent=u.name?'Akun di perangkat ini':'Ketuk untuk atur akun';
  if(document.activeElement!==$('#uname'))$('#uname').value=u.name;
  $('#since').textContent=fmtDate(u.since,true);
  $('#wt').textContent=u.name?'Selamat datang, '+u.name+'!':'Selamat datang!';
}
let hf='all';
function renderHist(){
  const box=$('#hlist'),l=DB.hist.filter(h=>hf==='all'||h.k===hf);box.innerHTML='';$('#hempty').hidden=l.length>0;$('#hclear').hidden=!DB.hist.length;
  l.forEach((h,i)=>{
    const li=document.createElement('div');li.className='hitem';li.style.animationDelay=Math.min(i,8)*.04+'s';
    li.innerHTML='<img alt=""><div><b></b><span></span></div><button aria-label="Hapus dari riwayat">×</button>';
    li.querySelector('img').src=h.t;li.querySelector('b').textContent=LABEL[h.k];
    li.querySelector('span').textContent=h.f.toUpperCase()+' · '+h.w+'×'+h.h+' · '+kb(h.s)+' · '+fmtDate(h.at);
    li.querySelector('button').onclick=()=>{DB.hist=DB.hist.filter(x=>x.id!==h.id);saveDB();renderAll()};
    box.append(li);
  });
}
function renderStats(){
  const S=DB.stats,tot=Object.values(S.by).reduce((a,b)=>a+b,0),mx=Math.max(1,...Object.values(S.by));
  $('#sTotal').textContent=tot;$('#sVisit').textContent=S.visits;$('#sDays').textContent=Object.keys(S.seen).length;$('#sBytes').textContent=kb(S.bytes);
  $('#sBars').innerHTML=Object.keys(LABEL).map(k=>`<div class="bar"><span>${LABEL[k]}</span><div><i style="width:${S.by[k]/mx*100}%"></i></div><b>${S.by[k]}</b></div>`).join('');
  const top=Object.keys(S.by).sort((a,b)=>S.by[b]-S.by[a])[0];$('#sFav').textContent=tot?LABEL[top]:'belum ada';
  const days=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push([['Min','Sen','Sel','Rab','Kam','Jum','Sab'][d.getDay()],S.act[dayKey(d)]||0])}
  const wm=Math.max(1,...days.map(d=>d[1]));
  $('#sWeek').innerHTML=days.map(([l,n])=>`<div class="col"><b>${n}</b><i style="height:${Math.round(n/wm*90)}px"></i><span>${l}</span></div>`).join('');
}
function renderAll(){renderUser();renderHist();renderStats()}
function arm(btn,fn){const t=btn.textContent;let tm;btn.onclick=()=>{if(btn.dataset.arm){clearTimeout(tm);delete btn.dataset.arm;btn.textContent=t;fn();return}btn.dataset.arm=1;btn.textContent='Tekan lagi untuk yakin';tm=setTimeout(()=>{delete btn.dataset.arm;btn.textContent=t},4000)}}
chips('#hf',v=>{hf=v;renderHist()});
arm($('#hclear'),()=>{DB.hist=[];saveDB();renderAll()});
arm($('#ureset'),()=>{DB=clean(null);saveDB();renderAll();toast('Semua data dihapus.')});
$('#usave').onclick=()=>{DB.user.name=$('#uname').value.trim().slice(0,24);saveDB();renderAll();toast('Nama disimpan.')};
$('#uname').addEventListener('keydown',e=>{if(e.key==='Enter')$('#usave').click()});
$('#uavdel').onclick=()=>{DB.user.avatar='';saveDB();renderAll()};
$('#uav').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||!f.type.startsWith('image/'))return;
  try{const c=await fileToCanvas(f,640),s=Math.min(c.width,c.height),o=mk(256,256);o.getContext('2d').drawImage(c,(c.width-s)/2,(c.height-s)/2,s,s,0,0,256,256);DB.user.avatar=o.toDataURL('image/jpeg',.85);saveDB();renderAll();toast('Foto akun diperbarui.')}
  catch(err){toast('Foto tidak bisa dibaca.')}
};
$('#uexp').onclick=()=>save(new Blob([JSON.stringify(DB)],{type:'application/json'}),'andra-removebg-data.json');
$('#uimp').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{DB=clean(JSON.parse(await f.text()));saveDB();renderAll();toast('Data berhasil diimpor.')}catch(err){toast('File data tidak valid.')}};
DB.stats.visits++;DB.stats.seen[dayKey()]=1;saveDB();renderAll();

/* ---------- Tema, menu, sapaan ---------- */
const THEMES=[['Studio','studio','#e9ecf3','#3552f5'],['Malam','malam','#0d1220','#7fa2ff'],['Laut','laut','#dff3f5','#0e8fa3'],['Senja','senja','#fde8e0','#e5484d'],['Hutan','hutan','#e3eddc','#2f7d3a'],['Ungu','ungu','#1c1330','#c084fc']];
function setTheme(n){
  document.documentElement.dataset.theme=n;st.set('arb-theme3',n);
  $$('#tgrid button').forEach(b=>b.classList.toggle('on',b.dataset.n===n));
  let m=$('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.append(m)}
  m.content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
}
THEMES.forEach(([lab,n,bg,ac])=>{const b=document.createElement('button');b.dataset.n=n;b.innerHTML=`<span class="pv" style="--bg:${bg};--ac:${ac}"></span><span>${lab}</span>`;b.onclick=()=>setTheme(n);$('#tgrid').append(b)});
$$('.tgrid button').forEach((b,i)=>b.style.animationDelay=(.1+i*.05)+'s');
setTheme(st.get('arb-theme3','malam'));

const menu=o=>{document.body.classList.toggle('menu',o);$('#burger').setAttribute('aria-expanded',o);$('#drawer').setAttribute('aria-hidden',!o)};
$('#burger').onclick=()=>menu(!document.body.classList.contains('menu'));
$('#scrim').onclick=()=>menu(false);
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function go(tab){
  $$('#nav button').forEach(x=>x.classList.toggle('on',x.dataset.tab===tab));
  $$('.view').forEach(v=>v.classList.toggle('on',v.id===tab));
  $('#now').textContent=$('#nav [data-tab='+tab+']').textContent;scrollTo(0,0);
}
$('#acct').onclick=()=>{go('account');menu(false)};
$('#nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b){go(b.dataset.tab);menu(false)}});

const WEL=$('#welcome');
function openWelcome(){WEL.hidden=false;WEL.classList.remove('out');document.body.classList.add('lock');$('#never').checked=st.get('arb-never','0')==='1';$('#exit').focus({preventScroll:true})}
function closeWelcome(){WEL.classList.add('out');document.body.classList.remove('lock');setTimeout(()=>{WEL.hidden=true},450)}
$('#never').onchange=e=>st.set('arb-never',e.target.checked?'1':'0');
$('#exit').onclick=closeWelcome;
$('#showWelcome').onclick=()=>{st.set('arb-never','0');openWelcome()};
if(st.get('arb-never','0')!=='1')openWelcome();

/* ---------- Hapus latar ---------- */
const GRADS=[['#ff9a9e','#fad0c4'],['#667eea','#764ba2'],['#43e97b','#38f9d7'],['#f6d365','#fda085'],['#0f2027','#2c5364'],['#fbc2eb','#a6c1ee']];
const SW=['#ffffff','#000000','#dc2626','#2563eb','#16a34a','#facc15','#f97316'];
const R={orig:null,cut:null,bg:'transparent',color:'#ffffff',grad:0,bgImg:null,mode:'off',showOrig:false,undo:[],ver:0,bb:null,L:null};
const cv=$('#cv');
const busy=(on,t)=>{$('#busy').hidden=!on;if(t)$('#busyTxt').textContent=t};

SW.forEach(c=>{const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label','Warna '+c);b.onclick=()=>{R.color=c;$('#bgc').value=c;draw()};$('#sw').append(b)});
GRADS.forEach((g,i)=>{const b=document.createElement('button');b.style.background=`linear-gradient(135deg,${g[0]},${g[1]})`;b.setAttribute('aria-label','Gradasi '+(i+1));b.onclick=()=>{R.grad=i;draw()};$('#gr').append(b)});
$('#bgc').oninput=e=>{R.color=e.target.value;draw()};
$('#bgf').onchange=async e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);R.bgImg=await loadImg(u);draw()};
chips('#bgMode',v=>{R.bg=v;['color','gradient','image'].forEach(k=>$('#o-'+k).hidden=k!==v);draw()});
chips('#brush',v=>{R.mode=v;cv.classList.toggle('paint',v!=='off')});
$$('#editor input[type=range],#editor input[type=checkbox],#olc').forEach(i=>i.addEventListener('input',draw));
wireDrop($('#drop'),$('#file'),startRemove);

async function startRemove(file){
  if(!file||!file.type.startsWith('image/'))return toast('Pilih file gambar (JPG, PNG, atau WebP).');
  busy(true,'Membaca foto…');
  $('#drop').hidden=true;$('#editor').hidden=false;
  try{R.orig=await fileToCanvas(file,1800)}catch(e){reset();return toast('Foto tidak bisa dibaca. Coba file lain.')}
  R.cut=null;R.undo=[];await runAI();
}
let rbP;
function getRB(){return rbP||(rbP=(async()=>{for(const u of ['https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm','https://esm.sh/@imgly/background-removal@1.5.5']){try{return await import(u)}catch(e){console.warn(e)}}throw new Error('Model tidak dapat dimuat')})())}
async function runAI(){
  busy(true,'Memuat model AI. Pertama kali bisa 1–2 menit.');
  try{
    const rb=await getRB();
    const out=await rb.removeBackground(await blob(R.orig),{model:$('#quality').value,output:{format:'image/png'},progress:(k,c,t)=>busy(true,k.includes('fetch')&&t?`Mengunduh model ${Math.round(c/t*100)}%`:'Memproses foto…')});
    const u=URL.createObjectURL(out),im=await loadImg(u);
    R.cut=mk(R.orig.width,R.orig.height);R.cut.getContext('2d').drawImage(im,0,0,R.cut.width,R.cut.height);URL.revokeObjectURL(u);
  }catch(e){
    console.error(e);rbP=null;R.cut=clone(R.orig);
    toast('Model AI tidak bisa dimuat (offline atau diblokir di pratinjau). Pakai "Hapus warna" untuk hapus manual.');
  }
  R.ver++;R.bb=null;busy(false);draw();
}
function bbox(){const c=R.cut,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=-1,y1=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>12){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return x1<0?[0,0,c.width,c.height]:[x0,y0,x1-x0+1,y1-y0+1]}
function layout(){
  const c=R.cut,[sx,sy,sw,sh]=$('#trim').checked?(R.bb||(R.bb=bbox())):[0,0,c.width,c.height];
  const ow=+$('#ol').value,m=Math.round(+$('#pad').value/100*Math.max(sw,sh)+ow+($('#shadow').checked?Math.max(sw,sh)*.05:0));
  return{sx,sy,sw,sh,m,ow,W:sw+2*m,H:sh+2*m};
}
function tint(col){const k=col+R.ver;if(R.tk!==k){const t=clone(R.cut),x=t.getContext('2d');x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,t.width,t.height);R.tint=t;R.tk=k}return R.tint}
function cover(x,im,W,H){const w=im.width||im.naturalWidth,h=im.height||im.naturalHeight,s=Math.max(W/w,H/h);x.drawImage(im,(W-w*s)/2,(H-h*s)/2,w*s,h*s)}
function render(c,k=1,opaque=false){
  const L=layout(),{sx,sy,sw,sh,m,ow,W,H}=L;R.L=L;
  c.width=Math.round(W*k);c.height=Math.round(H*k);
  const x=c.getContext('2d');x.scale(k,k);
  if(R.showOrig){x.drawImage(R.orig,sx,sy,sw,sh,m,m,sw,sh);return}
  if(opaque){x.fillStyle='#fff';x.fillRect(0,0,W,H)}
  if(R.bg==='color'){x.fillStyle=R.color;x.fillRect(0,0,W,H)}
  else if(R.bg==='gradient'){const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,GRADS[R.grad][0]);g.addColorStop(1,GRADS[R.grad][1]);x.fillStyle=g;x.fillRect(0,0,W,H)}
  else if(R.bg==='image'&&R.bgImg)cover(x,R.bgImg,W,H);
  else if(R.bg==='blur'){x.save();x.filter='blur(16px)';cover(x,R.orig,W,H);x.restore()}
  if(ow>0){const t=tint($('#olc').value);for(let a=0;a<24;a++){const r=a/24*Math.PI*2;x.drawImage(t,sx,sy,sw,sh,m+Math.cos(r)*ow,m+Math.sin(r)*ow,sw,sh)}}
  x.save();
  if($('#shadow').checked){x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=sw*.03*k;x.shadowOffsetY=sw*.015*k}
  x.drawImage(R.cut,sx,sy,sw,sh,m,m,sw,sh);x.restore();
}
let q=0;function draw(){if(q||!R.cut)return;q=requestAnimationFrame(()=>{q=0;render(cv)})}

/* kuas dan hapus warna */
let down=false,last=null;
const pt=e=>{const r=cv.getBoundingClientRect(),L=R.L;return[(e.clientX-r.left)*cv.width/r.width-L.m+L.sx,(e.clientY-r.top)*cv.height/r.height-L.m+L.sy]};
function snap(){R.undo.push(clone(R.cut));if(R.undo.length>5)R.undo.shift()}
function stamp(p){const x=R.cut.getContext('2d'),r=+$('#bs').value*Math.max(R.cut.width,R.cut.height)/1200;x.save();x.beginPath();x.arc(p[0],p[1],r,0,7);if(R.mode==='erase'){x.globalCompositeOperation='destination-out';x.fill()}else{x.clip();x.drawImage(R.orig,0,0)}x.restore()}
function keyOut(p){
  const c=R.cut,x=c.getContext('2d'),id=x.getImageData(0,0,c.width,c.height),d=id.data,px=p[0]|0,py=p[1]|0;
  if(px<0||py<0||px>=c.width||py>=c.height)return;
  const i=(py*c.width+px)*4,r=d[i],g=d[i+1],b=d[i+2],t=($('#tol').value*1.7)**2;
  for(let j=0;j<d.length;j+=4)if(d[j+3]&&(d[j]-r)**2+(d[j+1]-g)**2+(d[j+2]-b)**2<t)d[j+3]=0;
  x.putImageData(id,0,0);
}
cv.addEventListener('pointerdown',e=>{
  if(R.mode==='off'||!R.cut)return;e.preventDefault();snap();const p=pt(e);
  if(R.mode==='key'){keyOut(p);R.ver++;R.bb=null;draw();return}
  down=true;last=p;cv.setPointerCapture(e.pointerId);stamp(p);draw();
});
cv.addEventListener('pointermove',e=>{
  if(!down)return;const p=pt(e),d=Math.hypot(p[0]-last[0],p[1]-last[1]),n=Math.max(1,Math.ceil(d/6));
  for(let i=1;i<=n;i++)stamp([last[0]+(p[0]-last[0])*i/n,last[1]+(p[1]-last[1])*i/n]);
  last=p;draw();
});
const endStroke=()=>{if(down){down=false;R.ver++;R.bb=null;draw()}};
cv.addEventListener('pointerup',endStroke);cv.addEventListener('pointercancel',endStroke);
$('#undo').onclick=()=>{const u=R.undo.pop();if(!u)return toast('Tidak ada yang bisa diurungkan.');R.cut=u;R.ver++;R.bb=null;draw()};
const orig=$('#orig');
['pointerdown'].forEach(e=>orig.addEventListener(e,()=>{R.showOrig=true;draw()}));
['pointerup','pointerleave','pointercancel'].forEach(e=>orig.addEventListener(e,()=>{if(R.showOrig){R.showOrig=false;draw()}}));

async function exportRemove(){
  if(!R.cut)return null;
  const fmt=$('#fmt').value,max=+$('#esz').value,L=layout(),k=max?Math.min(1,max/Math.max(L.W,L.H)):1,c=mk(1,1);
  render(c,k,fmt==='image/jpeg');
  return{b:await blob(c,fmt,.92),fmt,c};
}
$('#dl').onclick=async()=>{const o=await exportRemove();if(o){save(o.b,`andra-removebg-${Date.now()}.${EXT[o.fmt]}`);log('remove',o.c,o.fmt,o.b.size)}};
$('#copy').onclick=async()=>{
  try{const c=mk(1,1);render(c);await navigator.clipboard.write([new ClipboardItem({'image/png':await blob(c)})]);toast('Gambar disalin.')}
  catch(e){toast('Browser ini tidak mengizinkan salin gambar. Pakai Unduh.')}
};
function reset(){R.cut=null;R.orig=null;R.undo=[];$('#editor').hidden=true;$('#drop').hidden=false;busy(false)}
$('#again').onclick=reset;
$('#redo').onclick=()=>{if(R.orig)runAI()};

/* ---------- Alat gambar ---------- */
const T={img:null,size:0,out:null};
const tcv=$('#tcv');
wireDrop($('#tdrop'),$('#tfile'),async f=>{
  if(!f.type.startsWith('image/'))return toast('Pilih file gambar.');
  try{T.img=await fileToCanvas(f,3000)}catch(e){return toast('Foto tidak bisa dibaca.')}
  T.size=f.size;$('#tdrop').hidden=true;$('#tEditor').hidden=false;$('#tw').placeholder=T.img.width+' (asli)';tDraw();
});
chips('#tsec',v=>$$('.sec').forEach(s=>s.hidden=s.dataset.sec!==v));
$$('#tEditor input,#tEditor select').forEach(i=>i.addEventListener('input',tDraw));
$('#tagain').onclick=()=>{T.img=null;$('#tEditor').hidden=true;$('#tdrop').hidden=false};

function pxFilter(x,W,H){
  const id=x.getImageData(0,0,W,H),d=id.data,b=$('#bri').value/100,c=$('#con').value/100,s=$('#gray').checked?0:$('#sat').value/100;
  const f=(v,l)=>{v=(l+(v-l)*s)*b;v=(v-128)*c+128;return v<0?0:v>255?255:v};
  for(let i=0;i<d.length;i+=4){const l=.299*d[i]+.587*d[i+1]+.114*d[i+2];d[i]=f(d[i],l);d[i+1]=f(d[i+1],l);d[i+2]=f(d[i+2],l)}
  x.putImageData(id,0,0);
}
function tOut(){
  let s=T.img;const ra=+$('#ratio').value;
  if(ra){let w=s.width,h=s.height;if(w/h>ra)w=h*ra;else h=w/ra;const c=mk(Math.round(w),Math.round(h));c.getContext('2d').drawImage(s,(s.width-w)/2,(s.height-h)/2,w,h,0,0,c.width,c.height);s=c}
  const rot=+$('#rot').value,sw=rot%180?s.height:s.width,sh=rot%180?s.width:s.height;
  const W=Math.max(1,Math.round(+$('#tw').value||sw)),k=W/sw,H=Math.max(1,Math.round(sh*k));
  const o=mk(W,H),x=o.getContext('2d'),native='filter' in x;
  if(native)x.filter=`brightness(${$('#bri').value}%) contrast(${$('#con').value}%) saturate(${$('#sat').value}%) blur(${$('#blr').value}px)${$('#gray').checked?' grayscale(1)':''}`;
  x.translate(W/2,H/2);x.rotate(rot*Math.PI/180);x.scale($('#fh').checked?-1:1,$('#fv').checked?-1:1);
  x.drawImage(s,-s.width*k/2,-s.height*k/2,s.width*k,s.height*k);
  x.setTransform(1,0,0,1,0,0);if(native)x.filter='none';else pxFilter(x,W,H);
  const t=$('#wm').value.trim();
  if(t){
    const fs=Math.max(12,W*$('#wms').value/100),pos=$('#wmp').value;
    x.font=`700 ${fs}px Figtree,sans-serif`;x.globalAlpha=$('#wmo').value/100;x.fillStyle=$('#wmc').value;x.textBaseline='middle';
    if(pos==='tile'){x.save();x.translate(W/2,H/2);x.rotate(-.5);x.textAlign='center';for(let yy=-H;yy<H;yy+=fs*3)for(let xx=-W;xx<W;xx+=fs*5)x.fillText(t,xx,yy);x.restore()}
    else{x.textAlign=pos==='bl'?'left':pos==='c'?'center':'right';x.fillText(t,pos==='bl'?fs*.6:pos==='c'?W/2:W-fs*.6,pos==='c'?H/2:H-fs*.8)}
    x.globalAlpha=1;
  }
  return o;
}
let tq=0,te;
function tDraw(){
  cancelAnimationFrame(tq);
  tq=requestAnimationFrame(()=>{
    if(!T.img)return;T.out=tOut();tcv.width=T.out.width;tcv.height=T.out.height;tcv.getContext('2d').drawImage(T.out,0,0);
    clearTimeout(te);te=setTimeout(estimate,400);
  });
}
async function estimate(){
  if(!T.out)return;const b=await blob(T.out,$('#tfmt').value,$('#tq').value/100);
  $('#tsize').textContent=`${T.out.width}×${T.out.height} px · perkiraan ${kb(b.size)} (asli ${kb(T.size)})`;
}
$('#tdl').onclick=async()=>{if(!T.out)return;const f=$('#tfmt').value,b=await blob(T.out,f,$('#tq').value/100);save(b,`andra-removebg-edit-${Date.now()}.${EXT[f]}`);log('tools',T.out,f,b.size)};
tcv.addEventListener('click',e=>{
  const r=tcv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*tcv.width/r.width),y=Math.floor((e.clientY-r.top)*tcv.height/r.height);
  const d=tcv.getContext('2d').getImageData(x,y,1,1).data,h=hex(d[0],d[1],d[2]);
  const p=$('#pick');p.textContent=h;p.style.background=h;p.style.color=(d[0]*.299+d[1]*.587+d[2]*.114)>150?'#000':'#fff';
});
const copyText=async t=>{try{await navigator.clipboard.writeText(t);toast('Disalin: '+t)}catch(e){toast(t)}};
$('#pick').onclick=()=>{const t=$('#pick').textContent;if(t[0]==='#'&&t.length===7)copyText(t)};
$('#pal').onclick=()=>{
  if(!T.out)return;const s=mk(48,48),x=s.getContext('2d');x.drawImage(T.out,0,0,48,48);
  const d=x.getImageData(0,0,48,48).data,m={};
  for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;const k=(d[i]>>4)<<8|(d[i+1]>>4)<<4|d[i+2]>>4;m[k]=(m[k]||0)+1}
  const top=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,6);$('#palOut').innerHTML='';
  top.forEach(([k])=>{k=+k;const h=hex(((k>>8)<<4)+8,(((k>>4)&15)<<4)+8,((k&15)<<4)+8),b=document.createElement('button');b.style.background=h;b.title=h;b.setAttribute('aria-label','Salin '+h);b.onclick=()=>copyText(h);$('#palOut').append(b)});
};

/* ---------- Hapus objek ---------- */
const E={base:null,orig:null,mask:null,tool:'lasso',act:'erase',undo:[],path:[],drawing:false,show:false,last:null,busy:false};
const ecv=$('#ecv');
const ebusy=(on,t)=>{$('#ebusy').hidden=!on;if(t)$('#ebusyTxt').textContent=t};
wireDrop($('#edrop'),$('#efile'),async f=>{
  if(!f.type.startsWith('image/'))return toast('Pilih file gambar.');
  try{E.base=await fileToCanvas(f,1400)}catch(e){return toast('Foto tidak bisa dibaca.')}
  E.orig=clone(E.base);E.mask=mk(E.base.width,E.base.height);E.undo=[];E.path=[];
  $('#edrop').hidden=true;$('#eEditor').hidden=false;eDraw();
});
chips('#etool',v=>E.tool=v);
chips('#eact',v=>{E.act=v;$('#erun').textContent={erase:'Hapus objek',blur:'Blur area',mosaic:'Mosaik area'}[v]});
function eDraw(){
  const c=ecv,w=E.base.width,h=E.base.height;if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const x=c.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(E.show?E.orig:E.base,0,0);
  if(E.show)return;
  x.globalAlpha=.5;x.drawImage(E.mask,0,0);x.globalAlpha=1;
  if(E.path.length>1){x.lineWidth=Math.max(2,w/250);x.strokeStyle='#fff';x.shadowColor='#000';x.shadowBlur=3;x.setLineDash([10,7]);x.beginPath();E.path.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();x.setLineDash([]);x.shadowBlur=0}
}
let eq=0;const eRaf=()=>{if(!eq)eq=requestAnimationFrame(()=>{eq=0;if(E.base)eDraw()})};
const ept=e=>{const r=ecv.getBoundingClientRect();return[(e.clientX-r.left)*ecv.width/r.width,(e.clientY-r.top)*ecv.height/r.height]};
function epaint(a,b){const x=E.mask.getContext('2d'),r=+$('#ebs').value*E.base.width/1000;x.fillStyle=x.strokeStyle='#ff3b30';x.lineCap=x.lineJoin='round';x.lineWidth=r*2;x.beginPath();x.arc(a[0],a[1],r,0,7);x.fill();x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}
ecv.addEventListener('pointerdown',e=>{
  if(!E.base||E.busy)return;e.preventDefault();ecv.setPointerCapture(e.pointerId);E.drawing=true;const p=ept(e);E.last=p;
  if(E.tool==='brush'){epaint(p,p);E.path=[]}else E.path=[p];eRaf();
});
ecv.addEventListener('pointermove',e=>{
  if(!E.drawing)return;const p=ept(e);
  if(E.tool==='brush'){epaint(E.last,p);E.last=p}else E.path.push(p);eRaf();
});
function eEnd(){
  if(!E.drawing)return;E.drawing=false;
  if(E.tool==='lasso'&&E.path.length>6){const x=E.mask.getContext('2d');x.fillStyle='#ff3b30';x.beginPath();E.path.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()}
  E.path=[];eRaf();
}
ecv.addEventListener('pointerup',eEnd);ecv.addEventListener('pointercancel',eEnd);
$('#eclear').onclick=()=>{if(E.base){E.mask.getContext('2d').clearRect(0,0,E.mask.width,E.mask.height);eDraw()}};
$('#eundo').onclick=()=>{const u=E.undo.pop();if(!u)return toast('Tidak ada yang bisa diurungkan.');E.base=u;eDraw()};
const eo=$('#eorig');
eo.addEventListener('pointerdown',()=>{E.show=true;eDraw()});
['pointerup','pointerleave','pointercancel'].forEach(n=>eo.addEventListener(n,()=>{if(E.show){E.show=false;eDraw()}}));

function dilate(m,w,h,r){for(let k=0;k<r;k++){const c=m.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!c[i]&&((x>0&&c[i-1])||(x<w-1&&c[i+1])||(y>0&&c[i-w])||(y<h-1&&c[i+w])))m[i]=1}}}
const tick=()=>new Promise(r=>setTimeout(r,0));
/* Isi area kosong dengan menyalin tekstur sekitar, dari tepi ke tengah */
async function inpaint(d,hole,w,h,prog){
  const R=3,known=new Uint8Array(w*h);let total=0,x0=w,y0=h,x1=0,y1=0;
  for(let i=0;i<known.length;i++){if(hole[i]){total++;const px=i%w,py=(i/w)|0;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py}else known[i]=1}
  const S=new Int32Array((w+1)*(h+1));
  for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=hole[y*w+x];S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+row}}
  const solid=new Uint8Array(w*h);
  for(let y=R;y<h-R;y++)for(let x=R;x<w-R;x++){const a=(y-R)*(w+1)+x-R,b=(y-R)*(w+1)+x+R+1,c=(y+R+1)*(w+1)+x-R,e=(y+R+1)*(w+1)+x+R+1;if(S[e]-S[b]-S[c]+S[a]===0)solid[y*w+x]=1}
  const build=(ax,ay,bx,by)=>{const p=[];for(let y=ay;y<=by;y++)for(let x=ax;x<=bx;x++)if(solid[y*w+x])p.push(y*w+x);return p};
  const m=Math.max(80,x1-x0,y1-y0);
  let pool=build(Math.max(R,x0-m),Math.max(R,y0-m),Math.min(w-1-R,x1+m),Math.min(h-1-R,y1+m));
  if(pool.length<300)pool=build(R,R,w-1-R,h-1-R);
  if(pool.length<20)throw new Error('area sumber kurang');
  if(pool.length>40000){const s=pool.length/40000;pool=Array.from({length:40000},(_,k)=>pool[(k*s)|0])}
  const OX=[],OY=[];for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++)if(dx||dy){OX.push(dx);OY.push(dy)}
  const DX=[-1,1,0,0],DY=[0,0,-1,1],srcOf=new Int32Array(w*h).fill(-1),nOff=new Int32Array(48),nIdx=new Int32Array(48);
  let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  function pick(i){
    const px=i%w,py=(i/w)|0;let n=0,bq=-1,bc=Infinity;
    for(let k=0;k<48;k++){const X=px+OX[k],Y=py+OY[k];if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X;if(known[j]){nOff[n]=OY[k]*w+OX[k];nIdx[n]=j*4;n++}}
    const tryq=q=>{let s=0;const b4=q*4;for(let k=0;k<n;k++){const o=b4+nOff[k]*4,t=nIdx[k],dr=d[o]-d[t],dg=d[o+1]-d[t+1],db=d[o+2]-d[t+2];s+=dr*dr+dg*dg+db*db;if(s>=bc)return}bc=s;bq=q};
    for(let k=0;k<4;k++){const X=px+DX[k],Y=py+DY[k];if(X<0||Y<0||X>=w||Y>=h)continue;const j=Y*w+X,s=srcOf[j];if(!known[j]||s<0)continue;const qx=(s%w)-DX[k],qy=((s/w)|0)-DY[k];if(qx<R||qy<R||qx>=w-R||qy>=h-R)continue;const q=qy*w+qx;if(solid[q])tryq(q)}
    for(let k=0;k<36;k++)tryq(pool[(rnd()*pool.length)|0]);
    return bq<0?pool[0]:bq;
  }
  let left=total,cnt=0;
  while(left>0){
    const layer=[];
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*w+x;if(known[i])continue;if((x>0&&known[i-1])||(x<w-1&&known[i+1])||(y>0&&known[i-w])||(y<h-1&&known[i+w]))layer.push(i)}
    if(!layer.length)break;
    const qs=new Int32Array(layer.length);
    for(let k=0;k<layer.length;k++){qs[k]=pick(layer[k]);if(++cnt%700===0){prog(Math.round((1-left/total)*100));await tick()}}
    for(let k=0;k<layer.length;k++){const i=layer[k],q=qs[k];d[i*4]=d[q*4];d[i*4+1]=d[q*4+1];d[i*4+2]=d[q*4+2];d[i*4+3]=255;srcOf[i]=q;known[i]=1}
    left-=layer.length;
  }
}
function censor(mode,w,h){
  const b=E.base,t=mk(w,h),x=t.getContext('2d'),s=Math.max(6,w/(mode==='mosaic'?55:40)),sm=mk(Math.ceil(w/s),Math.ceil(h/s)),sx=sm.getContext('2d'),smooth=mode==='blur';
  sx.imageSmoothingEnabled=smooth;sx.drawImage(b,0,0,sm.width,sm.height);
  x.imageSmoothingEnabled=smooth;x.drawImage(sm,0,0,w,h);
  x.globalCompositeOperation='destination-in';x.drawImage(E.mask,0,0);
  b.getContext('2d').drawImage(t,0,0);
}
$('#erun').onclick=async()=>{
  if(!E.base||E.busy)return;
  const w=E.base.width,h=E.base.height,md=E.mask.getContext('2d').getImageData(0,0,w,h).data,hole=new Uint8Array(w*h);let n=0;
  for(let i=0;i<hole.length;i++)if(md[i*4+3]>60){hole[i]=1;n++}
  if(!n)return toast('Lingkari objek dulu, lalu tekan tombol proses.');
  E.undo.push(clone(E.base));if(E.undo.length>4)E.undo.shift();
  E.busy=true;
  try{
    if(E.act==='erase'){
      ebusy(true,'Menghapus objek 0%');dilate(hole,w,h,4);await tick();
      const x=E.base.getContext('2d'),id=x.getImageData(0,0,w,h);
      await inpaint(id.data,hole,w,h,p=>ebusy(true,`Menghapus objek ${p}%`));
      x.putImageData(id,0,0);
    }else censor(E.act,w,h);
    E.mask.getContext('2d').clearRect(0,0,w,h);
  }catch(err){console.error(err);E.base=E.undo.pop()||E.base;toast('Gagal memproses. Coba tandai area yang lebih kecil.')}
  E.busy=false;ebusy(false);eDraw();
};
$('#edl').onclick=async()=>{
  if(!E.base)return;const f=$('#efmt').value;let s=E.base;
  if(f==='image/jpeg'){s=mk(s.width,s.height);const x=s.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,s.width,s.height);x.drawImage(E.base,0,0)}
  const b=await blob(s,f,.92);save(b,`andra-removebg-hapus-objek-${Date.now()}.${EXT[f]}`);log('erase',s,f,b.size);
};
$('#etoremove').onclick=async()=>{if(!E.base)return;const b=await blob(E.base);go('remove');startRemove(new File([b],'foto.png',{type:'image/png'}))};
$('#eagain').onclick=()=>{E.base=E.orig=E.mask=null;E.undo=[];$('#eEditor').hidden=true;$('#edrop').hidden=false};

/* ---------- Pembuat QR ---------- */
const QR={mode:'text'};
chips('#qmode',v=>{QR.mode=v;$('#qtext').placeholder=v==='wa'?'Contoh: 6285137662994 atau 085137662994':'Tempel tautan atau tulis teks';qrDraw()});
function qrDraw(){
  const c=$('#qcv');let t=$('#qtext').value.trim();
  if(QR.mode==='wa'){let d=t.replace(/\D/g,'');if(d.startsWith('0'))d='62'+d.slice(1);t=d?'https://wa.me/'+d:''}
  if(!t)return;
  if(typeof qrcode==='undefined')return toast('Pustaka QR belum termuat. Muat ulang halaman.');
  try{
    if(qrcode.stringToBytesFuncs&&qrcode.stringToBytesFuncs['UTF-8'])qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
    const q=qrcode(0,'M');q.addData(t);q.make();
    const n=q.getModuleCount(),cell=Math.max(2,Math.floor(+$('#qsz').value/(n+8))),S=cell*(n+8);
    c.width=c.height=S;const x=c.getContext('2d');x.fillStyle=$('#qbg').value;x.fillRect(0,0,S,S);x.fillStyle=$('#qfg').value;
    for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+4)*cell,(r+4)*cell,cell,cell);
  }catch(e){toast('Teks terlalu panjang untuk kode QR.')}
}
['#qtext','#qfg','#qbg','#qsz'].forEach(s=>$(s).addEventListener('input',qrDraw));
$('#qdl').onclick=async()=>{const c=$('#qcv');if(c.width<10)return toast('Isi teks dulu.');const b=await blob(c);save(b,`andra-qr-${Date.now()}.png`);log('qr',c,'image/png',b.size)};
qrDraw();

/* tempel dari clipboard */
addEventListener('paste',e=>{
  const f=[...(e.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));if(!f)return;
  const on=$('.view.on').id;if(on==='remove')return startRemove(f);
  const i={tools:'#tfile',erase:'#efile'}[on];if(!i)return;
  const dt=new DataTransfer();dt.items.add(f);$(i).files=dt.files;$(i).dispatchEvent(new Event('change'));
});
