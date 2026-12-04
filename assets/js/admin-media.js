window.AdminMedia=(function(){
'use strict';
let db;
async function store(mode,action){
if(!db)db=await new Promise((ok,fail)=>{const r=indexedDB.open('kb-editor-media',1);
r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'key'});
r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});
return new Promise((ok,fail)=>{const tx=db.transaction('photos',mode),result=action(tx.objectStore('photos'));
tx.oncomplete=()=>ok(result?.result);tx.onabort=tx.onerror=()=>fail(tx.error||Error('Не удалось сохранить фотографии в браузере.'));});
}
async function list(){return (await store('readonly',s=>s.getAll())).sort((a,b)=>a.time-b.time||a.key.localeCompare(b.key));}
async function add(work,files){
const records=await list();let size=records.reduce((n,x)=>n+x.file.size,0);
const additions=[];
for(const file of files){
if(!['image/jpeg','image/png'].includes(file.type))throw Error('Для галереи выберите JPG или PNG.');
if(file.size>20*1024*1024)throw Error('Для одного фото доступно до 20 МБ.');
const bytes=await file.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join(''),key=work+':'+hash;
const signature=new Uint8Array(bytes,0,Math.min(8,bytes.byteLength));
const expected=file.type==='image/png'?[137,80,78,71,13,10,26,10]:[255,216,255];
if(!expected.every((v,i)=>signature[i]===v))throw Error('Файл не распознан как JPG или PNG.');
if(records.some(x=>x.key===key)||additions.some(x=>x.key===key))continue;
size+=file.size;if(size>50*1024*1024)throw Error('За одну сборку можно добавить до 50 МБ фотографий.');
if(records.length+additions.length>=150)throw Error('За одну сборку можно добавить до 150 фото.');
additions.push({key,work,hash,file,time:Date.now()+additions.length});
}
await store('readwrite',s=>{additions.forEach(x=>s.put(x));});return list();
}
async function remove(items){await store('readwrite',s=>{items.forEach(x=>s.delete(x.key));});return list();}
async function payload(records){
const result=[];
for(const x of records){
const uri=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(x.file);});
result.push({work:x.work,hash:x.hash,ext:x.file.type==='image/png'?'.png':'.jpg',data:uri.slice(uri.indexOf(',')+1)});
}
return result;
}
return {list,add,remove,payload};
})();
