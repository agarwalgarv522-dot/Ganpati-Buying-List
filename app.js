'use strict';
const $=id=>document.getElementById(id);
const categories=['Cotton','Silk','Rayon','Shirting','Suiting','Sarees','Kurtis','Dress material','Hosiery','Kidswear','Other'];
const states=['Planned','Ordered','Received'];
const units=['Meters','Pieces','Bundles'];
const options=a=>a.map(s=>'<option>'+s+'</option>').join('');
$('category').innerHTML=options(['All categories',...categories]);
$('cat').innerHTML=options(categories);
$('status').innerHTML=options(states);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const amount=r=>Number((BigInt(Math.round(r.qty*1000))*BigInt(Math.round(r.rate*100))+500n)/1000n);
const sum=a=>a.reduce((t,r)=>t+amount(r),0);
const money=p=>'₹'+(p/100).toLocaleString('en-IN',{minimumFractionDigits:p%100?2:0,maximumFractionDigits:2});
const count=n=>n+' item'+(n===1?'':'s');
let db,rows=[],visible=[],filter='All',editing,photo,timer,urls=[],scale=1;
const form=$('form'), editor=$('editor');
function alertUser(msg){
 const dialog=document.querySelector('dialog[open] .error');
 if(dialog){dialog.textContent=msg;return}
 clearTimeout(timer); $('toast').textContent=msg; $('toast').hidden=false;
 timer=setTimeout(()=>$('toast').hidden=true,3500);
}
function report(err){
 console.error(err);
 alertUser(err.name==='QuotaExceededError'?'Storage full. Back up the list and free space before retrying.':err.message||'Operation failed. Try again.');
}
function show(id){
 const dialog=$(id),error=dialog.querySelector('.error');
 if(error)error.textContent='';
 dialog.showModal();dialog.scrollTop=0;
}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

// Writes, including full restores, commit in one IndexedDB transaction.
function transaction(mode,task){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('items',mode);
  tx.onabort=()=>reject(tx.error||new Error('Nothing was saved.'));
  try{
   const result=task(tx.objectStore('items'));
   tx.oncomplete=()=>resolve(result?.result);
  }catch(e){tx.abort();reject(e)}
 });
}
const channel='BroadcastChannel' in window?new BroadcastChannel('buy:'+location.pathname.replace(/index\.html$/,'')):null;
async function refresh(){
 rows=await transaction('readonly',s=>s.getAll());
 render();storageInfo();
}
async function write(task){
 await transaction('readwrite',task);
 channel?.postMessage('refresh');
 await refresh();
}
async function init(){
 try{
  const req=indexedDB.open('buy:'+location.pathname.replace(/index\.html$/,''),1);
  req.onupgradeneeded=()=>req.result.createObjectStore('items',{keyPath:'id'});
  db=await new Promise((ok,fail)=>{req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)});
  await refresh();
  if(channel)channel.onmessage=()=>refresh().catch(report);
  $('add').disabled=false;
 }catch(e){
  $('warning').hidden=false;$('warning').textContent='Local storage unavailable. Open in a regular browser with site storage enabled.';
  $('backup').disabled=true;console.error(e);
 }
}
async function storageInfo(){
 const mb=n=>(n/1048576).toFixed(1)+' MB';
 const bytes=rows.reduce((n,r)=>n+(r.photo?.size||0),0);
 $('usage').textContent=count(rows.length)+' • '+mb(bytes)+' in photos';
 try{
  const {usage,quota}=await navigator.storage.estimate();
  if(!quota)return;
  $('usage').textContent+=' • Site uses '+mb(usage)+' of approximately '+mb(quota);
  $('warning').hidden=usage/quota<.8 && quota-usage>10485760;
  $('warning').textContent='Storage is nearly full. Download a backup and free space before adding more photos.';
 }catch{}
}
function render(){
 urls.forEach(url=>URL.revokeObjectURL(url));urls=[];
 $('total').textContent=money(sum(rows));
 $('total').closest('.hero').classList.toggle('long',$('total').textContent.length>10);
 $('counts').textContent=count(rows.length)+' · '+rows.filter(r=>r.status==='Planned').length+' planned';
 const q=$('query').value.trim().toLowerCase(),cat=$('category').selectedIndex;
 visible=rows.filter(r=>(filter==='All'||r.status===filter)&&(!cat||r.cat===categories[cat-1])&&
 [r.item,r.cat,r.supplier,r.notes].join(' ').toLowerCase().includes(q));
 const order=$('sort').selectedIndex;
 visible.sort((a,b)=>(order===1?amount(b)-amount(a):order===2?(a.supplier||'￿').localeCompare(b.supplier||'￿','en',{sensitivity:'base'}):0)||b.created-a.created);
 $('tabs').innerHTML=['All',...states].map(s=>'<button aria-pressed="'+(s===filter)+'">'+s+'</button>').join('');
 $('result').hidden=!(q||cat||filter!=='All');
 $('subtotal').textContent=count(visible.length)+' · '+money(sum(visible));
 $('export').disabled=!visible.length;
 $('items').innerHTML=visible.map((r,i)=>{
  const url=r.photo?URL.createObjectURL(r.photo):'';
  if(url)urls.push(url);
  return `<article data-i="${i}">
   <div class="row">
   ${url?'<button class="thumb" aria-label="View photo"><img loading="lazy" alt="Fabric" src="'+url+'"></button>':'<div class="thumb">'+esc(Array.from(r.item)[0].toUpperCase())+'</div>'}
   <div class="grow"><h3>${esc(r.item)}</h3><p>${esc([r.cat,r.supplier].filter(Boolean).join(' · '))}</p></div>
   <button class="edit" aria-label="Edit item"><svg><use href="#edit"/></svg></button></div>
   ${r.notes?'<p>'+esc(r.notes)+'</p>':''}
   <div class="row bottom"><select class="${r.status}" aria-label="Change status">${options(states)}</select>
   <div style="text-align:right"><strong>${money(amount(r))}</strong><p>${r.qty} ${r.unit.toLowerCase()} × ${money(Math.round(r.rate*100))}</p></div></div></article>`;
 }).join('')||`<div class="empty"><svg viewBox="0 0 100 80" aria-hidden="true">
 <g transform="translate(25 62)"><rect transform="rotate(75)" x="-13" y="-62" width="26" height="73" rx="5" fill="#e89672"/><rect transform="rotate(45)" x="-13" y="-62" width="26" height="73" rx="5" fill="#ffc659"/><g transform="rotate(12)"><rect x="-13" y="-62" width="26" height="73" rx="5" fill="#158574"/><path fill="url(#weave)" d="M-13-56h26v40h-26z"/></g><circle r="5" fill="white"/><circle r="2" fill="#18463f"/></g></svg>
 <h3>${rows.length?'No matching items':'Your list is empty'}</h3><p>${rows.length?'Try a different search or clear filters.':'Tap Add item to plan your first purchase.'}</p></div>`;
 document.querySelectorAll('article').forEach((card,i)=>{
  const r=visible[i],select=card.querySelector('select');
  select.value=r.status;
  select.onchange=async()=>{
   select.disabled=true;
   try{await write(s=>s.put({...r,status:select.value}));alertUser(r.item+' · '+select.value)}
   catch(e){render();report(e)}
  };
  card.querySelector('.edit').onclick=()=>edit(r);
  if(r.photo)card.querySelector('.thumb').onclick=()=>zoom(r.photo);
 });
}
$('tabs').onclick=e=>{if(e.target.matches('button')){filter=e.target.textContent;render()}};
$('query').oninput=$('category').onchange=$('sort').onchange=render;
function clearFilters(){filter='All';$('category').selectedIndex=0;$('query').value='';render()}
$('reset').onclick=clearFilters;
const fields=['item','supplier','cat','qty','unit','rate','notes','status'];
function line(){
 $('qty').step=$('unit').value==='Meters'?'.001':'1';
 $('qty').min=$('unit').value==='Meters'?'.001':'1';
 const p=amount({qty:Math.min(1e6,Math.max(0,+$('qty').value)),rate:Math.min(1e7,Math.max(0,+$('rate').value))});
 $('line').textContent=money(p);
 $('item').setCustomValidity($('item').value.trim()?'':'Enter an item name.');
}
form.oninput=line;
function edit(r){
 editing=r;form.reset();
 if(r) for(const key of fields)$(key).value=r[key];
 $('mills').replaceChildren(...[...new Set(rows.map(r=>r.supplier).filter(Boolean))].map(s=>new Option(s,s)));
 $('heading').textContent=r?'Edit item':'Add item';
 $('delete').hidden=!r;
 setPhoto(r?.photo||null);line();show('editor');
}
$('add').onclick=()=>edit(null);
form.onsubmit=async e=>{
 e.preventDefault();
 const r=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]));
 r.qty=+r.qty;r.rate=+r.rate;r.photo=photo;
 r.id=editing?.id||crypto.randomUUID();r.created=editing?.created||Date.now();
 $('save').disabled=true;
 try{
  await write(s=>s.put(r));editor.close();if(!editing)clearFilters();
  alertUser(visible.some(x=>x.id===r.id)?'Item saved':'Saved outside current filters');
 }catch(err){report(err)}finally{$('save').disabled=false}
};
$('delete').onclick=async()=>{
 if(confirm('Delete '+editing.item+' and its photo?')){
  try{await write(s=>s.delete(editing.id));editor.close();alertUser('Item deleted')}catch(e){report(e)}
 }
};
function setPhoto(blob){
 URL.revokeObjectURL($('preview').src);photo=blob;
 $('preview').hidden=$('remove').hidden=!blob;
 if(blob)$('preview').src=URL.createObjectURL(blob);
 else $('preview').removeAttribute('src');
}
$('remove').onclick=()=>setPhoto(null);
$('preview').onclick=()=>zoom(photo);
editor.onclose=()=>setPhoto(null);
async function compress(file){
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  const size=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(img.naturalWidth*size));c.height=Math.max(1,Math.round(img.naturalHeight*size));
  const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.75));
  if(!blob)throw Error();return blob;
 }finally{URL.revokeObjectURL(url)}
}
let processing=false;
editor.oncancel=e=>{if(processing)e.preventDefault()};
for(const id of ['camera','gallery']){
 $(id+'Btn').onclick=()=>$(id).click();
 $(id).onchange=async()=>{
  const file=$(id).files[0];if(!file)return;
  processing=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);
  alertUser('Compressing photo…');
  try{setPhoto(await compress(file));alertUser('')}catch{alertUser('Cannot read that photo. Try a JPEG or PNG.')}
  finally{processing=false;$(id).value='';form.querySelectorAll('button').forEach(b=>b.disabled=false)}
 };
}
function resize(n){
 scale=Math.max(1,Math.min(6,n));
 const img=$('large'),box=$('pan');
 img.style.width=Math.min(box.clientWidth,box.clientHeight*img.naturalWidth/img.naturalHeight)*scale+'px';
 box.scrollLeft=(box.scrollWidth-box.clientWidth)/2;box.scrollTop=(box.scrollHeight-box.clientHeight)/2;
}
function zoom(blob){
 $('large').onload=()=>resize(1);$('large').src=URL.createObjectURL(blob);show('zoom');
}
$('zoom').onclose=()=>URL.revokeObjectURL($('large').src);
$('more').onclick=()=>resize(scale+1);$('minus').onclick=()=>resize(scale-1);
$('large').onclick=()=>resize(scale===1?3:1);
window.onresize=()=>{if($('zoom').open)resize(scale)};

function download(data,type,ext){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([data],{type}));
 a.download='Buying-list-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.'+ext;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
$('backup').onclick=()=>{storageInfo();show('storage')};
function encode(blob){
 return new Promise((ok,fail)=>{
  const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>fail(reader.error);reader.readAsDataURL(blob);
 });
}
$('download').onclick=async()=>{
 $('download').disabled=true;
 try{
  const items=[];
  for(const r of rows)items.push({...r,photo:r.photo?await encode(r.photo):null});
  download(JSON.stringify({format:'ganpati-buying-v1',items}),'application/json','json');
  alertUser('Check that the file was saved before clearing any data.');
 }catch(e){report(e)}finally{$('download').disabled=false}
};
$('restore').onclick=()=>$('file').click();
function valid(r){
 const str=(s,n)=>typeof s==='string'&&s.length<=n;
 const decimal=(n,d)=>Number.isFinite(n)&&Number(n.toFixed(d))===n;
 return r&&str(r.id,100)&&r.id&&Number.isSafeInteger(r.created)&&str(r.item,120)&&r.item.trim()&&str(r.supplier,150)&&str(r.notes,2000)&&
 states.includes(r.status)&&categories.includes(r.cat)&&units.includes(r.unit)&&decimal(r.qty,r.unit==='Meters'?3:0)&&r.qty>0&&r.qty<=1e6&&
 decimal(r.rate,2)&&r.rate>=0&&r.rate<=1e7;
}
async function parseBackup(file){
 const data=JSON.parse(await file.text());
 if(data?.format!=='ganpati-buying-v1'||!Array.isArray(data.items))throw Error();
 const ids=new Set();
 for(const r of data.items){
  if(!valid(r)||ids.has(r.id))throw Error();
  ids.add(r.id);
  if(r.photo!==null){
   if(typeof r.photo!=='string'||!r.photo.startsWith('data:image/jpeg;base64,'))throw Error();
   const binary=atob(r.photo.slice(23));
   r.photo=new Blob([Uint8Array.from(binary,c=>c.charCodeAt(0))],{type:'image/jpeg'});
   const image=new Image(),url=URL.createObjectURL(r.photo);
   try{
    image.src=url;await image.decode();
    if(Math.max(image.naturalWidth,image.naturalHeight)>960)throw Error();
   }finally{URL.revokeObjectURL(url)}
  }
 }
 return data.items;
}
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return;
 $('file').value='';$('restore').disabled=true;alertUser('Checking backup…');
 try{
  const records=await parseBackup(file).catch(()=>{throw Error('Invalid or unreadable backup. Your list is unchanged.')});
  if(!$('storage').open||!confirm('Replace all '+count(rows.length)+' with '+count(records.length)+' from this backup? This cannot be undone.')){alertUser('Restore cancelled');return}
  await write(s=>{s.clear();for(const r of records)s.add(r)});
  clearFilters();$('storage').close();alertUser('List restored');
 }catch(e){report(e)}finally{$('restore').disabled=false}
};
let summary=[];
$('export').onclick=()=>{
 summary=visible.slice();
 $('text').value=['Ganpati Cloth Store • Buying list',...summary.map((r,i)=>[
  (i+1)+'. '+r.item+' ('+r.cat+') — '+r.status,r.supplier,r.qty+' '+r.unit.toLowerCase()+' × '+money(Math.round(r.rate*100))+' = '+money(amount(r)),r.notes
 ].filter(Boolean).join('\n')),count(summary.length)+' • Total '+money(sum(summary))].join('\n\n');
 $('send').hidden=!navigator.share;show('summary');
};
$('send').onclick=async()=>{try{await navigator.share({text:$('text').value})}catch(e){if(e.name!=='AbortError')report(e)}};
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('text').value);alertUser('Copied')}
 catch{$('text').select();alertUser('Select Copy in your browser.')}
};
$('csv').onclick=()=>{
 const quote=v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
 const lines=[['Item','Category','Supplier','Status','Quantity','Unit','Rate (INR)','Total (INR)','Notes'],
 ...summary.map(r=>[r.item,r.cat,r.supplier,r.status,r.qty,r.unit,r.rate,(amount(r)/100).toFixed(2),r.notes]),
 ['Total','','','','','','',(sum(summary)/100).toFixed(2),'']];
 download('\uFEFF'+lines.map(row=>row.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8','csv');
};
async function offline(){
 try{
  await navigator.serviceWorker.register('./sw.js');
  await navigator.serviceWorker.ready;
  $('offline').textContent='Offline ready';$('offline').className='ready';
 }catch{$('offline').textContent='Offline cache unavailable'}
}
init();offline();
