(function () {
'use strict';
if (self !== top) { document.body.replaceChildren(); return; }
document.body.hidden = false;
const $ = id => document.getElementById(id);
const F = window.AdminFields, parse = window.AdminData.parse;
const $desk=$('desk'), modal=$('dialog'), panel=$('dialog-body');
let group=F.groups[0], selected=0, lang='ru', editing=false, model, original, base='', key='', auth=null, sha='', handle=null;
let githubRequest=null, leftGithub=false;
let draftWriteFailed=false;
$('state').setAttribute('role','status');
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
function reviewRows(){
const {reviews,portfolio}=model.config;
const linked=portfolio.items.filter(work=>work.review).map(work=>({
group:'projects',name:work.review.name,quote:work.review.text,what:work.title,work
}));
return reviews.items.concat(linked);
}
function countRecords(g){
if(g.key==='reviews')return reviewRows().length;
return g.entries?g.entries.length:at(g.path).length;
}
function currentPath(){return group.entries?group.entries[selected]:group.path.concat(selected);}
function title(row,i){return group.entries?human(group.entries[i].at(-1)):F.title(row.title||row.name||row.label||row.group,lang)||'Новая запись';}
function updateState(){
for(const [path,url] of draftThumbnails){
if(auth||!media.some(x=>mediaPath(x)===path)){URL.revokeObjectURL(url);draftThumbnails.delete(path);}
}
$('state').classList.toggle('draft-error',draftWriteFailed);
$('state').textContent=stale?'Версия изменилась':draftWriteFailed?'Последние изменения не сохранены':dirty?'Есть черновик':'Изменений нет';
$('source').textContent=auth?auth.repo+' / '+auth.branch:handle?'Файл на компьютере':'Локальный черновик в браузере';
const changed=dirty||(!auth&&media.length>0);if(!dirty&&!auth&&media.length)$('state').textContent='Фотографии в черновике: '+media.length;
$('review').disabled=!changed||busy;$('reset').disabled=!changed||busy;
$('account').textContent=auth?'Подключение GitHub':'Подключить GitHub';
}
function noteChange(){if(editing){const row=rows()[selected];desk.touch(row);if(tracked.has(row))changedRows.add(row);}dirty=true;updateState();clearTimeout(timer);timer=setTimeout(persist,350);}
let trash=[],savedTrash=[];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const bin=window.AdminTrash;
let expiryTimer;
function armExpiry(){
clearTimeout(expiryTimer);
trashLabel();
const dates=[...trash,...savedTrash,...(shared?.data.items||[])].map(x=>x.date).filter(Number.isFinite);
if(dates.length){
const delay=Math.min(...dates)+bin.ttl-Date.now();
expiryTimer=setTimeout(refreshTrash,Math.max(1,Math.min(delay,86400000)));
}
}
function sweep(){
if(!key)return false;
const now=Date.now(),clean=bin.prune(stored,now);
if(clean!==stored){
const actual=localStorage.getItem(key)||'';
if(actual===stored){
if(clean)localStorage.setItem(key,clean);else localStorage.removeItem(key);
}else if(actual!==clean){stale=true;updateState();}
stored=clean;
}
const count=shared?shared.data.items.length:trash.length;
if(shared)shared.data.items=visibleTrash();
trash=trash.filter(x=>bin.live(x,now));
savedTrash=savedTrash.filter(x=>bin.live(x,now));
armExpiry();
return count!==visibleTrash().length;
}
function refreshTrash(){
try{
if(sweep()&&modal.open&&panel.querySelector('[data-bin="list"]'))showTrash();
}catch(e){notify('Не удалось обновить корзину в браузере.');}
}
function checkVersion(){
if((localStorage.getItem(key)||'')!==stored){
stale=true;updateState();
throw Error('Черновик изменился в другой вкладке. Обновите страницу.');
}
}
function storeData(text,items,checkpoint,source=base){
checkVersion();
const now=Date.now();
items=items.filter(x=>bin.live(x,now));
if(checkpoint)checkpoint=checkpoint.filter(x=>bin.live(x,now));
const data=text===null?{}:{base:source,text};
if(items.length)data.trash=items;
if(text!==null&&!same(items,checkpoint))data.savedTrash=checkpoint;
const value=Object.keys(data).length?JSON.stringify(data):'';
if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);
stored=value;draftWriteFailed=false;
trash=items;savedTrash=text===null?items:checkpoint;
armExpiry();
}
function persist(){
if(!model||!dirty)return true;
try{
const text=model.text();
storeData(text===base?null:text,trash,savedTrash);
dirty=text!==base;
saveVersions();
}catch(e){
draftWriteFailed=true;
notify(stale?e.message:'Браузер не сохранил черновик. Скачайте файл в окне проверки.');
updateState();
return false;
}
updateState();
return true;
}
function beforeSwitch(){
if(!persist()||stale)throw Error('Сначала сохраните или скачайте изменения в окне проверки.');
}
function compatibleDraft(before,after,draft){
if(same(before,after)||same(before,draft))return true;
if(![before,after,draft].every(x=>x&&typeof x==='object'))return false;
if([before,after,draft].some(Array.isArray)){
if(![before,after,draft].every(x=>Array.isArray(x)&&x.length===before.length))return false;
return before.every((row,i)=>row?.id&&row.id===after[i]?.id&&row.id===draft[i]?.id&&
compatibleDraft(row,after[i],draft[i]));
}
return [...new Set([...Object.keys(before),...Object.keys(after),...Object.keys(draft)])]
.every(k=>compatibleDraft(before[k],after[k],draft[k]));
}
function openData(source,scope,restore=true){
clearTimeout(timer);
let next=parse(source), draft='', conflict=false, data={};
const storageKey='kb-editor-v1:'+scope;
try{
draft=localStorage.getItem(storageKey)||'';
if(draft)data=JSON.parse(draft);
if(restore&&data.text){
const edited=parse(data.text);
if(data.base===source)next=edited;
else{
const prev=parse(data.base).config;
if(same(prev.links,next.config.links)&&same({...prev,links:edited.config.links},edited.config)){
next.config.links.splice(0,next.config.links.length,...edited.config.links);
}else if(compatibleDraft(prev,next.config,edited.config)){
window.AdminSelection(prev,edited.config).apply(next.config);
}else{conflict=true;source=data.base;next=edited;}
}
}
}catch(e){throw new Error('Не удалось прочитать данные черновика. '+e.message);}
trash=data.trash||[];savedTrash=data.savedTrash||trash;
const firstLoad=!model;
changedRows.clear();
model=next;base=source;original=parse(base).config;key=storageKey;stored=draft;draftWriteFailed=false;stale=conflict;dirty=model.text()!==base;
sweep();
selected=0;registry.clear();screen='home';editing=false;if(firstLoad)restoreRoute();else render('replace');
if(conflict)notify('На сайте уже другая версия. Черновик сохранён, его можно скачать.');
}
function reset(){
if(!confirm('Сбросить черновик и отменить изменения локальной корзины? Общая корзина останется без изменений.'))return;
run(async()=>{
const source=auth?await remoteFile(auth):{text:handle?await (await handle.getFile()).text():await localFile()};
checkVersion();
if(auth)sha=source.sha;else if(media.length)media=await AdminMedia.remove(media);
clearTimeout(timer);storeData(null,savedTrash);openData(source.text,key.slice('kb-editor-v1:'.length),false);
notify('Исходная версия загружена.');
});
}
async function changeTrash(items,change,destination,restoreItem){
if(stale||busy){problem('Обновите страницу перед изменением корзины.');return;}
const next=parse(model.text());
if(!change(next.config))return;
const clean=same(next.config,original);
let staged=false;
if(shared){
let done=false;
const session=shared,source=model,local=trash,checkpoint=savedTrash;
clearTimeout(timer);
await run(async()=>{
checkVersion();
if(restoreItem){
storeData(dirty?model.text():null,[restoreItem,...local],[restoreItem,...checkpoint]);
staged=true;
}else{
await session.refresh();
items=[items[0],...visibleTrash()];
}
try{await session.write(items);}
catch(error){
if(staged&&error.status&&error.status<500){
storeData(dirty?model.text():null,local,checkpoint);
staged=false;
}
if(staged)throw Error('Статус восстановления неизвестен. Копия сохранена в локальной корзине. Обновите общую корзину.');
throw error;
}
if(session!==shared||model!==source)throw Error('Версия изменилась во время синхронизации. Проверьте корзину.');
done=true;
});
if(!done){if(dirty)persist();return;}
items=local;
savedTrash=checkpoint;
}
try{storeData(clean?null:next.text(),items,savedTrash);}
catch(e){problem(stale?e.message:'Не удалось сохранить корзину в браузере. Записи не изменены.');return;}
clearTimeout(timer);
model=clean?parse(base):next;dirty=!clean;
editing=false;screen='list';selected=0;
if(destination){group=destination;registry.clear();}
$('form').replaceChildren();
modal.close();render('replace');$('section-title').focus();
return true;
}
function askDelete(index,row,work=null){
if(group.key==='reviews'&&row.work)work=row.work;
const target=work?'reviews':group.key;
const record=work?work.review:row;
const label=work?F.title(record.name,lang)+' · '+F.title(work.title,lang):title(row,index);
const item={target,index,label,record};
if(work)item.work=work.id;
const description=shared?'Запись попадёт в общую корзину на GitHub. Изменение на сайте нужно применить отдельно.':work?'Будет удалён только отзыв. Сама работа останется.':
'Запись исчезнет из черновика. Её можно вернуть из корзины в этом браузере.';
dialog('Переместить в корзину?');
const cancel=button('Отмена',()=>modal.close()),actions=el('div',undefined,'review-actions');
const ok=button('В корзину',async()=>{
if(!modal.open)return;
item.date=Date.now();
if(await changeTrash([item,...visibleTrash()],c=>{
if(work){
if(!work.id||c.portfolio.items.filter(x=>x.id===work.id).length!==1){problem('Сначала задайте работе уникальный адрес.');return;}
delete c.portfolio.items.find(x=>x.id===item.work).review;
}
else at(group.path,c).splice(index,1);
return true;
}))notify('В корзине: '+label);
},'danger');
actions.append(cancel,ok);
panel.append(el('strong',label),el('p',work?'Отзыв к работе':group.name+' · № '+(index+1)+(record.url?' · '+record.url:''),'bin-meta'),el('p',description,'hint'),actions);
cancel.focus();
}
let shared=null,connecting=null;
const visibleTrash=()=>shared?shared.data.items.filter(x=>bin.live(x,Date.now())):trash;
function trashLabel(){
const n=visibleTrash().length;
$('trash').textContent=(shared?'Общая корзина':'Корзина')+(n?' · '+n:'');
}
function disconnectTrash(){
shared?.close();shared=null;trashLabel();
}
function connectTrash(){
dialog('Общая корзина');
panel.append(el('p','Подключите один и тот же приватный репозиторий на каждом устройстве. Пароль и записи будут общими, черновики останутся на устройстве.','hint'));
const repo=fieldLabel(panel,'Приватный репозиторий',el('input'));repo.value='bgt29/personal-site';
const token=fieldLabel(panel,'Ключ GitHub с правом записи Contents',el('input'));
token.type='password';token.autocomplete='off';token.spellcheck=false;
panel.append(el('p','Ключ действует до перезагрузки вкладки. Записи старше 30 дней удаляются при синхронизации, но остаются в истории Git.','hint'));
const actions=el('div',undefined,'review-actions');
const attach=client=>{shared=client;connecting=null;showTrash();};
const submit=button('Подключить',()=>run(async()=>{
panel.querySelector('.dialog-error')?.remove();
const secret=token.value;token.value='';
const client=await window.AdminTrashSync.connect(secret,repo.value.trim());
if(!modal.open||!panel.contains(submit)){client.close();return;}
if(client.ready){attach(client);return;}
connecting=client;
dialog('Создать общую корзину?');
panel.append(el('p','В '+client.name+' будет создан файл site-trash.json в отдельной ветке admin-trash. Основная ветка останется без изменений.','hint'));
const confirm=el('div',undefined,'review-actions');
confirm.append(button('Отмена',()=>{client.close();connecting=null;showTrash();}),button('Создать корзину',()=>run(async()=>{
await client.initialize();
if(modal.open&&panel.contains(confirm))attach(client);else client.close();
}),'primary'));panel.append(confirm);
}),'primary');
actions.append(button('Отмена',showTrash),submit);panel.append(actions);
}
function transferTrash(){
dialog('Перенести записи?');
panel.append(el('p','В '+shared.name+' будут перенесены записи из локальной корзины этого источника ('+trash.length+'). Срок хранения останется прежним.','hint'));
const actions=el('div',undefined,'review-actions');
actions.append(button('Отмена',showTrash),button('Перенести',()=>run(async()=>{
sweep();checkVersion();
if(stale)throw Error('Сначала обновите страницу.');
const moved=trash.slice(),prior=shared.data.items;
const merged=moved.filter(x=>!prior.some(y=>same(x,y))).concat(prior).sort((a,b)=>b.date-a.date);
await shared.write(merged);
storeData(dirty?model.text():null,[],savedTrash.filter(x=>!moved.some(y=>same(x,y))));
showTrash();
}),'primary'));panel.append(actions);
}
function openTrash(){
if(!shared){showTrash();return;}
dialog('Общая корзина');
const message=el('p','Обновляю список…','hint');panel.append(message);
run(async()=>{
try{await shared.refresh();if(modal.open&&panel.contains(message))showTrash();}
catch(e){
message.textContent='Не удалось обновить общую корзину.';
panel.append(button('Повторить',openTrash),button('Отключиться',()=>{disconnectTrash();showTrash();}));
throw e;
}
});
}
function recoveryDialog(code){
dialog('Код восстановления');
panel.append(el('p','Сохраните код в менеджере паролей. Он понадобится для сброса пароля общей корзины. При смене пароля старый код перестанет действовать.','hint'));
const field=fieldLabel(panel,'Одноразовый код',el('input'));field.readOnly=true;field.autocomplete='off';field.value=code;
const actions=el('div',undefined,'review-actions');
actions.append(button('Скопировать код',async()=>{
try{await navigator.clipboard.writeText(code);field.select();}
catch(e){field.select();problem('Скопируйте выделенный код вручную.');}
}),button('Готово',showTrash,'primary'));panel.append(actions);
modal.addEventListener('close',()=>{field.value='';},{once:true});
field.select();
}
function passwordDialog(clear,recover=false){
if(stale||busy){problem('Обновите страницу перед изменением корзины.');return;}
const expected=shared?shared.data.password:bin.password(),setting=expected===null;
const count=visibleTrash().length;
if(clear&&(setting||!count)){showTrash();return;}
dialog(clear?'Очистить корзину?':recover?'Сбросить пароль':setting?'Задать пароль':'Сменить пароль');
const hint=clear?'Будут удалены все записи из '+(shared?'общей':'локальной')+' корзины ('+count+'). Восстановить их через редактор не получится.':
recover?'Введите код восстановления и выберите новый пароль. Записи останутся в корзине.':
shared?'Этот пароль будет действовать на всех подключённых устройствах.':'Пароль действует в этом браузере по текущему адресу.';
panel.append(el('p',hint,'hint'));
function input(label,kind){
const field=el('input');field.type='password';field.autocomplete=kind;
return fieldLabel(panel,label,field);
}
const current=setting?null:input(clear?'Пароль корзины':recover?'Код восстановления':'Текущий пароль',recover?'off':'current-password');
const next=clear?null:input('Новый пароль','new-password');
const repeat=clear?null:input('Повторите пароль','new-password');
const active=()=>modal.open&&panel.contains(current||next);
if(shared&&!setting&&!recover)panel.append(button('Забыли пароль?',()=>passwordDialog(false,true),'mini'));
const actions=el('div',undefined,'review-actions');
const ok=button(clear?'Очистить навсегда':'Сохранить пароль',()=>run(async()=>{
panel.querySelector('.dialog-error')?.remove();
if(!clear){
if(!next.value.trim())throw Error('Введите новый пароль.');
if(next.value!==repeat.value)throw Error('Пароли не совпадают.');
}
if(shared){
if(!setting)await bin.verifyHash(recover?shared.data.recovery:expected,current.value,recover);
if(!active())return;
if(clear){
if(count!==visibleTrash().length){showTrash();problem('Состав корзины изменился. Проверьте записи.');return;}
await shared.write([]);
}else{
const code=await shared.setPassword(next.value);
if(active())recoveryDialog(code);
return;
}
}else if(clear){
const value=current.value;current.value='';
await bin.verify(expected,value);
if(!active())return;
sweep();
if(stale||count!==trash.length){showTrash();problem('Состав корзины изменился. Проверьте записи.');return;}
bin.checkPasswordVersion(expected);
const keep=savedTrash.filter(x=>!trash.some(y=>same(x,y)));
storeData(dirty?model.text():null,[],keep);
}else{
await bin.setPassword(expected,current?.value,next.value,active);
}
if(active())showTrash();
notify(clear?'Корзина очищена.':'Пароль сохранён.');
}),clear?'danger':'primary');
actions.append(button('Отмена',showTrash),ok);panel.append(actions);
(current||next).focus();
}
function showTrash(){
sweep();
dialog(shared?'Общая корзина':'Корзина');
modal.scrollTop=0;
const items=visibleTrash(),setting=(shared?shared.data.password:bin.password())===null;
if(!items.length)panel.append(el('p','Корзина пуста.','bin-empty'));
const info=shared?'Записи хранятся 30 дней в приватном репозитории '+shared.name+'.':'Удалённые записи хранятся в этом браузере 30 дней.';
panel.append(el('p',info+(items.length?' Восстановленные записи вернутся в черновик.':''),'hint bin-description'));
const controls=el('div',undefined,'bin-actions');controls.dataset.bin='list';
controls.append(button(setting?'Задать пароль':'Сменить пароль',()=>passwordDialog(false)));
if(items.length){
const clear=button('Очистить корзину',()=>passwordDialog(true),'danger');
clear.disabled=setting;controls.append(clear);
}
if(shared&&trash.length)controls.append(button('Перенести из браузера ('+trash.length+')',transferTrash));
const sync=el('div',undefined,'bin-sync');
if(shared)sync.append(button('Обновить',openTrash),button('Отключиться',()=>{disconnectTrash();showTrash();}));
else sync.append(button('Подключить общую корзину',connectTrash));
const date=ms=>new Date(ms).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
for(const item of items){
const g=F.groups.find(x=>x.key===item.target&&x.create);
if(!g)continue;
const line=el('div',undefined,'bin-row'),info=el('div');
info.append(el('strong',item.label),el('small',g.name+' · '+date(item.date)+
(item.work?' · отзыв к работе':' · № '+(item.index+1)),'bin-meta'));
info.append(el('small','Автоудаление '+date(item.date+bin.ttl),'bin-meta'));
if(item.record.url||item.record.id)info.append(el('small',item.record.url||item.record.id,'bin-meta'));
line.append(info,button('Восстановить',async()=>{
if(!bin.live(item,Date.now())){showTrash();return;}
if(!visibleTrash().includes(item))return;
if(await changeTrash(visibleTrash().filter(x=>x!==item),c=>{
const row=item.record;
if(item.work){
const parent=c.portfolio.items.find(x=>x.id===item.work);
if(!parent){problem('Сначала восстановите работу «'+item.work+'».');return;}
if(parent.review){problem('У работы уже есть отзыв. Замена отменена.');return;}
parent.review=row;
}else{
const list=at(g.path,c);
if(shared&&list.some(x=>same(x,row))){problem('Такая запись уже есть в этом черновике.');return;}
if((row.id&&list.some(x=>x.id===row.id))||
(g.key==='links'&&row.short&&list.some(x=>x.short===row.short))){
problem('Этот адрес уже занят. Запись осталась в корзине.');return;
}
list.splice(Math.min(item.index,list.length),0,row);
}
return true;
},g,item)){
notify('Восстановлено: '+item.label);
}
},'mini'));
panel.append(line);
}
if(setting&&items.length)panel.append(el('p','Для ручной очистки задайте пароль.','hint'));
panel.append(controls,sync);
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
const hash='#'+((screen==='home'||screen==='stats')?screen:group.key+(slug?'/'+encodeURIComponent(slug):'')+
(slug&&group.key==='portfolio'&&['review','related'].includes(part)?'/'+part:''));
if(location.hash!==hash)history[mode==='replace'?'replaceState':'pushState'](null,'',hash);
}
function restoreRoute(){
const [section,encoded,tab]=location.hash.slice(1).split('/');
const g=F.groups.find(item=>item.key===section);
if(!g){editing=false;screen=section==='stats'?'stats':'home';}
else{
group=g;let slug='';try{slug=decodeURIComponent(encoded||'');}catch{}
const index=slug?rows().findIndex((row,i)=>slug.startsWith('~')?rowKeys.get(row)===slug:recordKey(row,i)===slug):-1;
selected=Math.max(0,index);editing=index>=0;screen=editing?'card':'list';part=editing&&section==='portfolio'&&['review','related'].includes(tab)?tab:'main';
}
if(modal.open)modal.close();render('replace');
}
window.addEventListener('hashchange',()=>{if(model)restoreRoute();});
const registry=window.AdminRegister({
element:el,button,config:()=>model.config,getGroup:()=>group,getRows:()=>group.key==='reviews'?reviewRows():rows(),title,dialog,panel,
askDelete,thumbnail:row=>{
if(!['portfolio','articles'].includes(group.key))return '';
const ph=window.SITE_GALLERY(row,lang,gallery)[0];return ph?previewUrl(ph.thumb):'';
},
open:(index,row)=>{
if(group.key==='reviews'&&row.work){
group=F.groups.find(g=>g.key==='portfolio');
selected=rows().indexOf(row.work);part='review';
}else{selected=index;part='main';}
editing=true;render();$('record-title').focus();
}
});
function openGroup(g){
group=g;part='main';selected=0;editing=false;screen='list';render();$('section-title').focus();
}
function goHome(){if(!model)return;screen='home';editing=false;render();$('home-title').focus();}
function newRecord(key){
const target=F.groups.find(x=>x.key===key);
$('desk-search').value='';
if(!['portfolio','articles','services'].includes(key)){group=target;lang='ru';add();return;}
dialog(({portfolio:'Новая работа',articles:'Новая статья',services:'Новая услуга'})[key]);
const row=target.create(model.config);
const name=fieldLabel(panel,'Название на русском',el('input'));
const category=key==='portfolio'?'category':key==='services'?'section':'';
if(category){
const options=key==='portfolio'?model.config.portfolio.categories:model.config.services.sections;
const picker=optionSelect(options.map(x=>[x.id,F.title(x.name||x.title,'ru')]),row[category]);
fieldLabel(panel,category==='category'?'Категория':'Раздел',picker);
picker.onchange=()=>{row[category]=picker.value;};
}
const slug=fieldLabel(panel,'Адрес страницы',el('input'));
const help=el('p','Латинские буквы, цифры и дефис. После создания адрес можно изменить в параметрах.','hint');
help.setAttribute('role','status');
let manual=false;
const cyr='абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
const lat='a b v g d e yo zh z i y k l m n o p r s t u f kh ts ch sh shch  y  e yu ya'.split(' ');
const used=id=>at(target.path).some(x=>x.id===id)||
(key!=='services'&&([...model.config.portfolio.items,...model.config.articles.items].some(x=>x.id===id)||Object.hasOwn(gallery,id)));
function suggest(){
const stem=name.value.toLowerCase().replace(/[а-яё]/g,c=>lat[cyr.indexOf(c)]).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
let id=stem,n=2;
while(id&&used(id))id=stem+'-'+n++;
slug.value=id;
}
name.oninput=()=>{if(!manual)suggest();};
slug.oninput=()=>{manual=!!slug.value;};
const next=button('Создать черновик',()=>{
if(!name.value.trim()){help.textContent='Укажите название.';name.focus();return;}
if(!/^[a-z0-9][a-z0-9-]*$/.test(slug.value)||used(slug.value)){
help.textContent='Укажите свободный адрес латиницей, например '+key+'-1.';slug.focus();return;
}
row.title.ru=name.value.trim();row.id=slug.value;
modal.close();group=target;lang='ru';add(row);
},'primary');
panel.append(help,next);
for(const input of [name,slug])input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();next.click();}};
name.focus();
}
const desk=window.AdminDesk({
el,button,groups:F.groups,create:newRecord,
photo(g,row){
if(!['portfolio','articles'].includes(g.key))return '';
const image=window.SITE_GALLERY(row,lang,gallery)[0];
if(image)return previewUrl(image.thumb);
const pending=!auth&&media.find(m=>m.work===galleryId(row));
return pending?mediaUrl(pending):'';
},
open(g,index){
if(modal.open)modal.close();
group=g;selected=index;part='main';editing=true;render();$('record-title').focus();
}
});
function overview(){
workspace(false);
desk.show(model.config,original,auth?[]:media);
const root=$('collections');root.replaceChildren();
F.groups.forEach(g=>{
const b=button(g.name,()=>openGroup(g),'collection');
b.append(el('strong',String(countRecords(g))));root.append(b);
});
}
function drawNav(){
const nav=$('sections');nav.replaceChildren();
$('menu').textContent=(screen==='home'||screen==='stats'?'Разделы':group.name)+' ▾';
F.groups.forEach(g=>{
const b=button(g.name,()=>openGroup(g));
b.append(el('small',String(countRecords(g))));
if(group===g&&screen!=='home'&&screen!=='stats'){b.classList.add('active');b.setAttribute('aria-current','page');}
nav.append(b);
});
}
function drawList(){if(screen==='list'&&!editing)registry.render();}
function render(mode){
if(editing)screen='card';else if(screen==='card')screen='list';
$desk.setAttribute('aria-busy','false');$desk.classList.toggle('editing',editing);$desk.dataset.screen=screen;
$('overview').hidden=screen!=='home';$('home').setAttribute('aria-current',screen==='home'?'page':'false');
$('traffic').hidden=screen!=='stats';
$('traffic-open').setAttribute('aria-current',screen==='stats'?'page':'false');
window.AdminStats.setActive(screen==='stats');
drawNav();$('section-title').textContent=group.name;$('section-title').tabIndex=-1;
$('back').textContent=group.name;$('add').hidden=!group.create;
$('add').textContent=({services:'Добавить услугу',portfolio:'Добавить работу',articles:'Добавить статью',reviews:'Добавить отзыв',links:'Добавить ссылку'})[group.key]||'Добавить';
trashLabel();
$('trash').onclick=openTrash;
$('delete-record').hidden=!editing||!group.create;
$('delete-record').onclick=()=>askDelete(selected,rows()[selected]);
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
function add(row=group.create(model.config)){
part='main';rows().unshift(row);selected=0;editing=true;
noteChange();render();
$('form').querySelector('input:not([type=file]),textarea')?.focus();
}
function optionSelect(entries,value){const s=el('select');entries.forEach(([id,label])=>{const o=el('option',label);o.value=id;s.append(o);});s.value=value;return s;}
function choice(path,v){
const c=model.config,k=path.at(-1);
if(path.length!==currentPath().length+1)return;
if(k==='section'&&group.key==='services')return c.services.sections.map(o=>[o.id,F.title(o.title,lang)]);
if(k==='category'&&group.key==='portfolio')return c.portfolio.categories.map(o=>[o.id,F.title(o.name,lang)]);
if(k==='group'&&group.key==='reviews')return Object.entries(c.reviews.groups).filter(([id])=>id!=='projects').map(([id,t])=>[id,F.title(t,lang)]);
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
let input=options?optionSelect(options,v):el(typeof v==='string'&&(v.length>90||['body','description','short','lead','heroLead','quote','text','bio','pcStory','codeStory','photoStory','freeTime','nickStory'].some(s=>path.includes(s)))?'textarea':'input');
if(!options){if(typeof v==='boolean'){input.type='checkbox';input.checked=v;}else{if(typeof v==='number')input.type='number';input.value=v??'';}}
const localized=(k==='en'||k==='ru')&&typeof v==='string'&&model.config.english?.enabled;
const other=localized&&obj[k==='ru'?'en':'ru'];
fieldLabel(parent,label,input);
if(typeof other==='string'&&other.trim()&&path.length>1&&group.create&&(k==='en'||!v.trim())){
const ref=el('details',undefined,'translation');
ref.append(el('summary',k==='en'?'Оригинал на русском':'Английский вариант'),el('p',other));
ref.open=!v.trim();parent.append(ref);
}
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
return window.SITE_GALLERY({...row,galleryEdits:null},lang,gallery);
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
if(bridge&&!auth&&row.id){
const picker=el('input');picker.type='file';picker.accept='image/jpeg,image/png';picker.multiple=true;picker.hidden=true;
const upload=button('Загрузить фото',()=>picker.click(),'mini');
const target=galleryId(row);
async function attach(files){
if(!files.length||upload.disabled)return;
upload.disabled=true;
try{
media=await AdminMedia.add(target,[...files]);
notify('');desk.touch(row);updateState();
if(editing&&rows()[selected]===row)drawForm();
else if(screen==='home')overview();
}catch(e){notify(e.message);}
finally{picker.value='';upload.disabled=false;}
}
picker.onchange=()=>attach(picker.files);
area.ondragover=e=>{e.preventDefault();area.classList.add('dragging');};
area.ondragleave=()=>area.classList.remove('dragging');
area.ondrop=e=>{e.preventDefault();area.classList.remove('dragging');attach(e.dataTransfer.files);};
const controls=el('div',undefined,'photo-controls');
controls.append(head.lastElementChild,upload,picker);head.append(controls);
if(!photos.length&&!pending.length)controls.firstChild.hidden=true;
if(pending.length)area.append(el('p','В черновике: '+pending.length+'. Все снимки и удаление доступны во вкладке «Фото».','hint'));
}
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
if(grid.children.length)area.append(grid);else area.append(el('p',bridge&&!auth&&row.id?'Перетащите сюда JPG или PNG. Первый снимок станет обложкой после сборки.':'У записи пока нет фотографий.','hint'));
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
const sortable=group.key==='portfolio'&&existing.length>1;
const field=galleryId(row)===row.id?'galleryOrder':'galleryOrderEn';
function swap(a,b){
if(a===b||busy||stale||!grid.isConnected)return;
const order=window.SITE_PHOTO_ORDER(row,lang,gallery);
[order[a],order[b]]=[order[b],order[a]];
const fallback={...row};delete fallback[field];
if(same(order,window.SITE_PHOTO_ORDER(fallback,lang,gallery)))delete row[field];
else row[field]=order;
noteChange();drawForm();
root.querySelectorAll('.photo-position')[b]?.focus();
notify('Фото '+(a+1)+' и '+(b+1)+' поменялись местами.');
}
let dragFrom=null;
if(sortable)block.insertBefore(el('p','Перетащите фото на другое или выберите его номер для обмена. Первое фото станет обложкой.','hint'),grid);
existing.forEach((photo,i)=>{
const fig=thumb(previewUrl(photo.thumb),i?'Фото '+(i+1):'Обложка');
const action=button('Открыть',()=>inspectPhoto(row,i),'mini');
if(!sortable){fig.append(action);return;}
const select=el('select',undefined,'photo-position');
select.setAttribute('aria-label','Поменять фото '+(i+1)+' местами с фото');
existing.forEach((_,n)=>select.add(new Option(String(n+1),n+1,false,n===i)));
select.disabled=stale;
select.onchange=()=>swap(i,Number(select.value)-1);
const controls=el('div',undefined,'photo-swap');controls.append(action,select);fig.append(controls);
const img=fig.querySelector('img');img.draggable=true;
img.ondragstart=e=>{dragFrom=i;e.dataTransfer.setData('text/plain',String(i+1));e.dataTransfer.effectAllowed='move';};
img.ondragend=()=>{dragFrom=null;grid.querySelector('.swap-target')?.classList.remove('swap-target');};
fig.ondragover=e=>{
if(dragFrom===null||dragFrom===i)return;
e.preventDefault();e.dataTransfer.dropEffect='move';fig.classList.add('swap-target');
};
fig.ondragleave=e=>{if(!fig.contains(e.relatedTarget))fig.classList.remove('swap-target');};
fig.ondrop=e=>{e.preventDefault();fig.classList.remove('swap-target');if(dragFrom!==null)swap(dragFrom,i);dragFrom=null;};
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
return pending?mediaUrl(pending):path;
}
function mediaUrl(pending){
const path=mediaPath(pending);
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
$('menu').onclick=()=>{
dialog('Разделы');
const list=el('div',undefined,'mobile-list');
for(const g of F.groups){
const b=button(g.name,()=>{modal.close();openGroup(g);},'collection');
b.append(el('strong',String(countRecords(g))));list.append(b);
}
panel.append(list);list.querySelector('button').focus();
};
$('traffic-open').onclick=()=>{if(model){screen='stats';editing=false;render();$('traffic-heading').focus();}};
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
function relatedWorks(root,row){
const catalog=model.config.portfolio.items;
const others=catalog.filter(w=>w.id&&w.id!==row.id);
const same=others.filter(w=>w.category===row.category);
const label=id=>F.title(others.find(w=>w.id===id)?.title,lang)||id;
const box=el('div',undefined,'related-settings');
root.append(box);
const tags=row.relatedTags||[],pins=row.relatedPins||[],excluded=row.relatedExclude||[];
const limit=window.SiteRelated.limit;
function update(focus){
noteChange();
drawForm();
root.querySelector('[data-rt="'+focus+'"]')?.focus({preventScroll:true});
}
function set(key,value,focus){
if(value&&(!Array.isArray(value)||value.length))row[key]=value;
else delete row[key];
update(focus);
}
function block(title,hint){
const d=el('div',undefined,'related-block');
d.append(el('h3',title));
if(hint)d.append(el('p',hint,'hint'));
box.append(d);
return d;
}
function action(text,run,tag){
const b=button(text,run,'mini');
if(tag)b.dataset.rt=tag;
return b;
}
function select(root,caption,options,tag,run){
const picker=optionSelect([['',caption],...options],'');
picker.dataset.rt=tag;
picker.setAttribute('aria-label',caption);
picker.onchange=()=>{if(picker.value)run(picker.value);};
root.append(picker);
return picker;
}
const mode=optionSelect([['auto','Подбирать автоматически'],['off','Скрыть блок и связанную ссылку']],row.relatedHidden?'off':'auto');
mode.dataset.rt='mode';
mode.onchange=()=>set('relatedHidden',mode.value==='off','mode');
fieldLabel(box,'Показ на странице',mode);
if(row.relatedHidden){
box.append(el('p','Настройки сохранены. Эту работу по-прежнему можно рекомендовать в других карточках.','hint'));
return;
}
const result=window.SiteRelated.select(row,catalog);
const preview=block('Что увидит посетитель','До трёх работ из этого раздела. Закреплённые идут первыми, затем учитываются основная тема, общие темы и дата.');
preview.dataset.rt='result';
if(!result.matches.length)preview.append(el('p','Подходящих работ нет. Блок не появится.','hint'));
result.matches.forEach((work,i)=>{
const id=work.id, fixed=pins.includes(id);
const line=el('div',undefined,'related-line');
line.append(el('strong',(i+1)+'. '+label(id)),el('small',fixed?'Закреплено':'Автоматически'));
if(fixed){
arrows(line,pins,pins.indexOf(id),()=>drawForm());
line.append(action('Открепить',()=>set('relatedPins',pins.filter(x=>x!==id),'pin')));
}else line.append(action('Закрепить',()=>set('relatedPins',pins.concat(id),'pin')));
line.append(action('Исключить',()=>{
if(fixed)row.relatedPins=pins.filter(x=>x!==id);
set('relatedExclude',excluded.concat(id),'exclude');
}));
preview.append(line);
});
if(pins.length<limit){
const choices=same.filter(w=>!pins.includes(w.id)&&!excluded.includes(w.id));
if(choices.length)select(preview,'Закрепить работу из раздела',choices.map(w=>[w.id,label(w.id)]),'pin',id=>set('relatedPins',pins.concat(id),'pin'));
}
const topics=block('Темы этой работы','Первая тема основная. Используйте одинаковые названия в похожих работах. Темы видны только в редакторе.');
tags.forEach((tag,i)=>{
const line=el('div',undefined,'related-line');
line.append(el('span',tag));
if(!i)line.append(el('small','Основная'));
arrows(line,tags,i,()=>drawForm());
line.append(action('Убрать',()=>set('relatedTags',tags.filter((_,j)=>i!==j),'tag')));
topics.append(line);
});
const names=new Set(tags.map(t=>t.toLowerCase()));
const available=[...new Set(same.flatMap(w=>w.relatedTags||[]))].filter(t=>!names.has(t.toLowerCase())).sort((a,b)=>a.localeCompare(b,'ru'));
if(available.length)select(topics,'Добавить существующую тему',available.map(t=>[t,t]),'topics',t=>set('relatedTags',tags.concat(t),'topics'));
const line=el('div',undefined,'related-line'),input=el('input');
input.placeholder='Новая тема';input.setAttribute('aria-label','Новая тема');input.dataset.rt='tag';
const add=action('Добавить',()=>{
const t=input.value.trim();
if(!t||names.has(t.toLowerCase())){
input.setCustomValidity(!t?'Введите название темы.':'Такая тема уже есть.');input.reportValidity();return;
}
set('relatedTags',tags.concat(t),'tag');
});
input.oninput=()=>input.setCustomValidity('');
input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add.click();}};
line.append(input,add);topics.append(line);
const except=block('Исключения','Эти работы не появятся в подборке этой карточки.');
excluded.forEach(id=>{
const line=el('div',undefined,'related-line');
line.append(el('span',label(id)),action('Вернуть',()=>set('relatedExclude',excluded.filter(x=>x!==id),'exclude')));
except.append(line);
});
pins.filter(id=>!same.some(w=>w.id===id)||excluded.includes(id)).forEach(id=>{
const line=el('div',undefined,'related-line');
line.append(el('span','Недоступное закрепление · '+label(id)),action('Убрать',()=>set('relatedPins',pins.filter(x=>x!==id),'pin')));
except.append(line);
});
const choices=same.filter(w=>!excluded.includes(w.id)&&!pins.includes(w.id));
if(choices.length)select(except,'Исключить работу из раздела',choices.map(w=>[w.id,label(w.id)]),'exclude',id=>set('relatedExclude',excluded.concat(id),'exclude'));
const linked=block('Ссылка на другой раздел','Показывается отдельно и только на этой странице. Без подписи используется название работы.');
const options=others.filter(w=>w.category!==row.category&&!excluded.includes(w.id)).map(w=>{
const category=model.config.portfolio.categories.find(c=>c.id===w.category);
return [w.id,(F.title(category?.name,lang)||w.category)+' · '+label(w.id)];
});
const current=row.relatedLink?.id;
if(current&&!result.link)options.unshift([current,'Недоступно · '+label(current)]);
const picker=optionSelect([['','Без ссылки'],...options],current||'');
picker.dataset.rt='cross';
picker.onchange=()=>set('relatedLink',picker.value?{id:picker.value,ru:'',en:''}:null,'cross');
fieldLabel(linked,'Работа из другого раздела',picker);
if(current){
const caption=el('input');caption.value=row.relatedLink[lang]||'';caption.placeholder=label(current);
caption.dataset.rt='caption';
caption.oninput=()=>{row.relatedLink[lang]=caption.value;noteChange();};
fieldLabel(linked,'Подпись ссылки · '+lang.toUpperCase(),caption);
}
}
function workReview(root,row,path,expanded){
const header=el('div',undefined,'section-head review-heading');
header.append(el('h3','Отзыв клиента'),button('Все отзывы',()=>openGroup(F.groups.find(g=>g.key==='reviews')),'mini'));
root.append(header,el('p','Отзыв появится в этой работе и в разделе «Отзывы» со ссылкой на неё.','hint'));
if(!row.review){
root.append(button('Добавить отзыв к работе',()=>{
const blank=()=>({ru:'',en:''});
row.review={name:blank(),text:blank(),role:blank(),source:blank()};
noteChange();render();root.querySelector('input,textarea')?.focus();
},'primary'));
return;
}
for(const [key,label] of [['name','Имя клиента'],['text','Текст отзыва'],['role','Должность или роль (необязательно)'],['source','Источник и дата (необязательно)']]){
if(Object.hasOwn(row.review,key))field(root,path.concat('review',key),label,expanded);
else root.append(button('Добавить поле «'+label+'»',()=>{
row.review[key]={ru:'',en:''};noteChange();drawForm();
},'mini'));
}
root.append(button('Удалить отзыв',()=>askDelete(selected,row,row),'mini danger'));
}
const tracked=new WeakMap(), changedRows=new Set();
const versionKey=()=>key+':versions';
const skipFields=(g,path)=>g.entries&&path.length===1&&['services','articles','portfolio','reviews'].includes(path[0])?['items','pages','rating']:[];
function snapshot(row,g,path){
const omit=skipFields(g,path);
return JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(row).filter(([k])=>!omit.includes(k)))));
}
function revisionRef(g,path,data){
if(g.entries)return path.join('.');
return data.id?'id:'+data.id:'content:'+JSON.stringify(data);
}
function readVersions(){
const list=JSON.parse(localStorage.getItem(versionKey())||'[]',(k,v)=>{
if(['__proto__','prototype','constructor'].includes(k))throw Error('Повреждённая версия');
return v;
});
if(!Array.isArray(list)||!list.every(v=>Number.isFinite(v.time)&&v.data&&typeof v.data==='object'&&!Array.isArray(v.data)))throw Error('Повреждённая история');
return list;
}
function saveVersions(){
if(!changedRows.size)return;
try{
let list=readVersions();
for(const row of changedRows){
const prev=tracked.get(row);
if(!prev||prev.model!==model)continue;
const {g,path,data}=prev;
const next=snapshot(row,g,path);
if(same(data,next))continue;
const from=revisionRef(g,path,data),ref=revisionRef(g,path,next);
if(!g.entries&&at(g.path).some(other=>other!==row&&[from,ref].includes(revisionRef(g,path,other))))continue;
if(from!==ref)list=list.filter(v=>v.group!==g.key||v.ref!==ref);
let count=0;
list=list.filter(v=>{
if(v.group!==g.key||v.ref!==from)return true;
v.ref=ref;
return !same(v.data,data)&&!same(v.data,next)&&++count<10;
});
list.unshift({group:g.key,ref,time:Date.now(),data});
prev.data=next;
}
let size=0;
const keep=[];
for(const item of list){
size+=JSON.stringify(item).length+1;
if(size>600000)break;
keep.push(item);
}
if(list.length&&!keep.length)throw Error('Слишком большая запись');
if(keep.length)localStorage.setItem(versionKey(),JSON.stringify(keep));
}catch{
notify('Черновик сохранён. Историю записать не удалось. Проверьте свободное место в браузере.');
}finally{changedRows.clear();}
}
function restoreVersion(row,version){
const path=currentPath();
if(stale||busy||row!==rows()[selected]){notify('Обновите редактор перед восстановлением.');return;}
if(!confirm('Вернуть выбранную версию «'+title(row,selected)+'» в черновик на обоих языках?'))return;
try{
checkVersion();
const next=parse(model.text()), target=at(path,next.config);
const omit=skipFields(group,path);
const values=structuredClone(version.data);
for(const k of omit){
if(Object.hasOwn(target,k))values[k]=target[k];else delete values[k];
}
if(values.id&&!group.entries&&rows().some(r=>r!==row&&r.id===values.id)){
notify('Этот адрес уже занят другой записью. Черновик не изменён.');return;
}
reconcile(target,values);
const clean=same(original,next.config);
const source=clean?base:next.text();
const reopened=parse(source);
storeData(clean?null:source,trash,savedTrash);
clearTimeout(timer);
reconcile(row,values);
changedRows.add(row);
dirty=!clean;
saveVersions();
model=reopened;
if(!group.entries&&!values.id)rowKeys.set(rows()[selected],recordKey(row,selected));
part='main';render('replace');$('record-title').focus();
notify(clean?'Восстановлена исходная версия.':'Версия восстановлена в черновике.');
}catch(e){notify(stale?e.message:'Вернуть версию не удалось. Проверьте хранилище браузера.');}
}
function versionList(root,row,path){
persist();
const current=snapshot(row,group,path),ref=revisionRef(group,path,current);
root.append(el('p','До 10 прошлых версий этой записи в текущем браузере. Восстановление меняет черновик на обоих языках. Файлы фотографий хранятся отдельно.','hint'));
let list;
try{
if(!group.entries&&rows().some(r=>r!==row&&revisionRef(group,path,r)===ref)){
root.append(el('p','Невозможно отличить эту запись от другой. Уточните адрес или содержимое.','hint'));return;
}
list=readVersions().filter(v=>v.group===group.key&&v.ref===ref&&!same(v.data,current));
}catch{root.append(el('p','История недоступна в этом браузере.','dialog-error'));return;}
if(!list.length){root.append(el('p','История появится после первого изменения записи.','empty'));return;}
for(const version of list){
const diff=[];
function compare(a,b,labels){
if(same(a,b))return;
if(a&&b&&typeof a==='object'&&typeof b==='object'){
for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
compare(a[k],b[k],labels.concat(Array.isArray(a)?'№ '+(+k+1):human(k)));
}
}else diff.push([labels,a,b]);
}
compare(current,version.data,[]);
if(!diff.length)continue;
const item=el('details',undefined,'revision');
const heading=el('summary',new Date(version.time).toLocaleString('ru-RU'));
heading.append(el('span',Array.from(new Set(diff.map(([labels])=>labels[0]))).join(', ')));
item.append(heading);
for(const [labels,now,then] of diff){
const line=el('div',undefined,'change');
const describe=v=>v===undefined?'Нет поля':typeof v==='object'?JSON.stringify(v):String(v)||'Пусто';
line.append(el('small',labels.join(' › ')),el('del','Сейчас · '+describe(now)),el('ins','В версии · '+describe(then)));
item.append(line);
}
item.append(button('Восстановить в черновик',()=>restoreVersion(row,version),'primary'));
root.append(item);
}
}
function drawForm(openPath){
const root=$('form'),expanded=Array.from(root.querySelectorAll('details[open]'),e=>e.dataset.path);
if(openPath)for(let i=1;i<=openPath.length;i++)expanded.push(JSON.stringify(openPath.slice(0,i)));
mediaUrls.forEach(u=>URL.revokeObjectURL(u));mediaUrls=[];
root.replaceChildren();$('ru').setAttribute('aria-pressed',String(lang==='ru'));$('en').setAttribute('aria-pressed',String(lang==='en'));
const row=rows()[selected];$('record-title').textContent=row?title(row,selected):'Выберите запись';if(!row)return;
const path=currentPath(),keys=Object.keys(row);
const skip=skipFields(group,path);
if(!tracked.has(row))tracked.set(row,{g:group,path,model,data:snapshot(row,group,path)});
const main=group.first||keys.filter(k=>!skip.includes(k)).slice(0,8);
const modular=['services','portfolio','articles'].includes(group.key);
const prices=group.key==='services'?keys.filter(k=>/price|^calc$|^tariff/i.test(k)):[];
const mainKeys=main.filter(k=>keys.includes(k)&&!prices.includes(k)&&(!modular||!['id','section','category'].includes(k)));
const extra=keys.filter(k=>!(group.key==='portfolio'&&k==='review')&&!skip.includes(k)&&!mainKeys.includes(k)&&!prices.includes(k)&&!['modules','previewPhoto','galleryOrder','galleryOrderEn','galleryEdits','coverCaption','workIds','relatedTags','relatedHidden','relatedLink','relatedExclude','relatedPins'].includes(k));
const sections=[['main','Основное']];
if(prices.length)sections.push(['prices','Цены']);
if(group.key==='services')sections.push(['works','Примеры работ']);
if(group.key==='portfolio')sections.push(['related','Похожие работы'],['review','Отзыв']);
if(modular)sections.push(['blocks','Блоки страницы']);
if(['portfolio','articles'].includes(group.key))sections.push(['photos','Фото']);
if(extra.length||group.create)sections.push(['settings','Параметры']);
sections.push(['history','История']);
if(!sections.some(x=>x[0]===part))part='main';
const nav=el('div',undefined,'form-sections');nav.setAttribute('role','group');nav.setAttribute('aria-label','Разделы карточки');
sections.forEach(([id,label])=>{const b=button(label,()=>{part=id;syncRoute('replace');drawForm();root.querySelector('[aria-pressed=true]')?.focus();});b.dataset.part=id;b.setAttribute('aria-pressed',String(part===id));nav.append(b);});
if(sections.length>1)root.append(nav);
if(part==='main'&&['portfolio','articles'].includes(group.key))recordPhotos(root,row);
if(part==='main'||part==='prices'||part==='settings'){
const fields=part==='main'?mainKeys:part==='prices'?prices:extra;
fields.forEach(k=>field(root,path.concat(k),human(k),expanded));
}
if(part==='history')versionList(root,row,path);
if(part==='related')relatedWorks(root,row);
if(part==='review')workReview(root,row,path,expanded);
if(part==='works')serviceWorks(root,row);
if(part==='blocks')moduleEditor(root,row,path,expanded);
if(part==='photos'){if(!row.id)root.append(el('p','Сначала укажите адрес страницы во вкладке «Параметры».','hint'));photosForm(root,row);const block=root.querySelector('[data-path="gallery"]');if(block)block.open=true;}
if(part==='settings'&&group.create){const actions=el('div',undefined,'edit-actions');root.append(actions);if(row.id)actions.append(button('Настроить быстрый доступ',()=>workspace()));arrows(actions,rows(),selected,delta=>{selected+=delta;render();});}
}
function format(v){
if(v===undefined)return '';
if(!v||typeof v!=='object')return String(v);
if(Array.isArray(v))return v.map(format).join(' · ')||'Пустой список';
if(v.label)return [F.title(v.label,'ru')||'Без названия',v.url||v.handle||'Без адреса'].join(' · ');
if((v.text||v.quote)&&v.name)return [F.title(v.name,'ru'),F.title(v.text||v.quote,'ru')].join(': ');
return F.title(v.title||v.name||v.label,'ru')||v.id||JSON.stringify(v);
}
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
let previewWidth = matchMedia('(max-width: 700px)').matches ? 390 : 1280;
function previewViewport(frame, loading) {
const tools=el('div',undefined,'view-tools'), stage=el('div',undefined,'view-stage');
let zoomed=false;
const scaleLabel=button('',()=>{
zoomed=!zoomed;
fit();
stage.scrollTo((stage.scrollWidth-stage.clientWidth)/2,0);
},'view-size');
tools.setAttribute('role','group');
tools.setAttribute('aria-label','Размер экрана');
scaleLabel.setAttribute('aria-live','polite');
const choices=[[390,'Телефон'],[1280,'Компьютер']];
const buttons=choices.map(([width,label])=>{
const control=button(label,()=>{previewWidth=width;zoomed=false;fit();});
tools.append(control);
return control;
});
function fit(){
const width=previewWidth;
const scale=zoomed?1:Math.min(1,stage.clientWidth/width,stage.clientHeight/(width===390?844:800));
if(scale<=0)return;
buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(choices[i][0]===width)));
frame.style.width=width+'px';
frame.style.height=(width===390?844:800)+'px';
stage.classList.toggle('view-actual',zoomed);
frame.style.transform=zoomed?'none':'translate(-50%, -50%) scale('+scale+')';
scaleLabel.title=zoomed?'Вписать в окно':'Показать в натуральную величину';
scaleLabel.setAttribute('aria-label',scaleLabel.title+' · '+width+' × '+frame.style.height.slice(0,-2));
scaleLabel.disabled=!zoomed&&scale===1;
scaleLabel.textContent=zoomed?'Вписать в окно':width+' × '+frame.style.height.slice(0,-2)+' · '+Math.round(scale*100)+' %';
}
tools.append(scaleLabel);
panel.prepend(tools);
panel.append(stage);
stage.append(loading,frame);
const observer=new ResizeObserver(fit);
observer.observe(stage);
fit();
modal.addEventListener('close',()=>observer.disconnect(),{once:true});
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
const uploads={}, pending=[];
if(!auth&&row?.id&&['work','article'].includes(page)){
for(const x of media.filter(item=>item.work===galleryId(row))){
if(!panel.contains(loading)||!modal.open)return;
const bitmap=await createImageBitmap(x.file);
try{
const scale=Math.min(1,1440/Math.max(bitmap.width,bitmap.height));
const canvas=el('canvas');
const w=canvas.width=Math.max(1,Math.round(bitmap.width*scale));
const h=canvas.height=Math.max(1,Math.round(bitmap.height*scale));
canvas.getContext('2d').drawImage(bitmap,0,0,w,h);
const src=canvas.toDataURL(x.file.type,.88);
pending.push({src,thumb:src,w,h,tw:w,th:h});
}finally{bitmap.close();}
}
}
const content=JSON.stringify([row,model.config.hero]);
if(!auth)for(const x of media.filter(p=>p.work==='@library'&&content.includes(mediaPath(p).slice(1)))){
uploads[mediaPath(x)]=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(x.file);});
}
if(!modal.open||!panel.contains(loading))return;
const frame=el('iframe',undefined,'preview-loading');frame.title='Страница с вашими изменениями';frame.setAttribute('sandbox','allow-scripts');frame.src='/admin/preview.html';
frame.addEventListener('load',()=>frame.contentWindow.postMessage({type:'kb-preview',uploads,pending,config:model.config,lang:lang,attrs:attrs,css:previewStyle,shell:nodes.map(n=>n.outerHTML).join(''),theme:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'},'*'),{once:true});
const response=e=>{if(e.source!==frame.contentWindow)return;if(e.data?.type==='kb-preview-done'){loading.remove();frame.classList.remove('preview-loading');}if(e.data?.type==='kb-preview-error')loading.textContent='Не удалось показать страницу.';};
window.addEventListener('message',response);modal.addEventListener('close',()=>{window.removeEventListener('message',response);frame.remove();},{once:true});previewViewport(frame,loading);
}
async function checksum(s){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
async function requestBuild(path,data){
const res=await fetch('/__editor/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Editor-Token':bridge},body:JSON.stringify(data)});
const result=await res.json();if(!res.ok)throw Error(result.error||'Ошибка локальной сборки.');return result;
}
async function revisionOf({text,files}){return await checksum(text)+files.map(x=>':'+x.work+':'+x.hash).join('');}
function showJob(job,batch){
dialog('Локальная сборка');
panel.append(el('strong','Выбрано '+batch.count+' из '+batch.total));
const page=el('a','Открыть собранный сайт ↗');page.href=job.url+'/';page.target='_blank';page.rel='noopener';
panel.append(el('p','Страницы, карта сайта и поисковая разметка готовы.','hint'),page);
panel.append(button('Применить к локальному проекту',()=>run(async()=>{
ensureCurrent(batch);
const result=await requestBuild('apply',{hash:await revisionOf(batch)});
if(batch.files.length)media=await AdminMedia.remove(batch.files);
await loadGallery().catch(()=>{});
const rest=finish(batch);dialog('Изменения применены');
panel.append(el('p','Локальный сайт обновлён.'+rest+' Резервная копия: '+result.backup));
}),'primary'));
}
async function prepare(batch){
ensureCurrent(batch);
const revision=await revisionOf(batch);
const existing=await (await fetch('/__editor/job',{cache:'no-store'})).json();
if(existing.status==='ready'&&existing.hash===revision){showJob(existing,batch);return;}
if(existing.status!=='building')await requestBuild('build',{source:batch.text,base:await checksum(batch.base),photos:await AdminMedia.payload(batch.files)});
dialog('Собираю локальную копию');panel.append(el('p','Готовлю страницы на русском и английском. Можно закрыть окно и вернуться к сборке через проверку изменений.','hint'));
while(modal.open){
await new Promise(ok=>setTimeout(ok,1500));
if(!modal.open||$('dialog-title').textContent!=='Собираю локальную копию')return;
const job=await (await fetch('/__editor/job',{cache:'no-store'})).json();
if(job.status==='error')throw Error(job.error);
if(job.status==='ready'){if(job.hash!==revision)throw Error('Завершена другая сборка. Запустите свою ещё раз.');showJob(job,batch);return;}
}
}
function ensureCurrent(batch){
checkVersion();
if(stale||batch.full!==model.text()||batch.base!==base)throw Error('Черновик изменился. Повторите проверку.');
}
function checkpoint(config){
const exists=item=>{
if(item.work)return !!config.portfolio.items.find(x=>x.id===item.work)?.review;
const path=F.groups.find(g=>g.key===item.target).path,r=item.record;
return at(path,config).some(x=>r.id?x.id===r.id:same(x,r));
};
const kept=savedTrash.filter(x=>trash.some(y=>same(x,y))||!exists(x));
return trash.filter(x=>!savedTrash.some(y=>same(x,y))&&!exists(x)).concat(kept);
}
function finish(batch){
const {text,full}=batch;
const pending=!same(parse(text).config,model.config);
const snapshot=pending?checkpoint(parse(text).config):trash;
clearTimeout(timer);
storeData(pending?full:null,trash,snapshot,text);
openData(text,key.slice('kb-editor-v1:'.length));
return pending||(!auth&&media.length)?' Остальные изменения оставлены в черновике.':'';
}
function review(){
persist();
const plan=window.AdminSelection(original,model.config);
const photos=(auth?[]:media).map(file=>({file,checked:true,path:'Фото · '+(file.work==='@library'?'Медиатека':file.work),after:file.file.name}));
const choices=plan.changes.concat(photos),full=model.text();
dialog('Проверка изменений');modal.scrollTop=0;
panel.append(el('p','Отметьте, что применить сейчас.','hint'));
const controls=el('div',undefined,'selection-head'),master=el('input'),caption=el('label','Выбрать всё');
master.type='checkbox';caption.prepend(master);controls.append(caption);panel.append(controls);
const list=el('div',undefined,'selection-list'),inputs=[];
for(const c of choices){
const label=el('label',undefined,'selection-line'),box=el('input'),line=el('span',undefined,'change');
box.type='checkbox';box.checked=true;inputs.push(box);
box.onchange=()=>{c.checked=box.checked;refresh();};
line.append(el('small',c.path));
if(c.before!==undefined)line.append(el('del','Было: '+format(c.before)));
if(c.after!==undefined)line.append(el('ins','Стало: '+format(c.after)));
label.append(box,line);list.append(label);
}
const warnings=el('div'),actions=el('div',undefined,'review-actions'),count=el('strong');
warnings.setAttribute('role','status');count.setAttribute('aria-live','polite');
panel.append(list,warnings);
desk.review(panel,model.config,original,auth?[]:media);
panel.append(actions);
master.onchange=()=>{choices.forEach((c,i)=>inputs[i].checked=c.checked=master.checked);refresh();};
function refresh(){
const n=choices.filter(x=>x.checked).length;
master.checked=!!n&&n===choices.length;master.indeterminate=!!n&&!master.checked;
count.textContent='Выбрано '+n+' из '+choices.length;
warnings.replaceChildren();actions.replaceChildren(count);
if(draftWriteFailed&&!stale){
warnings.append(el('p','Последние изменения есть только в этой вкладке. Скачайте все правки или освободите место в браузере и повторите сохранение.','dialog-error'));
actions.append(button('Скачать все правки',()=>download(full)),
button('Повторить сохранение',()=>{if(persist())notify('Черновик сохранён.');refresh();}));
}else if(!stale&&n<choices.length){
warnings.append(el('p','Остальные изменения останутся в черновике.','hint'));
}
if(!n){warnings.append(el('p','Выберите хотя бы одно изменение.','hint'));return;}
const selected=parse(base);
plan.apply(selected.config);
const text=plan.changes.every(x=>x.checked)?full:selected.text();
const config=parse(text).config,files=photos.filter(x=>x.checked).map(x=>x.file);
const batch={text,files,full,base,count:n,total:choices.length};
const errors=F.validate(config);
if(stale)errors.push('Исходная версия изменилась. Скачайте черновик перед загрузкой актуальной версии.');
const ids=new Set([...config.portfolio.items,...config.articles.items].map(x=>x.id));
for(const id of [...ids])if(gallery[id+'-en'])ids.add(id+'-en');
for(const x of photos){
const f=x.file;
if(x.checked&&f.work!=='@library'&&!ids.has(f.work))errors.push('Для фото «'+f.file.name+'» выберите запись '+f.work+'.');
if(!x.checked&&f.work==='@library'&&text.includes(mediaPath(f).slice(1)))errors.push('Для выбранных правок нужно фото «'+f.file.name+'».');
}
if(!draftWriteFailed||stale||n<choices.length)actions.append(button('Скачать config.js',()=>download(text)));
if(draftWriteFailed&&!stale&&n<choices.length)errors.push('Для частичного применения сначала сохраните черновик.');
if(auth&&routeKeys(original)!==routeKeys(config))errors.push('Изменился набор адресов. Скачайте конфиг и пересоберите сайт.');
for(const message of errors)warnings.append(el('p',message,'dialog-error'));
if(errors.length)return;
if(bridge&&!auth){
actions.append(button('Собрать локальную версию',()=>prepare(batch).catch(e=>problem(e.message)),'primary'));
}else{
warnings.append(el('p',auth?'Запись в '+auth.repo+' / '+auth.branch+'.':'Запись в файл проекта. Страницы обновятся после сборки.','hint'));
actions.append(button(auth?'Сохранить в GitHub':'Записать в файл проекта',()=>run(()=>save(batch)),'primary'));
}
}
refresh();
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
async function save(batch){
ensureCurrent(batch);
const {text}=batch;
if(auth){
const fresh=await remoteFile(auth);
if(fresh.sha!==sha&&fresh.text!==text){stale=true;throw Error('Файл на GitHub изменился. Скачайте черновик перед сбросом.');}
if(fresh.sha===sha){const r=await api(auth,{method:'PUT',body:JSON.stringify({message:'Обновление контента через редактор сайта',content:encode(text),branch:auth.branch,sha:sha})});sha=r.content.sha;}else sha=fresh.sha;
}else{
if(!window.showOpenFilePicker)throw Error('Этот браузер поддерживает скачивание через «Скачать config.js».');
const target=handle||(await showOpenFilePicker({multiple:false,types:[{description:'Конфиг сайта',accept:{'text/javascript':['.js']}}]}))[0];
if(await (await target.getFile()).text()!==base)throw Error('Содержимое выбранного файла отличается. Скачайте черновик перед сбросом.');
const writer=await target.createWritable();await writer.write(text);await writer.close();handle=target;
}
const rest=finish(batch);modal.close();notify((auth?'Конфиг сохранён в GitHub.':'Конфиг записан в выбранный файл.')+rest);
}
async function run(fn){
if(busy)return;busy=true;$('close').disabled=true;const buttons=Array.from(panel.querySelectorAll('button:not(:disabled)'));buttons.forEach(b=>b.disabled=true);
try{await fn();}catch(e){if(e.name!=='AbortError'){if(modal.open)problem(e.message||'Ошибка соединения. Проверьте состояние черновика.');else notify(e.message);}}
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
if(auth){const history=el('a','История версий на GitHub ↗');history.href='https://github.com/'+auth.repo+'/commits/'+encodeURIComponent(auth.branch)+'/assets/js/config.js';history.target='_blank';history.rel='noopener';panel.append(el('p',auth.repo+' · '+auth.branch),history,button('Отключиться',()=>run(async()=>{beforeSwitch();auth=null;sha='';handle=null;location.reload();})));return;}
panel.append(el('p','Ключ с правом Contents на репозиторий нужен только для записи. Он хранится в памяти до выхода, обновления или ухода со страницы.','hint'));
const token=fieldLabel(panel,'Ключ доступа',el('input'));token.type='password';token.autocomplete='off';token.spellcheck=false;
modal.addEventListener('close',()=>{token.value='';},{once:true});
const repo=fieldLabel(panel,'Репозиторий',el('input'));repo.value=repoDefault;
const branch=fieldLabel(panel,'Ветка',el('input'));branch.value='main';
panel.append(button('Подключиться',()=>run(async()=>{
const a={token:token.value.trim(),repo:repo.value.trim(),branch:branch.value.trim()};
if(!a.token||!a.branch||!/^[\w.-]+\/[\w.-]+$/.test(a.repo))throw Error('Заполните ключ, ветку и репозиторий в формате владелец/название.');
token.value='';
const f=await remoteFile(a);parse(f.text);beforeSwitch();
const scope=a.repo+'/'+a.branch,transfer=dirty&&!stale&&JSON.stringify(parse(base).config)===JSON.stringify(parse(f.text).config);
const old=transfer?JSON.stringify(model.config):null;
const moved=transfer?trash.filter(x=>!savedTrash.some(y=>same(x,y))):[];
openData(f.text,scope);auth=a;sha=f.sha;handle=null;
if(old&&!dirty){trash=[...moved,...trash];reconcile(model.config,JSON.parse(old));noteChange();persist();}
modal.close();render();notify('Подключено к выбранной ветке.');
}),'primary'));
}
$('preview').onclick=()=>preview().catch(e=>problem(e.message));
$('add').onclick=()=>newRecord(group.key);$('account').onclick=account;$('review').onclick=review;$('reset').onclick=reset;
$('close').onclick=()=>modal.close();modal.oncancel=e=>{if(busy)e.preventDefault();};
$('back').onclick=()=>{editing=false;screen='list';render();$('find').focus();};
$('record-title').tabIndex=-1;
for(const l of ['ru','en'])$(l).onclick=()=>{lang=l;render();};
function forgetFields(){panel.querySelectorAll('input[type=password]').forEach(field=>field.value='');}
modal.addEventListener('close',()=>{
forgetFields();connecting?.close();connecting=null;
});
setInterval(async()=>{
if(!shared||busy||document.hidden||!modal.open||!panel.querySelector('[data-bin="list"]'))return;
const session=shared,view=panel.querySelector('[data-bin="list"]'),old=JSON.stringify(session.data);
await run(async()=>{
await session.refresh();
if(modal.open&&panel.contains(view)&&old!==JSON.stringify(session.data))showTrash();
});
},60000);
window.addEventListener('pageshow',refreshTrash);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshTrash();});
window.addEventListener('pagehide',()=>{
forgetFields();
if(shared||connecting){disconnectTrash();connecting?.close();connecting=null;leftGithub=true;document.body.hidden=true;}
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
if(dirty&&(!persist()||stale)){event.preventDefault();event.returnValue='';}
});
window.addEventListener('storage',e=>{
if(!shared&&e.key===bin.passwordKey&&modal.open&&panel.querySelector('[data-bin="list"]'))showTrash();
if(e.key!==key||e.newValue===(stored||null))return;
if(bin.prune(stored,Date.now())===(e.newValue||'')){refreshTrash();return;}
stale=true;updateState();notify('Черновик открыт в другой вкладке. Проверьте версию перед сохранением.');
});
async function loadGallery(){
const res=await fetch('/assets/portfolio/photos.js',{cache:'no-store'});
if(!res.ok)return;
const source=await res.text(),start=source.indexOf('window.SITE_PHOTOS');
if(start>=0)gallery=JSON.parse(source.slice(source.indexOf('=',start)+1).trim().replace(/;$/,''));
}
const initialGallery=loadGallery().catch(()=>{});
Promise.all([localFile(),initialGallery]).then(([s])=>openData(s,'local')).catch(e=>{ $('state').textContent='Ошибка загрузки';$('record-title').textContent=e.message;$desk.setAttribute('aria-busy','false');});
})();
