window.AdminTrashSync=(()=>{
'use strict';
const branch='admin-trash',path='/contents/site-trash.json';
const changed='Корзина изменилась на другом устройстве. Обновите список и повторите действие.';
async function connect(token,name){
if(!window.isSecureContext||!token)throw Error('Введите ключ GitHub на защищённой странице.');
if(!/^bgt29\/[a-z0-9][a-z0-9_.-]*$/i.test(name))throw Error('Выберите приватный репозиторий владельца bgt29.');
const repo='/repos/'+name;
let controller,owner,version=null,data={format:1,items:[],password:null,recovery:null};
async function request(url,method='GET',body){
if(!token)throw Error('Подключите GitHub заново.');
controller=new AbortController();
const timeout=setTimeout(()=>controller.abort(),25000);
try{
const res=await fetch('https://api.github.com'+url,{method,signal:controller.signal,cache:'no-store',redirect:'error',credentials:'omit',
headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
body:body?JSON.stringify(body):undefined});
if(!res.ok){
const error=Error(({401:'Проверьте срок действия ключа.',403:'Нет доступа. Проверьте права Contents и лимиты GitHub.',
404:'Приватный репозиторий или ветка недоступны.',409:changed,422:changed})[res.status]||'GitHub ответил '+res.status);
error.status=res.status;throw error;
}
return await res.json();
}catch(e){
if(!e.status)throw Error('Нет подтверждения от GitHub. Обновите корзину перед повторной попыткой.');
throw e;
}finally{clearTimeout(timeout);}
}
async function checkRepo(){
const info=await request(repo);
if(info.private!==true||info.visibility!=='private'||!owner||info.owner?.id!==owner||
info.full_name?.toLowerCase()!==name.toLowerCase()||info.default_branch===branch||info.archived||info.permissions?.push===false)
throw Error('Нужен собственный приватный репозиторий с правом записи и отдельной веткой корзины.');
return info;
}
async function save(next){
await checkRepo();
const items=next.items.filter(x=>AdminTrash.live(x,Date.now()));
next={...next,items};
const bytes=new TextEncoder().encode(JSON.stringify(next));
if(bytes.length>950000)throw Error('Общая корзина заполнена. Освободите место перед добавлением.');
const content=btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''));
const result=await request(repo+path,'PUT',{branch,message:'Обновление корзины редактора',content,sha:version||undefined});
if(!result.content?.sha)throw Error('Обновите список, чтобы проверить результат записи.');
version=result.content.sha;data=next;
}
async function refresh(){
await checkRepo();
let file;
try{file=await request(repo+path+'?ref='+branch);}
catch(e){if(e.status===404&&!version)return false;throw e;}
let fresh;
try{
fresh=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))));
if(!file.sha||fresh.format!==1||!Array.isArray(fresh.items)||
!fresh.items.every(x=>Number.isFinite(x.date)&&Number.isInteger(x.index)&&x.index>=0&&x.record&&typeof x.record==='object'&&
typeof x.label==='string'&&AdminFields.groups.some(g=>g.create&&g.key===x.target))||
![fresh.password,fresh.recovery].every(x=>x===null||typeof x==='string'&&/^[\w+/]{22}==\.[\w+/]{43}=$/.test(x))||
!!fresh.password!==!!fresh.recovery)throw Error();
}catch(e){throw Error('Не удалось прочитать файл корзины. Перезапись отменена.');}
version=file.sha;
if(JSON.stringify(data)!==JSON.stringify(fresh))data=fresh;
if(data.items.some(x=>!AdminTrash.live(x,Date.now())))await save(data);
return true;
}
async function initialize(){
const info=await checkRepo();
try{await request(repo+'/git/ref/heads/'+branch);}
catch(e){
if(e.status!==404)throw e;
const base=await request(repo+'/git/ref/heads/'+encodeURIComponent(info.default_branch));
await request(repo+'/git/refs','POST',{ref:'refs/heads/'+branch,sha:base.object.sha});
}
if(!await refresh())await save(data);
}
const user=await request('/user');
if(user.login?.toLowerCase()!=='bgt29')throw Error('Для корзины нужен аккаунт владельца сайта.');
owner=user.id;
await refresh();
return {name,get ready(){return !!version;},get data(){return data;},initialize,refresh,
write:items=>save({...data,items}),
async setPassword(value){
const code=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').match(/.{4}/g).join('-');
const password=await AdminTrash.verifier(value),recovery=await AdminTrash.verifier(code);
await save({...data,password,recovery});
return code;
},
close(){token='';controller?.abort();data={items:[]};}
};
}
return {connect};
})();
