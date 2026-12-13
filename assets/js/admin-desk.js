'use strict';
window.AdminDesk = function({el,button,groups,open,create,photo}){
const $=id=>document.getElementById(id);
const title=v=>window.AdminFields.title(v,'ru');
const times=new WeakMap();
let tick=0, entries=[];
const icons={
portfolio:'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 6 M15 9h.1',
articles:'M5 4h14v16H5z M9 9h6 M9 13h6 M9 17h3',
reviews:'M4 4h16v13H9l-5 4z M8 9h8 M8 13h5',
services:'M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M12 11v3',
links:'M10 14l4-4 M8 11l-2 2a4 4 0 0 0 6 6l2-2 M16 13l2-2a4 4 0 0 0-6-6l-2 2'
};
function icon(key){
const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
const path=document.createElementNS(svg.namespaceURI,'path');
svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
path.setAttribute('d',icons[key]);svg.append(path);return svg;
}
for(const [key,name] of Object.entries({portfolio:'Работа',articles:'Статья',reviews:'Отзыв',services:'Услуга',links:'Ссылка'})){
const b=button(name,()=>create(key));b.prepend(icon(key));$('compose').append(b);
}
function strings(v){
if(typeof v==='string')return v;
if(v&&typeof v==='object')return Object.values(v).map(strings).join(' ');
return '';
}
function missing(v,path=[],labels=[]){
if(!v||typeof v!=='object')return labels;
if(Object.hasOwn(v,'ru')||Object.hasOwn(v,'en')){
const ru=strings(v.ru).trim(),en=strings(v.en).trim();
if(!!ru!==!!en)labels.push((ru?'EN':'RU')+' · '+path.map(k=>window.AdminFields.names[k]||k).join(' / '));
}else for(const [key,value] of Object.entries(v))missing(value,path.concat(Array.isArray(v)?Number(key)+1:key),labels);
return labels;
}
function records(config,original,media){
const out=[];
for(const g of groups.filter(g=>g.create)){
const read=c=>g.path.reduce((v,k)=>v[k],c);
const old=read(original),ids=new Map(old.filter(x=>x.id).map(x=>[x.id,x]));
const seen=new Map();
for(const row of old){
const key=JSON.stringify(row);
seen.set(key,(seen.get(key)||0)+1);
}
read(config).forEach((row,index)=>{
const sig=JSON.stringify(row);
const same=seen.get(sig)>0;
if(same)seen.set(sig,seen.get(sig)-1);
const hasPhotos=['portfolio','articles'].includes(g.key)&&row.id&&media.some(m=>m.work===row.id||m.work===row.id+'-en');
const status=!same?(row.id&&!ids.has(row.id)?'Новая запись':'Изменено'):hasPhotos?'Добавлены фото':'';
const label=title(row.title||row.name||row.label||row.group)||'Без названия';
const detail=row.id||title(row.what||row.url||row.handle)||'';
const hint=[g.name,detail,row.date].filter(Boolean).join(' · ');
const gaps=status&&config.english?.enabled?missing(row):[];
out.push({g,row,index,label,hint,status,gaps,txt:strings([label,hint,row]).toLowerCase()});
});
}
return out;
}
function line(item,checks=false){
const {g,row,index,label,hint,status,gaps}=item;
const b=button('',()=>open(g,index),'desk-record');
const src=photo(g,row);
if(src){const img=el('img');img.alt='';img.src=src;img.loading='lazy';b.append(img);}
else b.append(icon(g.key));
const text=el('span');text.append(el('strong',label),el('small',hint));
if(checks&&gaps.length)text.append(el('small','Проверьте перевод: '+gaps.slice(0,3).join(', ')+(gaps.length>3?' и ещё '+(gaps.length-3):''),'gap-note'));
b.append(text);
if(status)b.append(el('small',status,'draft-status'));
return b;
}
function changed(items){return items.filter(x=>x.status).sort((a,b)=>(times.get(b.row)||0)-(times.get(a.row)||0));}
function find(){
const query=$('desk-search').value.trim().toLowerCase();
const results=$('desk-results');
results.replaceChildren();results.hidden=!query;
$('home-panels').hidden=!!query;
if(!query)return;
const matches=entries.filter(item=>item.txt.includes(query));
results.append(el('p',matches.length?'Найдено записей: '+matches.length:'Ничего не найдено. Проверьте запрос или попробуйте другое слово.','hint'));
for(const item of matches)results.append(line(item));
}
$('desk-search').oninput=find;
$('desk-search').onkeydown=e=>{
if(e.key==='Escape'){$('desk-search').value='';find();}
if(e.key==='Enter')$('desk-results').querySelector('button')?.click();
};
return {
touch(row){if(row)times.set(row,++tick);},
show(config,original,media){
entries=records(config,original,media);
const box=$('draft-records'),items=changed(entries);
box.replaceChildren();box.hidden=!items.length;
if(items.length){
box.append(el('h2','В черновике'));
for(const x of items)box.append(line(x,true));
}
find();
},
review(panel,config,original,media){
const items=changed(records(config,original,media));
if(!items.length)return;
const box=el('section',undefined,'draft-summary');
box.append(el('h3','Перейти к записи'));
for(const x of items)box.append(line(x,true));
panel.append(box);
}
};
};
