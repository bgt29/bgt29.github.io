(function () {
'use strict';
if (self !== top) { document.body.replaceChildren(); return; }
document.body.hidden = false;
const $ = id => document.getElementById(id);
const F = window.AdminFields, parse = window.AdminData.parse;
const $desk=$('desk'), modal=$('dialog'), panel=$('dialog-body');
let group=F.groups[0], selected=0, lang='ru', editing=false, model, base='', key='', auth=null, sha='', handle=null;
let githubRequest=null, leftGithub=false;
let bridge=null, media=[], gallery={}, mediaUrls=[], previewStyle, timer, notification, dirty=false, busy=false, stored='', stale=false;
try { sessionStorage.removeItem('admin-auth');localStorage.removeItem('admin-auth'); } catch(e) {   }
const repoDefault='bgt29/bgt29.github.io';
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function button(text,action,cls){const n=el('button',text,cls);n.type='button';n.onclick=action;return n;}
function notify(s){clearTimeout(notification);$('notice').textContent=s;notification=setTimeout(()=>$('notice').textContent='',6000);}
function dialog(title){modal.classList.remove('wide');panel.replaceChildren();$('dialog-title').textContent=title;if(!modal.open)modal.showModal();}
function problem(s){const n=el('p',s,'dialog-error');n.setAttribute('role','alert');panel.prepend(n);}
function fieldLabel(parent,label,control){const wrap=el('label',undefined,'field');wrap.append(el('span',label),control);parent.append(wrap);return control;}
const at=(path,obj=model.config)=>path.reduce((v,k)=>v[k],obj);
const human=k=>F.names[k]||k;
function rows(){return group.entries?group.entries.map(p=>at(p)):at(group.path);}
function currentPath(){return group.entries?group.entries[selected]:group.path.concat(selected);}
function title(row,i){return group.entries?human(group.entries[i].at(-1)):F.title(row.title||row.name||row.label||row.group,lang)||'Новая запись';}
function updateState(){
for(const [path,url] of draftThumbnails){
if(auth||!media.some(x=>x.work==='@library'&&mediaPath(x)===path)){URL.revokeObjectURL(url);draftThumbnails.delete(path);}
}
$('state').textContent=stale?'Версия изменилась':dirty?'Есть черновик':'Изменений нет';
$('source').textContent=auth?auth.repo+' / '+auth.branch:handle?'Файл на компьютере':'Локальный черновик в браузере';
const changed=dirty||(!auth&&media.length>0);if(!dirty&&!auth&&media.length)$('state').textContent='Фотографии в черновике: '+media.length;
$('review').disabled=!changed||busy;$('reset').disabled=!changed||busy;
$('account').textContent=auth?'Подключение GitHub':'Подключить GitHub';
}
function noteChange(){dirty=true;updateState();clearTimeout(timer);timer=setTimeout(persist,350);}
function persist(){
if(!model||!dirty)return;
const text=model.text();dirty=text!==base;
try{
const latest=localStorage.getItem(key)||'';
if(latest!==stored){stale=true;notify('Черновик изменился в другой вкладке. Скачайте свою копию.');updateState();return;}
if(dirty){const s=JSON.stringify({base:base,text:text});localStorage.setItem(key,s);stored=s;}
else{localStorage.removeItem(key);stored='';}
}catch(e){notify('Браузер не сохранил черновик. Скачайте файл в окне проверки.');}
updateState();
}
function openData(source,scope,restore=true){
clearTimeout(timer);
let next=parse(source), draft='', conflict=false;
const storageKey='kb-editor-v1:'+scope;
try{draft=localStorage.getItem(storageKey)||'';
if(draft&&restore){const saved=JSON.parse(draft);next=parse(saved.text);conflict=saved.base!==source;if(conflict)source=saved.base;}
}catch(e){throw new Error('Не удалось прочитать данные черновика. '+e.message);}
const firstLoad=!model;
model=next;base=source;key=storageKey;stored=draft;stale=conflict;dirty=model.text()!==base;
selected=0;registry.clear();screen='home';editing=false;if(firstLoad)restoreRoute();else render('replace');
if(conflict)notify('На сайте уже другая версия. Черновик сохранён, его можно скачать.');
}
function reset(){
if(!confirm('Сбросить черновик и загрузить исходную версию?'))return;
run(async()=>{const source=auth?await remoteFile(auth):{text:handle?await (await handle.getFile()).text():await localFile()};
if(auth)sha=source.sha;else if(media.length)media=await AdminMedia.remove(media);clearTimeout(timer);localStorage.removeItem(key);openData(source.text,key.slice('kb-editor-v1:'.length),false);notify('Исходная версия загружена.');});
}
let screen='home';
const rowKeys=new WeakMap();
let sequence=0;
function recordKey(row,index){
if(group.entries)return group.entries[index].join('.');
if(row.id)return row.id;
if(!rowKeys.has(row))rowKeys.set(row,'~'+(++sequence));
return rowKeys.get(row);
}
function syncRoute(mode){
const slug=editing&&rows()[selected]?recordKey(rows()[selected],selected):'';
const hash='#'+(screen==='home'?'home':group.key+(slug?'/'+encodeURIComponent(slug):''));
if(location.hash!==hash)history[mode==='replace'?'replaceState':'pushState'](null,'',hash);
}
function restoreRoute(){
const [section,encoded]=location.hash.slice(1).split('/');
const g=F.groups.find(item=>item.key===section);
if(!g){editing=false;screen='home';}
else{
group=g;let slug='';try{slug=decodeURIComponent(encoded||'');}catch{}
const index=slug?rows().findIndex((row,i)=>slug.startsWith('~')?rowKeys.get(row)===slug:recordKey(row,i)===slug):-1;
selected=Math.max(0,index);editing=index>=0;screen=editing?'card':'list';part='main';
}
if(modal.open)modal.close();render('replace');
}
window.addEventListener('hashchange',()=>{if(model)restoreRoute();});
const registry=window.AdminRegister({
element:el,button,config:()=>model.config,getGroup:()=>group,getRows:rows,title,dialog,panel,
thumbnail:row=>{
if(!['portfolio','articles'].includes(group.key))return '';
const ph=window.SITE_GALLERY(row,lang,gallery)[0];return ph?previewUrl(ph.thumb):'';
},
open:index=>{selected=index;part='main';editing=true;render();$('record-title').focus();}
});
function openGroup(g){
group=g;part='main';selected=0;editing=false;screen='list';render();$('section-title').focus();
}
function goHome(){if(!model)return;screen='home';editing=false;render();$('home-title').focus();}
function overview(){
workspace(false);
const root=$('collections');root.replaceChildren();
F.groups.forEach(g=>{
const b=button(g.name,()=>openGroup(g),'collection');
b.append(el('strong',String(g.entries?g.entries.length:at(g.path).length)));root.append(b);
});
}
function drawNav(){
const nav=$('sections');nav.replaceChildren();
F.groups.forEach(g=>{
const b=button(g.name,()=>openGroup(g));
b.append(el('small',String(g.entries?g.entries.length:at(g.path).length)));
if(group===g&&screen!=='home'){b.classList.add('active');b.setAttribute('aria-current','page');}
nav.append(b);
});
}
function drawList(){if(screen==='list'&&!editing)registry.render();}
function render(mode){
if(editing)screen='card';else if(screen==='card')screen='list';
$desk.setAttribute('aria-busy','false');$desk.classList.toggle('editing',editing);$desk.dataset.screen=screen;
$('overview').hidden=screen!=='home';$('home').setAttribute('aria-current',screen==='home'?'page':'false');
drawNav();$('section-title').textContent=group.name;$('section-title').tabIndex=-1;
$('back').textContent=group.name;$('add').hidden=!group.create;
$('add').textContent=({services:'Добавить услугу',portfolio:'Добавить работу',articles:'Добавить статью',reviews:'Добавить отзыв',links:'Добавить ссылку'})[group.key]||'Добавить';
syncRoute(mode);updateState();
if(screen==='home')overview();else if(editing)drawForm();else drawList();
}
function move(arr,index,delta){
const target=index+delta;if(target<0||target>=arr.length)return;
const value=arr.splice(index,1)[0];arr.splice(target,0,value);noteChange();
}
function arrows(parent,arr,index,refresh){
for(const [delta,text] of [[-1,'Выше'],[1,'Ниже']]){
const b=button(text,()=>{move(arr,index,delta);refresh(delta);},'mini');
b.disabled=index+delta<0||index+delta>=arr.length;parent.append(b);
}
}
function add(){part='main';rows().unshift(group.create(model.config));selected=0;$('find').value='';editing=true;noteChange();render();$('form').querySelector('input,textarea')?.focus();}
function optionSelect(entries,value){const s=el('select');entries.forEach(([id,label])=>{const o=el('option',label);o.value=id;s.append(o);});s.value=value;return s;}
function choice(path,v){
const c=model.config,k=path.at(-1);
if(path.length!==currentPath().length+1)return;
if(k==='section'&&group.key==='services')return c.services.sections.map(o=>[o.id,F.title(o.title,lang)]);
if(k==='category'&&group.key==='portfolio')return c.portfolio.categories.map(o=>[o.id,F.title(o.name,lang)]);
if(k==='group'&&group.key==='reviews')return Object.entries(c.reviews.groups).map(([id,t])=>[id,F.title(t,lang)]);
}
function appendChoices(parent,arr,path){
const k=path.at(-1), article=path.includes('body')&&(k==='ru'||k==='en');
const choices=article?[['Абзац',()=> ''],['Подзаголовок',()=>({h:''})],['Список',()=>({list:['']})],['Примечание',()=>({note:''})],['Фото',()=>({photo:1,caption:''})]]:[['Добавить строку',()=>F.templates[k]?F.templates[k]():arr.length?blank(arr[arr.length-1]):'']];
choices.forEach(([label,make])=>parent.append(button(label,()=>{arr.push(make());noteChange();drawForm(path);},'mini')));
}
function blank(v){if(Array.isArray(v))return [];if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,val])=>[k,blank(val)]));return typeof v==='number'?0:typeof v==='boolean'?false:'';}
function priceParts(value) {
if (typeof value !== 'string') return null;
return /^([^\d]*?)(\d{1,3}(?:[ ,\u00a0\u202f]\d{3})+|\d+)(\s*([₽%])[^\d]*)$/u.exec(value);
}
function field(parent,path,label,expand){
const k=path.at(-1),obj=at(path.slice(0,-1)),v=obj[k];
if (k === 'basePrice' && v === true && path.at(-3) === 'prices') {
parent.append(el('p', 'Сумма берётся из поля «Цена» этой услуги.', 'hint'));
return;
}
if(v!==null&&typeof v==='object'){
if(!Array.isArray(v)&&(Object.hasOwn(v,'ru')||Object.hasOwn(v,'en'))&&Object.keys(v).every(s=>s==='ru'||s==='en')){
if(!Object.hasOwn(v,lang)){
parent.append(button('Добавить '+(lang==='en'?'английский':'русский')+' вариант · '+label,()=>{v[lang]=Array.isArray(v.ru||v.en)?[]:'';noteChange();drawForm(path);},'mini'));return;
}
field(parent,path.concat(lang),label,expand);return;
}
const lineName=typeof k==='number'?F.title(v.title||v.name||v.q||v.h||v.caption,lang):'';
const d=el('details'),sum=el('summary',(lineName||label)+(Array.isArray(v)?' · '+v.length:''));d.dataset.path=JSON.stringify(path);d.open=expand.some(p=>p===d.dataset.path);d.append(sum);parent.append(d);
if(Array.isArray(v)){
v.forEach((item,i)=>{const line=el('div',undefined,'sub');d.append(line);field(line,path.concat(i),'Строка '+(i+1),expand);
arrows(line,v,i,()=>drawForm(path));line.append(button('Убрать строку',()=>{if(confirm('Убрать строку '+(i+1)+' из черновика?')){v.splice(i,1);noteChange();drawForm(path);}},'mini danger'));});appendChoices(d,v,path);
}else Object.keys(v).forEach(prop=>field(d,path.concat(prop),human(prop),expand));
return;
}
const options=choice(path,v);
let input=options?optionSelect(options,v):el(typeof v==='string'&&(v.length>90||['body','description','short','lead','heroLead','quote','text','bio'].some(s=>path.includes(s)))?'textarea':'input');
if(!options){if(typeof v==='boolean'){input.type='checkbox';input.checked=v;}else{if(typeof v==='number')input.type='number';input.value=v??'';}}
fieldLabel(parent,label,input);
if(typeof v==='string'&&['avatar','image','photo'].includes(k)&&/^\/?assets\//.test(v)){
const img=el('img',undefined,'field-image');img.alt=label;img.src=previewUrl('/'+v.replace(/^\//,''));parent.append(img);
input.addEventListener('change',()=>{
const value=input.value.trim();
img.hidden=!/^\/?assets\//.test(value);
if(!img.hidden)img.src=previewUrl('/'+value.replace(/^\//,''));
});
parent.append(button('Изменить изображение',()=>showMedia(url=>{obj[k]=url.replace(/^\//,'');noteChange();drawForm(path);})));
}
const peer = k === 'ru' ? 'en' : 'ru';
const pairedPrice = path.at(-2) === 'price' && (k === 'en' || k === 'ru');
const initial = pairedPrice && priceParts(v);
const peerValue = pairedPrice && obj[peer];
const translated = pairedPrice && priceParts(peerValue);
if (initial && translated && initial[4] === translated[4]) {
parent.append(el('span','При изменении суммы она обновится и во втором языке.','hint'));
}
input.addEventListener('input',()=>{
if (initial && translated && initial[4] === translated[4]) {
const updated = priceParts(input.value);
const digits = amount => amount.replace(/[^0-9]/g,'');
obj[peer] = peerValue;
if (updated && updated[4] === initial[4] && digits(updated[2]) !== digits(initial[2])) {
const number = digits(updated[2]).replace(/\B(?=(\d{3})+(?!\d))/g, peer === 'en' ? ',' : ' ');
obj[peer] = translated[1] + number + translated[3];
}
}
if(typeof v==='number'&&(input.value===''||!Number.isFinite(input.valueAsNumber))){input.setCustomValidity('Введите число');input.reportValidity();return;}
input.setCustomValidity('');
obj[k]=typeof v==='boolean'?input.checked:typeof v==='number'?input.valueAsNumber:input.value;
if(k==='id')syncRoute('replace');
noteChange();drawList();$('record-title').textContent=title(rows()[selected],selected);
});
}
function galleryId(row){
return lang==='en'&&gallery[row.id+'-en']?row.id+'-en':row.id;
}
function originals(row){
return gallery[galleryId(row)]||[];
}
function inspectPhoto(row,index){
const original=originals(row)[index],key=original.jpg||original.src;
const photo=window.SITE_GALLERY(row,lang,gallery)[index];
dialog(index?'Фото '+(index+1):'Обложка');const img=el('img',undefined,'photo-inspect');
img.src=previewUrl(photo.src);img.alt=title(row,selected);panel.append(img);
if(model.config.english?.enabled&&row.title?.en)panel.append(el('p',gallery[row.id+'-en']?'Фото для версии '+lang.toUpperCase()+'.':'Это фото используется в русской и английской версиях.','hint'));
let captionChanged=false;
modal.addEventListener('close',()=>{if(captionChanged&&editing&&rows()[selected]===row)drawForm();},{once:true});
if(group.key==='articles'){
const raw=row.body,body=Array.isArray(raw)?raw:(raw?.[lang]||raw?.ru||[]);
function caption(label,initial,save){
const input=el('textarea');input.rows=2;input.value=F.title(initial,lang);
fieldLabel(panel,label+' · '+lang.toUpperCase(),input);
input.oninput=()=>{save(input.value);captionChanged=true;noteChange();};
}
if(index===0)caption('Подпись обложки',row.coverCaption,value=>{
if(!row.coverCaption||typeof row.coverCaption==='string')row.coverCaption={ru:row.coverCaption||'',en:''};
row.coverCaption[lang]=value;
});
body.forEach((block,i)=>{
if(block?.photo!==index+1)return;
caption('Подпись в тексте',block.caption,value=>{
if(!Array.isArray(row.body)&&!Array.isArray(row.body[lang]))row.body[lang]=structuredClone(body);
const dest=(Array.isArray(row.body)?row.body:row.body[lang])[i];
if(Array.isArray(row.body)&&typeof dest.caption!=='object')dest.caption={ru:dest.caption||'',en:''};
if(dest.caption&&typeof dest.caption==='object')dest.caption[lang]=value;else dest.caption=value;
});
});
}
function replacePhoto(replacement){
(row.galleryEdits||={})[key]=replacement;noteChange();drawForm();notify('Изображение обновлено в черновике.');
}
if(!original.video){
panel.append(button('Заменить изображение',()=>showMedia((url,replacement)=>replacePhoto(replacement)),'primary'));
if(bridge&&!auth)panel.append(button('Кадрировать и повернуть',()=>{
dialog('Редактирование фото');
const container=el('div');panel.append(container);
window.AdminCrop({url:previewUrl(photo.src),panel:container,button,element:el,fieldLabel,
back:()=>inspectPhoto(row,index),error:problem,save:async(blob,w,h)=>{
const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
const file=new File([blob],row.id+'-foto-'+(index+1)+'-'+hash.slice(0,8)+'.png',{type:'image/png'});
media=await AdminMedia.add('@library',[file]);
const src='/assets/uploads/'+hash+'.png';
modal.close();replacePhoto({src,thumb:src,jpg:src,w,h,tw:w,th:h});
}});
}));
}
if(row.galleryEdits?.[key])panel.append(button('Вернуть исходное фото',()=>{
delete row.galleryEdits[key];if(!Object.keys(row.galleryEdits).length)delete row.galleryEdits;
noteChange();modal.close();drawForm();
}));
panel.append(button('Готово',()=>{modal.close();drawForm();}));
}
function recordPhotos(root,row){
const photos=window.SITE_GALLERY(row,lang,gallery),pending=auth?[]:media.filter(x=>x.work===galleryId(row));
const moduleImages=(row.modules||[]).map((x,i)=>({x,i})).filter(({x})=>x.type==='image'&&x.image);
const area=el('section',undefined,'record-media'),head=el('div',undefined,'section-head');area.append(head);
head.append(el('h3','Изображения'),button(photos.length||pending.length?'Открыть галерею':'Добавить фото',()=>{
if(!row.id){
part='settings';drawForm();
const address=Array.from(root.querySelectorAll('label')).find(label=>label.querySelector('span')?.textContent===human('id'));
address?.querySelector('input')?.focus();notify('Укажите адрес страницы для её галереи.');return;
}
part='photos';drawForm();
}));
const grid=el('div',undefined,'filmstrip');
function tile(src,label,open){
const b=button('',open);const img=el('img');img.alt='';img.src=src;
b.append(img,el('span',label));grid.append(b);
}
photos.slice(0,6).forEach((photo,i)=>tile(previewUrl(photo.thumb),i?'Фото '+(i+1):'Обложка',()=>inspectPhoto(row,i)));
pending.slice(0,Math.max(0,6-grid.children.length)).forEach(x=>{
const url=URL.createObjectURL(x.file);mediaUrls.push(url);tile(url,'В черновике',()=>{part='photos';drawForm();});
});
moduleImages.slice(0,Math.max(0,6-grid.children.length)).forEach(({x,i})=>tile(previewUrl(x.image),F.title(x.title,lang)||'Блок с фото',()=>{part='blocks';drawForm(currentPath().concat('modules',i));}));
if(grid.children.length)area.append(grid);else area.append(el('p','У записи пока нет фотографий.','hint'));
root.append(area);
}
function photosForm(root,row){
if(!['portfolio','articles'].includes(group.key)||!row.id)return;
const block=el('details');block.dataset.path='gallery';const existing=window.SITE_GALLERY(row,lang,gallery),pending=auth?[]:media.filter(x=>x.work===galleryId(row));
block.append(el('summary','Фотографии · '+(existing.length+pending.length)));root.append(block);
const grid=el('div',undefined,'photo-grid');block.append(grid);
function thumb(url,label){
const fig=el('figure'),img=el('img');img.src=url;img.loading='lazy';img.alt=label;fig.append(img,el('figcaption',label));grid.append(fig);return fig;
}
existing.forEach((photo,i)=>{
const fig=thumb(previewUrl(photo.thumb),i?'Фото '+(i+1):'Обложка');
const action=button('Открыть',()=>inspectPhoto(row,i),'mini');fig.append(action);
});
pending.forEach(x=>{const url=URL.createObjectURL(x.file);mediaUrls.push(url);const fig=thumb(url,x.file.name);
fig.append(button('Убрать',async()=>{try{media=await AdminMedia.remove([x]);drawForm(['gallery']);updateState();}catch(e){notify(e.message);}},'mini'));});
if(bridge&&!auth){const picker=el('input');picker.type='file';picker.accept='image/jpeg,image/png';picker.multiple=true;
fieldLabel(block,'Добавить фотографии',picker);picker.onchange=async()=>{try{media=await AdminMedia.add(galleryId(row),[...picker.files]);drawForm(['gallery']);updateState();}catch(e){notify(e.message);}};
block.append(el('p','Новые снимки появятся в галерее после локальной сборки.','hint'));
}else if(!existing.length)block.append(el('p','Фотографий пока нет.','hint'));
}
let part='main', libraryFiles=[];
const blockNames={text:'Текст',list:'Список',faq:'Вопрос и ответ',image:'Изображение'};
const personalKey='kb-editor-workspace-v1';
function mediaPath(item){
return '/assets/uploads/'+item.hash+(item.file.type==='image/png'?'.png':'.jpg');
}
const draftThumbnails=new Map();
function previewUrl(path){
const pending=!auth&&media.find(x=>x.work==='@library'&&mediaPath(x)===path);
if(!pending)return path;
if(!draftThumbnails.has(path))draftThumbnails.set(path,URL.createObjectURL(pending.file));
return draftThumbnails.get(path);
}
function libraryItems(){
const items=new Map();
const put=(url,title,thumb=url)=>{url='/'+url.replace(/^\/+/,'');items.set(url,{url,title,thumb});};
[...libraryFiles,'/assets/img/avatar.jpg','/assets/img/kit.jpg','/assets/img/og.jpg'].forEach(s=>put(s,s.split('/').pop(),'/'+s.replace(/^\/+/,'')));
const owners=[...model.config.portfolio.items,...model.config.articles.items];
for(const [id,images] of Object.entries(gallery)){
const name=F.title(owners.find(x=>x.id===id)?.title,'ru')||id;
images.forEach((v,i)=>put(v.src,name+' · '+(i+1),v.thumb));
}
const usage=new Map();
function collectImages(obj,owner){
if(!obj||typeof obj!=='object')return;
const name=F.title(obj.title,'ru')||owner;
for(const [field,value] of Object.entries(obj)){
if(typeof value==='string'&&/^\/?assets\/(?:img|uploads|portfolio)\/[\w./-]+\.(png|jpe?g|webp|svg)$/i.test(value)){
const url='/'+value.replace(/^\/+/,''),label=name||human(field);
if(!items.has(url))put(url,value.split('/').pop(),url);
if(!usage.has(url))usage.set(url,new Set());
usage.get(url).add(label);
}else if(value&&typeof value==='object')collectImages(value,name||human(field));
}
}
collectImages(model.config,'');
if(!auth)media.filter(x=>x.work==='@library').forEach(x=>put(mediaPath(x),x.file.name,mediaPath(x)));
for(const item of items.values()){
item.usage=[...(usage.get(item.url)||[])];
if(item.url.startsWith('/assets/uploads/')&&/^[a-f0-9]{64}\./.test(item.title))item.title=item.usage[0]||('Фото '+item.title.slice(0,8));
}
return [...items.values()];
}
async function showMedia(pick){
if(bridge&&!auth){try{const res=await fetch('/__editor/images',{cache:'no-store'});if(res.ok)libraryFiles=await res.json();}catch{}}
dialog(pick?'Выбрать изображение':'Медиатека');modal.classList.add('wide');
const search=el('input');search.type='search';search.placeholder='Название файла или работы';search.setAttribute('aria-label','Поиск изображений');
const grid=el('div',undefined,'image-library'),more=button('Показать ещё',()=>draw(limit+24));
let items=libraryItems(),limit=24,urls=[];
function clear(){urls.forEach(URL.revokeObjectURL);urls=[];}
modal.addEventListener('close',clear,{once:true});
function src(path){const file=!auth&&media.find(x=>x.work==='@library'&&mediaPath(x)===path);if(!file)return path;const u=URL.createObjectURL(file.file);urls.push(u);return u;}
function inspect(item){
grid.hidden=true;more.hidden=true;
const view=el('div',undefined,'asset-view'),img=el('img');img.src=src(item.url);img.alt=item.title;
view.append(button('← К изображениям',()=>{view.remove();grid.hidden=false;draw(limit);}),img,el('p',item.title));
if(item.usage.length)view.append(el('p','Используется: '+item.usage.join(', '),'hint'));
if(pick)view.append(button('Использовать изображение',async()=>{
try{
await img.decode();
const photo={src:item.url,thumb:item.url,jpg:item.url,w:img.naturalWidth,h:img.naturalHeight,tw:img.naturalWidth,th:img.naturalHeight};
for(const photos of Object.values(gallery)){
const found=photos.find(x=>x.src===item.url&&!x.video);
if(found){Object.assign(photo,found);break;}
}
modal.close();pick(item.url,photo);
}catch{problem('Не удалось открыть изображение. Выберите другой файл.');}
},'primary'));
panel.append(view);
}
function draw(count){
panel.querySelector('.asset-view')?.remove();grid.hidden=false;limit=count;clear();grid.replaceChildren();
const shown=items.filter(x=>[x.title,x.url,...x.usage].join(' ').toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()));
shown.slice(0,limit).forEach(item=>{const b=button('',()=>inspect(item));const img=el('img');img.src=src(item.thumb);img.loading='lazy';img.alt='';b.append(img,el('span',item.title));grid.append(b);});
if(!shown.length)grid.append(el('p','Изображений по запросу нет.','hint'));
more.hidden=shown.length<=limit;
}
panel.append(search);
if(bridge&&!auth){
const input=el('input');input.type='file';input.multiple=true;input.accept='image/jpeg,image/png';
fieldLabel(panel,'Загрузить JPG или PNG',input);
input.onchange=async()=>{try{const files=[...input.files];if(!files.length)return;media=await AdminMedia.add('@library',files);updateState();
items=libraryItems();
const uploads=media.filter(x=>x.work==='@library').map(mediaPath);
items.sort((a,b)=>uploads.indexOf(b.url)-uploads.indexOf(a.url));search.value='';draw(24);input.value='';}catch(e){problem(e.message);}};
}
search.oninput=()=>draw(24);panel.append(grid,more);draw(24);
}
function workspace(customize=true){
if(customize)dialog('Настроить быстрый доступ');
const box=customize?panel:$('quick');
let widgets=['services','articles','media'];
try{const saved=JSON.parse(localStorage.getItem(personalKey));if(Array.isArray(saved))widgets=saved.filter(x=>typeof x==='string');}catch{}
const catalog=Object.fromEntries(F.groups.map(g=>[g.key,g.name]));
catalog.media='Медиатека';catalog.review='Проверить изменения';
const current=rows()[selected],pin=editing&&group.create&&current?.id?'pin:'+group.key+':'+current.id:'';
if(pin)catalog[pin]='Открыть «'+title(current,selected)+'»';
function label(id){
if(!id.startsWith('pin:'))return catalog[id];
const [,section,slug]=id.split(':'),g=F.groups.find(g=>g.key===section&&g.path);
const record=g&&at(g.path).find(x=>x.id===slug);return record&&F.title(record.title,'ru');
}
function save(){try{localStorage.setItem(personalKey,JSON.stringify(widgets));}catch{notify('Браузер не сохранил виджеты.');}draw();if(screen==='home'&&customize)workspace(false);}
function go(id){
if(id==='media'){showMedia();return;}modal.close();
if(id==='review'){review();return;}
const [,section,slug]=id.split(':');group=F.groups.find(g=>g.key===(section||id));selected=slug?rows().findIndex(x=>x.id===slug):0;
editing=!!slug;screen=slug?'card':'list';part='main';render();
}
function draw(){
box.replaceChildren();
if(!widgets.length&&!customize)box.append(el('p','Добавьте нужные разделы кнопкой «Настроить виджеты».','hint'));
widgets.forEach((id,i)=>{const line=el('div',undefined,'widget-row'),name=label(id);
const open=button(name||'Запись удалена',()=>go(id));open.disabled=!name||(id==='review'&&$('review').disabled);
if(!customize){box.append(open);return;}
const up=button('↑',()=>{[widgets[i-1],widgets[i]]=[widgets[i],widgets[i-1]];save();});up.disabled=!i;up.setAttribute('aria-label','Поднять '+(name||'виджет'));
const del=button('Убрать',()=>{widgets.splice(i,1);save();},'mini');line.append(open,up,del);panel.append(line);
});
if(!customize)return;
const available=Object.keys(catalog).filter(k=>!widgets.includes(k));
if(available.length){const picker=optionSelect(available.map(k=>[k,catalog[k]]),available[0]);fieldLabel(panel,'Виджет для добавления',picker);
panel.append(button('Добавить виджет',()=>{widgets.push(picker.value);save();},'primary'));}
}
draw();
}
function moduleEditor(root,row,path,expanded){
const blocks=row.modules||[];
blocks.forEach((block,i)=>{
const d=el('details'),loc=path.concat('modules',i);d.dataset.path=JSON.stringify(loc);d.open=expanded.includes(d.dataset.path);
d.append(el('summary',blockNames[block.type]+(F.title(block.title,lang)?' · '+F.title(block.title,lang):'')));root.append(d);
field(d,loc.concat('title'),block.type==='faq'?'Вопрос':'Заголовок',expanded);
d.querySelector('.field input, .field textarea')?.addEventListener('input',()=>{
const heading=F.title(block.title,lang);
d.querySelector('summary').textContent=blockNames[block.type]+(heading?' · '+heading:'');
});
field(d,loc.concat('text'),({faq:'Ответ',list:'Пункты, каждый с новой строки',image:'Описание изображения',text:'Текст блока'})[block.type],expanded);
if(block.type==='image'){
if(block.image){const img=el('img',undefined,'field-image');img.src=previewUrl(block.image);img.alt=F.title(block.text,lang)||'Выбранное изображение';d.append(img);}
d.append(button('Выбрать из медиатеки',()=>showMedia(url=>{block.image=url;noteChange();drawForm(loc);})));
}
arrows(d,blocks,i,delta=>drawForm(path.concat('modules',i+delta)));
d.append(button('Удалить блок',()=>{if(confirm('Удалить блок из этой страницы?')){blocks.splice(i,1);noteChange();drawForm();}},'mini danger'));
});
if(!blocks.length)root.append(el('p','Дополнительные блоки появятся после основного содержания страницы.','hint'));
const picker=optionSelect(Object.entries(blockNames),'text');fieldLabel(root,'Тип блока',picker);
root.append(button('Добавить блок',()=>{const type=picker.value;
const block={type,title:{ru:'',en:''},text:{ru:'',en:''}};if(type==='image')block.image='';
(row.modules||=[]).push(block);noteChange();drawForm(path.concat('modules',row.modules.length-1));},'primary'));
}
$('library-media').onclick=()=>{if(model)showMedia();};
$('workspace').onclick=()=>{if(model)workspace();};
$('home').onclick=goHome;$('crumb-home').onclick=goHome;
function serviceWorks(root, service) {
const works = model.config.portfolio.items;
const byId = new Map(works.map(work => [work.id, work]));
const label = id => {
const work = byId.get(id);
return work ? F.title(work.title, lang) || id : id;
};
const categoryWorks = works.filter(work => work.category === service.cat).map(work => work.id);
const manual = Array.isArray(service.workIds);
const ids = manual ? service.workIds : categoryWorks;
const mode = button(manual ? 'Подбирать по категории' : 'Выбрать работы вручную', () => {
if (manual) delete service.workIds;
else service.workIds = categoryWorks.slice();
noteChange();
drawForm();
root.querySelector('[data-works-mode]')?.focus();
}, 'mini');
mode.dataset.worksMode = '';
root.append(el('p', manual
? 'Работы показаны в указанном порядке в обеих языковых версиях услуги.'
: 'Сайт автоматически подбирает работы из категории услуги.', 'hint'), mode);
const list = el('ol');
ids.forEach((id, index) => {
const item = el('li', label(id), 'sub');
if (manual) {
arrows(item, ids, index, delta => {
drawForm();
root.querySelectorAll('[data-work-remove]')[index + delta]?.focus();
});
const remove = button('Убрать', () => {
ids.splice(index, 1);
noteChange();
drawForm();
const remaining = root.querySelectorAll('[data-work-remove]');
const next = remaining[Math.min(index, remaining.length - 1)];
(next || root.querySelector('[data-work-picker]'))?.focus();
}, 'mini');
remove.dataset.workRemove = '';
remove.setAttribute('aria-label', 'Убрать: ' + label(id));
item.append(remove);
}
list.append(item);
});
if (ids.length) root.append(list);
else root.append(el('p', 'Связанных работ пока нет.', 'hint'));
if (!manual) return;
const choices = works.filter(work => work.id && !ids.includes(work.id));
if (!choices.length) return;
const picker = optionSelect([['', 'Выберите работу'], ...choices.map(work => [work.id, label(work.id)])], '');
picker.dataset.workPicker = '';
fieldLabel(root, 'Добавить из портфолио', picker);
const addWork = button('Добавить работу', () => {
if (!byId.has(picker.value) || ids.includes(picker.value)) return;
ids.push(picker.value);
noteChange();
drawForm();
(root.querySelector('[data-work-picker]') || root.querySelector('[data-works-mode]'))?.focus();
}, 'mini');
addWork.disabled = true;
picker.onchange = () => { addWork.disabled = !picker.value; };
root.append(addWork);
}
function drawForm(openPath){
const root=$('form'),expanded=Array.from(root.querySelectorAll('details[open]'),e=>e.dataset.path);
if(openPath)for(let i=1;i<=openPath.length;i++)expanded.push(JSON.stringify(openPath.slice(0,i)));
mediaUrls.forEach(u=>URL.revokeObjectURL(u));mediaUrls=[];
root.replaceChildren();$('ru').setAttribute('aria-pressed',String(lang==='ru'));$('en').setAttribute('aria-pressed',String(lang==='en'));
const row=rows()[selected];$('record-title').textContent=row?title(row,selected):'Выберите запись';if(!row)return;
const path=currentPath(),keys=Object.keys(row);
const skip=group.entries&&path.length===1&&['services','articles','portfolio','reviews'].includes(path[0])?['items','pages','rating']:[];
const main=group.first||keys.filter(k=>!skip.includes(k)).slice(0,8);
const modular=['services','portfolio','articles'].includes(group.key);
const prices=group.key==='services'?keys.filter(k=>/price|^calc$|^tariff/i.test(k)):[];
const mainKeys=main.filter(k=>keys.includes(k)&&!prices.includes(k)&&(!modular||!['id','section','category'].includes(k)));
const extra=keys.filter(k=>!skip.includes(k)&&!mainKeys.includes(k)&&!prices.includes(k)&&!['modules','galleryEdits','coverCaption','workIds'].includes(k));
const sections=[['main','Основное']];
if(prices.length)sections.push(['prices','Цены']);
if(group.key==='services')sections.push(['works','Примеры работ']);
if(modular)sections.push(['blocks','Блоки страницы']);
if(['portfolio','articles'].includes(group.key))sections.push(['photos','Фото']);
if(extra.length||group.create)sections.push(['settings','Параметры']);
if(!sections.some(x=>x[0]===part))part='main';
const nav=el('div',undefined,'form-sections');nav.setAttribute('role','group');nav.setAttribute('aria-label','Разделы карточки');
sections.forEach(([id,label])=>{const b=button(label,()=>{part=id;drawForm();root.querySelector('[aria-pressed=true]')?.focus();});b.dataset.part=id;b.setAttribute('aria-pressed',String(part===id));nav.append(b);});
if(sections.length>1)root.append(nav);
if(part==='main'&&['portfolio','articles'].includes(group.key))recordPhotos(root,row);
if(part==='main'||part==='prices'||part==='settings'){
const fields=part==='main'?mainKeys:part==='prices'?prices:extra;
fields.forEach(k=>field(root,path.concat(k),human(k),expanded));
}
if(part==='works')serviceWorks(root,row);
if(part==='blocks')moduleEditor(root,row,path,expanded);
if(part==='photos'){if(!row.id)root.append(el('p','Сначала укажите адрес страницы во вкладке «Параметры».','hint'));photosForm(root,row);const block=root.querySelector('[data-path="gallery"]');if(block)block.open=true;}
if(part==='settings'&&group.create){const actions=el('div',undefined,'edit-actions');root.append(actions);if(row.id)actions.append(button('Настроить быстрый доступ',()=>workspace()));arrows(actions,rows(),selected,delta=>{selected+=delta;render();});actions.append(button('Удалить запись',()=>{if(confirm('Удалить «'+title(row,selected)+'» из черновика?')){rows().splice(selected,1);selected=Math.max(0,selected-1);editing=false;screen='list';noteChange();render();}},'mini danger'));}
}
function collect(a,b,path,out){
if(a===b)return;
if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
if(Array.isArray(a)&&a.every(x=>x&&x.id)&&b.every(x=>x&&x.id)){
const before=new Map(a.map(x=>[x.id,x])),after=new Map(b.map(x=>[x.id,x]));
if(a.length===b.length&&a.some((x,i)=>x.id!==b[i].id)&&a.every(x=>after.has(x.id)))out.push({path:path.map(human).join(' › ')+' · Порядок',before:a.map(x=>x.id).join(', '),after:b.map(x=>x.id).join(', ')});
for(const id of new Set([...before.keys(),...after.keys()]))collect(before.get(id),after.get(id),path.concat(id),out);
}else for(const k of new Set([...Object.keys(a),...Object.keys(b)]))collect(a[k],b[k],path.concat(k),out);
}else out.push({path:path.map(human).join(' › '),before:a,after:b});
}
function format(v){if(v===undefined)return '';if(v&&typeof v==='object')return F.title(v.title||v.name||v.label,'ru')||v.id||JSON.stringify(v);return String(v);}
function download(text){const u=URL.createObjectURL(new Blob([text],{type:'text/javascript;charset=utf-8'})),a=el('a');a.href=u;a.download='config.js';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function routeKeys(c){
return JSON.stringify([c.english.enabled,...c.services.pages.map(x=>'service/'+x.id),...c.articles.items.map(x=>'article/'+x.id),...c.portfolio.items.map(x=>'work/'+x.category+'/'+x.id),...c.links.filter(x=>x.short).map(x=>'link/'+x.short)].sort());
}
async function styleForPreview(){
const response=await fetch('/assets/css/style.css');if(!response.ok)throw Error('Не удалось загрузить стили сайта.');
let css=await response.text();
const refs=[...new Set(Array.from(css.matchAll(/url\(\.\.\/(?:fonts|img)\/[^)]+\)/g),m=>m[0]))];
await Promise.all(refs.map(async ref=>{
const asset=await fetch('/assets/'+ref.slice(7,-1));if(!asset.ok)throw Error('Не удалось загрузить ресурс предпросмотра.');
const blob=await asset.blob(),uri=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(blob);});
css=css.split(ref).join('url("'+uri+'")');
}));
return css;
}
async function preview(){
dialog('Предпросмотр');modal.classList.add('wide');
const loading=el('p','Готовлю страницу…','hint');panel.append(loading);
const res=await fetch(lang==='en'?'/en/':'/',{cache:'no-store'});if(!res.ok)throw Error('Не удалось загрузить каркас сайта.');
const doc=new DOMParser().parseFromString(await res.text(),'text/html');
if(!previewStyle)previewStyle=await styleForPreview();
if(!modal.open||!panel.contains(loading))return;
const nodes=Array.from(doc.body.children).filter(n=>n.matches('main.page, footer.footer, .glow'));
if(!nodes.some(n=>n.matches('main.page')))throw Error('Каркас страницы отсутствует.');
const row=rows()[selected],page=({services:'service',articles:'article',portfolio:'work',reviews:'reviews',links:'home'})[group.key]||({contacts:'contacts',siteInfo:'site',articles:'articles',portfolio:'portfolio',services:'services',reviews:'reviews'})[currentPath()[0]]||'home';
const attrs={page:page};if(row&&group.key==='services')attrs.svc=row.id;if(row&&group.key==='articles')attrs.article=row.id;if(row&&group.key==='portfolio'){attrs.work=row.id;attrs.cat=row.category;}
const uploads={};
const content=JSON.stringify([row,model.config.hero]);
if(!auth)for(const x of media.filter(p=>p.work==='@library'&&content.includes(mediaPath(p).slice(1)))){
uploads[mediaPath(x)]=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(x.file);});
}
if(!modal.open||!panel.contains(loading))return;
const frame=el('iframe',undefined,'preview-loading');frame.title='Страница с вашими изменениями';frame.setAttribute('sandbox','allow-scripts');frame.src='/admin/preview.html';
frame.addEventListener('load',()=>frame.contentWindow.postMessage({type:'kb-preview',uploads,config:model.config,lang:lang,attrs:attrs,css:previewStyle,shell:nodes.map(n=>n.outerHTML).join(''),theme:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'},'*'),{once:true});
const response=e=>{if(e.source!==frame.contentWindow)return;if(e.data?.type==='kb-preview-done'){loading.remove();frame.classList.remove('preview-loading');}if(e.data?.type==='kb-preview-error')loading.textContent='Не удалось показать страницу.';};
window.addEventListener('message',response);modal.addEventListener('close',()=>{window.removeEventListener('message',response);frame.remove();},{once:true});panel.append(frame);
}
async function checksum(s){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
async function requestBuild(path,data){
const res=await fetch('/__editor/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Editor-Token':bridge},body:JSON.stringify(data)});
const result=await res.json();if(!res.ok)throw Error(result.error||'Ошибка локальной сборки.');return result;
}
async function revisionOf(text){return await checksum(text)+media.map(x=>':'+x.work+':'+x.hash).join('');}
function showJob(job,text){
dialog('Локальная сборка');
const page=el('a','Открыть собранный сайт ↗');page.href=job.url+'/';page.target='_blank';page.rel='noopener';
panel.append(el('p','Страницы, карта сайта и поисковая разметка готовы.','hint'),page);
panel.append(button('Применить к локальному проекту',()=>run(async()=>{
if(text!==model.text())throw Error('Черновик изменился. Повторите сборку.');
const result=await requestBuild('apply',{hash:await revisionOf(text)});
if(media.length)media=await AdminMedia.remove(media);
await loadGallery().catch(()=>{});
localStorage.removeItem(key);openData(text,'local',false);dialog('Изменения применены');
panel.append(el('p','Локальный сайт обновлён. Резервная копия: '+result.backup));
}),'primary'));
}
async function prepare(text){
const revision=await revisionOf(text);
const existing=await (await fetch('/__editor/job',{cache:'no-store'})).json();
if(existing.status==='ready'&&existing.hash===revision){showJob(existing,text);return;}
if(existing.status!=='building')await requestBuild('build',{source:text,base:await checksum(base),photos:await AdminMedia.payload(media)});
dialog('Собираю локальную копию');panel.append(el('p','Готовлю страницы на русском и английском. Можно закрыть окно и вернуться к сборке через проверку изменений.','hint'));
while(modal.open){
await new Promise(ok=>setTimeout(ok,1500));
if(!modal.open||$('dialog-title').textContent!=='Собираю локальную копию')return;
const job=await (await fetch('/__editor/job',{cache:'no-store'})).json();
if(job.status==='error')throw Error(job.error);
if(job.status==='ready'){if(job.hash!==revision)throw Error('Завершена другая сборка. Запустите свою ещё раз.');showJob(job,text);return;}
}
}
function review(){
const invalid=$('form').querySelector(':invalid');if(invalid){invalid.reportValidity();return;}
persist();const text=model.text(),errors=F.validate(model.config),changes=[];collect(parse(base).config,model.config,[],changes);
dialog('Проверка изменений');
errors.forEach(e=>problem(e));if(stale)problem('Исходная версия изменилась. Скачайте черновик перед загрузкой актуальной версии.');
const list=el('div');changes.slice(0,100).forEach(c=>{const line=el('div',undefined,'change');line.append(el('small',c.path));if(c.before!==undefined)line.append(el('del','Было: '+format(c.before)));if(c.after!==undefined)line.append(el('ins','Стало: '+format(c.after)));list.append(line);});
panel.append(el('p','Изменений: '+changes.length+'.'),list);
if(changes.length>100)panel.append(el('p','Показаны первые 100 изменений.','hint'));
panel.append(button('Скачать config.js',()=>download(text)));
if(!auth&&media.length){
panel.append(el('p','Фотографий к добавлению: '+media.length+'.','hint'));
const ids=new Set([...model.config.portfolio.items,...model.config.articles.items].map(x=>x.id));
for(const id of [...ids])if(gallery[id+'-en'])ids.add(id+'-en');
for(const x of media)if(x.work!=='@library'&&!ids.has(x.work)){problem('Для фото «'+x.file.name+'» отсутствует запись '+x.work+'. Верните адрес записи или сбросьте черновик.');return;}
}
if(errors.length||(!changes.length&&(auth||!media.length))||stale)return;
if(bridge&&!auth){panel.append(button('Собрать локальную версию',()=>prepare(text).catch(e=>problem(e.message)),'primary'));return;}
panel.append(el('p',auth?'Запись изменит конфиг выбранной ветки. Для новых страниц, статического текста и поисковой разметки нужна сборка сайта.':'Можно записать конфиг в исходный файл проекта. Страницы и поисковая разметка обновятся при сборке сайта.','hint'));
if(auth&&routeKeys(parse(base).config)!==routeKeys(model.config)){
panel.append(el('p','Изменился набор адресов. Скачайте конфиг и пересоберите проект, чтобы ссылки вели на готовые страницы.','hint'));return;
}
panel.append(button(auth?'Сохранить в GitHub':'Записать в файл проекта',()=>run(()=>save(text)),'primary'));
}
async function localFile(){const r=await fetch('/assets/js/config.js',{cache:'no-store'});if(!r.ok)throw Error('Не удалось загрузить конфиг сайта.');if(!bridge&&location.hostname==='127.0.0.1'&&r.headers.get('X-Local-Site-Editor')==='1'){const session=await (await fetch('/__editor/session',{cache:'no-store'})).json();bridge=session.token;media=await AdminMedia.list();}return r.text();}
async function api(a,options={}){
if(!window.isSecureContext||leftGithub||!a.token)throw Error('Откройте редактор по HTTPS или на этом компьютере через 127.0.0.1 и подключите GitHub заново.');
const url='https://api.github.com/repos/'+a.repo+'/contents/assets/js/config.js'+(options.method?'':'?ref='+encodeURIComponent(a.branch));
const controller=new AbortController();
githubRequest={controller,account:a};
const timeout=setTimeout(()=>controller.abort(),30000);
try{
const r=await fetch(url,{...options,signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error',headers:{Authorization:'Bearer '+a.token,Accept:'application/vnd.github+json','Content-Type':'application/json'}});
if(!r.ok){const e=new Error(({401:'Ключ недействителен или истёк.',403:'GitHub отказал в доступе. Проверьте права ключа.',404:'Файл, ветка или репозиторий недоступны.',409:'На GitHub уже другая версия файла.',422:'GitHub отклонил изменение. Проверьте права и версию ветки.'})[r.status]||'GitHub ответил '+r.status);e.status=r.status;throw e;}
return await r.json();
}catch(error){
if(controller.signal.aborted||error instanceof TypeError){
throw Error(options.method?'Не удалось подтвердить запись в GitHub. Повторите сохранение, редактор сначала сверит файл с веткой.':'Нет ответа от GitHub. Проверьте подключение и повторите попытку.');
}
throw error;
}finally{clearTimeout(timeout);githubRequest=null;}
}
async function remoteFile(a){const f=await api(a);if(!f.sha||typeof f.content!=='string')throw Error('GitHub не вернул содержимое файла.');return {sha:f.sha,text:new TextDecoder().decode(Uint8Array.from(atob(f.content),c=>c.charCodeAt(0)))};}
function encode(s){const bytes=new TextEncoder().encode(s);let raw='';for(let i=0;i<bytes.length;i+=16000)raw+=String.fromCharCode(...bytes.subarray(i,i+16000));return btoa(raw);}
async function save(text){
if(stale||text!==model.text())throw Error('Проверьте изменения ещё раз.');
if(auth){
const fresh=await remoteFile(auth);
if(fresh.sha!==sha&&fresh.text!==text){stale=true;throw Error('Файл на GitHub изменился. Черновик сохранён. Скачайте его перед сбросом.');}
if(fresh.sha===sha){const r=await api(auth,{method:'PUT',body:JSON.stringify({message:'Обновление контента через редактор сайта',content:encode(text),branch:auth.branch,sha:sha})});sha=r.content.sha;}else sha=fresh.sha;
}else{
if(!window.showOpenFilePicker)throw Error('Этот браузер поддерживает скачивание через «Скачать config.js».');
const target=handle||(await showOpenFilePicker({multiple:false,types:[{description:'Конфиг сайта',accept:{'text/javascript':['.js']}}]}))[0];
if(await (await target.getFile()).text()!==base)throw Error('Содержимое выбранного файла отличается. Правки сохранены в черновике.');
const writer=await target.createWritable();await writer.write(text);await writer.close();handle=target;
}
clearTimeout(timer);try{localStorage.removeItem(key);}catch(e){}stored='';base=text;model=parse(text);dirty=false;modal.close();render();notify(auth?'Конфиг сохранён в GitHub.':'Конфиг записан в выбранный файл.');
}
async function run(fn){
if(busy)return;busy=true;$('close').disabled=true;const buttons=Array.from(panel.querySelectorAll('button'));buttons.forEach(b=>b.disabled=true);
try{await fn();}catch(e){if(e.name!=='AbortError'){if(modal.open)problem(e.message||'Ошибка соединения. Черновик сохранён.');else notify(e.message);}}
finally{busy=false;$('close').disabled=false;buttons.forEach(b=>b.disabled=false);updateState();}
}
function reconcile(target,value){
for(const k of Object.keys(target))if(!Object.hasOwn(value,k))delete target[k];
if(Array.isArray(target))target.length=value.length;
for(const k of Object.keys(value)){
const a=target[k],b=value[k];
if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b))reconcile(a,b);
else target[k]=b;
}
}
function account(){
dialog('Подключение к GitHub');
if(!window.isSecureContext){
problem('Подключение GitHub доступно по HTTPS или на этом компьютере через 127.0.0.1.');
return;
}
if(auth){const history=el('a','История версий на GitHub ↗');history.href='https://github.com/'+auth.repo+'/commits/'+encodeURIComponent(auth.branch)+'/assets/js/config.js';history.target='_blank';history.rel='noopener';panel.append(el('p',auth.repo+' · '+auth.branch),history,button('Отключиться',()=>run(async()=>{persist();auth=null;sha='';handle=null;location.reload();})));return;}
panel.append(el('p','Ключ с правом Contents на репозиторий нужен только для записи. Он хранится в памяти до выхода, обновления или ухода со страницы.','hint'));
const token=fieldLabel(panel,'Ключ доступа',el('input'));token.type='password';token.autocomplete='off';token.spellcheck=false;
modal.addEventListener('close',()=>{token.value='';},{once:true});
const repo=fieldLabel(panel,'Репозиторий',el('input'));repo.value=repoDefault;
const branch=fieldLabel(panel,'Ветка',el('input'));branch.value='main';
panel.append(button('Подключиться',()=>run(async()=>{
const a={token:token.value.trim(),repo:repo.value.trim(),branch:branch.value.trim()};
if(!a.token||!a.branch||!/^[\w.-]+\/[\w.-]+$/.test(a.repo))throw Error('Заполните ключ, ветку и репозиторий в формате владелец/название.');
token.value='';
const f=await remoteFile(a);parse(f.text);persist();
const scope=a.repo+'/'+a.branch,transfer=dirty&&!stale&&JSON.stringify(parse(base).config)===JSON.stringify(parse(f.text).config);
const old=transfer?JSON.stringify(model.config):null;
openData(f.text,scope);auth=a;sha=f.sha;handle=null;
if(old&&!dirty){reconcile(model.config,JSON.parse(old));noteChange();persist();}
modal.close();render();notify('Подключено к выбранной ветке.');
}),'primary'));
}
$('preview').onclick=()=>preview().catch(e=>problem(e.message));
$('add').onclick=add;$('account').onclick=account;$('review').onclick=review;$('reset').onclick=reset;
$('close').onclick=()=>modal.close();modal.oncancel=e=>{if(busy)e.preventDefault();};
$('back').onclick=()=>{editing=false;screen='list';render();$('find').focus();};
$('record-title').tabIndex=-1;
for(const l of ['ru','en'])$(l).onclick=()=>{lang=l;render();};
window.addEventListener('pagehide',()=>{
const field=panel.querySelector('input[type=password]');
if(field)field.value='';
if(auth||githubRequest){
leftGithub=true;
if(auth)auth.token='';
if(githubRequest){
githubRequest.account.token='';
githubRequest.controller.abort();
}
document.body.hidden=true;
}
persist();
});
window.addEventListener('pageshow',event=>{
if(event.persisted&&leftGithub)location.reload();
});
window.addEventListener('beforeunload',event=>{
if(dirty){persist();if(stale||!stored){event.preventDefault();event.returnValue='';}}
});
window.addEventListener('storage',e=>{if(e.key===key&&e.newValue!==(stored||null)){stale=true;updateState();notify('Черновик открыт в другой вкладке. Проверьте версию перед сохранением.');}});
async function loadGallery(){
const res=await fetch('/assets/portfolio/photos.js',{cache:'no-store'});
if(!res.ok)return;
const source=await res.text(),start=source.indexOf('window.SITE_PHOTOS');
if(start>=0)gallery=JSON.parse(source.slice(source.indexOf('=',start)+1).trim().replace(/;$/,''));
}
const initialGallery=loadGallery().catch(()=>{});
Promise.all([localFile(),initialGallery]).then(([s])=>openData(s,'local')).catch(e=>{ $('state').textContent='Ошибка загрузки';$('record-title').textContent=e.message;$desk.setAttribute('aria-busy','false');});
})();
