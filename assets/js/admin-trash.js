window.AdminTrash=(()=>{
'use strict';
const ttl=30*24*60*60*1000;
const passwordKey='kb-editor-trash-password-v1';
const live=(item,now)=>!Number.isFinite(item.date)||item.date+ttl>now;
function prune(raw,now){
if(!raw)return raw;
const data=JSON.parse(raw);
let changed=false;
for(const name of ['trash','savedTrash']){
const rows=data[name];
if(!Array.isArray(rows))continue;
const kept=rows.filter(item=>live(item,now));
if(kept.length===rows.length)continue;
changed=true;
if(kept.length||name==='savedTrash'&&data.trash?.length)data[name]=kept;
else delete data[name];
}
if(!changed)return raw;
return Object.keys(data).length?JSON.stringify(data):'';
}
function password(){return localStorage.getItem(passwordKey);}
function checkPasswordVersion(expected){
if(password()!==expected)throw Error('Пароль изменился в другой вкладке. Откройте корзину заново.');
}
async function digest(value,salt){
if(!window.crypto?.subtle)throw Error('Для пароля откройте редактор через HTTPS или localhost.');
const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(value),'PBKDF2',false,['deriveBits']);
const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,256);
return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
async function verifyHash(expected,value,recover=false){
if(!expected)throw Error('Сначала задайте пароль корзины.');
const [salt,hash]=expected.split('.');
if(!value||await digest(value,Uint8Array.from(atob(salt),c=>c.charCodeAt(0)))!==hash)
throw Error(recover?'Неверный код восстановления.':'Неверный пароль.');
}
async function verify(expected,value){
await verifyHash(expected,value);
checkPasswordVersion(expected);
}
async function verifier(value){
const salt=crypto.getRandomValues(new Uint8Array(16));
return btoa(String.fromCharCode(...salt))+'.'+await digest(value,salt);
}
async function setPassword(expected,current,value,active){
if(expected!==null)await verify(expected,current);
const hash=await verifier(value);
checkPasswordVersion(expected);
if(active())localStorage.setItem(passwordKey,hash);
}
return {ttl,verifyHash,verifier,live,prune,passwordKey,password,verify,setPassword,checkPasswordVersion};
})();
