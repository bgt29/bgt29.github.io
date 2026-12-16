(() => {
'use strict';
const $ = id => document.getElementById('an-' + id);
const local = location.hostname === '127.0.0.1';
const options = {credentials:'omit',cache:'no-store',redirect:'error'};
const groups = {toprefs:'Источники переходов',locations:'Страны',browsers:'Браузеры',systems:'Операционные системы'};
const number = n => Number.isSafeInteger(n) ? n.toLocaleString('ru-RU') : 'Нет данных';
const date = h => new Date((h+3)*3600000).toISOString().slice(0,10);
const short = h => date(h).slice(5).split('-').reverse().join('.');
const time = h => new Date(h*3600000).toISOString().replace('.000Z','Z');
const label = p => short(p.start)+' – '+short(p.end);
let active=false, bridge='', saved=false, session='', current, next=0, days=30, report;
let kind='all', limit=10;
function node(parent, tag, value, cls) {
const n=document.createElement(tag);
if (value!=null) n.textContent=value;
if (cls) n.className=cls;
parent.append(n);
return n;
}
function message(code) {
return ({
400:'Проверьте формат ключа и период.',
401:'GoatCounter отклонил ключ. Введите действующий ключ чтения.',
403:'Проверьте право Read statistics и доступ к счётчику kirillbuldakov.',
409:'Не удалось открыть сохранённый ключ Windows. Подключите счётчик заново.',
429:'Слишком много запросов. Подождите минуту и обновите отчёт.',
502:'Нет ответа от GoatCounter. Проверьте соединение и повторите.',
504:'GoatCounter не успел ответить. Попробуйте ещё раз.',
editor:'Обновите страницу и проверьте, запущена ли актуальная версия редактора.'
})[code] || 'Не удалось получить данные GoatCounter. Повторите попытку.';
}
function begin() {
current?.abort();
current=new AbortController();
return current.signal;
}
async function post(data,signal) {
const res=await fetch('/__editor/traffic',{...options,signal,method:'POST',
headers:{'Content-Type':'application/json','X-Editor-Token':bridge},body:JSON.stringify(data)});
if (!res.ok) throw Error(res.status);
return res.json();
}
async function query(signal,name,period,key,remember=false,exclude=[]) {
const delay=Math.max(0,next-Date.now());
if (delay) await new Promise(resolve=>setTimeout(resolve,delay));
signal.throwIfAborted();
next=Date.now()+330;
const {start,end}=period;
const timed=AbortSignal.any([signal,AbortSignal.timeout(16000)]);
if (bridge) return post({name,start,end,key:key||undefined,remember,exclude},timed);
const params=new URLSearchParams({start:time(start),end:time(end)});
if (name!=='total') params.set('limit',name==='hits'?'100':'8');
if (exclude.length) params.set('exclude_paths',exclude.join(','));
const res=await fetch('https://kirillbuldakov.goatcounter.com/api/v0/stats/'+name+'?'+params,{
...options,signal:timed,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'}});
if (!res.ok) throw Error(res.status);
return res.json();
}
function setup(show) {
dismiss();
$('key').value='';
$('setup').hidden=!show;
$('settings').hidden=show;
$('forget').hidden=!saved&&!session;
$('forget').textContent=saved?'Удалить сохранённый ключ':'Отключить';
$('cancel').hidden=!saved&&!session;
$('connect').textContent=saved||session?'Заменить ключ':'Подключить';
$('refresh').hidden=show;
$('content').hidden=show||!report;
$('remember').disabled=saved;
$('cancel').disabled=$('forget').disabled=false;
if (show) $('key').focus({preventScroll:true});
}
function dates() {
const end=Math.floor(Date.now()/3600000);
const start=Math.floor((end+3)/24)*24-3-(days-1)*24;
$('period-label').textContent=label({start,end})+' · МСК · включая сегодня';
document.querySelectorAll('[data-days]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.days===days));
return {start,end};
}
async function open() {
const signal=begin();
dates();
$('note').textContent='Проверяю подключение…';
$('connect').disabled=false;
try {
let state={};
if (local) {
const res=await fetch('/__editor/session',{...options,signal});
if (!res.ok||res.headers.get('X-Local-Site-Editor')!=='1') throw Error('editor');
const info=await res.json();
if (info.traffic!==2||!info.token) throw Error('editor');
signal.throwIfAborted();
bridge=info.token;
state=await post({name:'state'},signal);
}
signal.throwIfAborted();
saved=!!state.saved;
if (saved) session='';
$('remember').hidden=!state.supported;
$('remember').checked=!!state.supported;
$('storage').textContent=state.supported?'Запомнить в профиле Windows на этом компьютере':
'Ключ действует до перезагрузки вкладки. Для сохранения откройте локальный редактор Windows.';
$('note').textContent='';
setup(!saved&&!session);
if (saved||session) refresh();
} catch {
if (!signal.aborted) {
$('note').textContent=message('editor');
node($('note'),'button','Повторить').onclick=open;
}
}
}
const pageKey=path=>path.replace(/\/$/,'');
const firstContactDay=Date.parse('2026-12-14T00:00:00+03:00')/3600000;
async function loadPaths(target,period,get,signal){
const seen=new Set();
while(target.more&&seen.size<=400){
const page=await get('hits',period,[...seen]);
signal.throwIfAborted();
if(!page||!Array.isArray(page.hits))return;
const size=seen.size;
for(const row of page.hits){
if(!Number.isSafeInteger(row?.path_id)||typeof row.path!=='string')return;
if(!Number.isSafeInteger(row.count)||row.count<0){
target.rows.push({...row,count:null});
return;
}
if(seen.has(row.path_id))continue;
seen.add(row.path_id);
target.rows.push(row);
}
target.more=!!page.more;
if(seen.size===size)break;
}
}
async function refresh(input='') {
dismiss();
const signal=begin(), range=dates(), length=days;
const prev={start:range.start-24*length,end:range.end-24*length};
const key=input||session;
const remember=!!input&&$('remember').checked;
if(input) $('cancel').disabled=$('forget').disabled=true;
$('connect').disabled=true;
$('refresh').disabled=true;
$('key').value='';
$('note').textContent='Получаю отчёт…';
try {
const total=await query(signal,'total',range,key,remember);
signal.throwIfAborted();
if (!Number.isSafeInteger(total.total)) throw Error('data');
if (input) {
if (total.saved) saved=true;
session=total.saved?'':input;
}
const warn=remember&&!total.saved?'Windows не сохранила ключ. Он действует только в этой вкладке. ':'';
const data={range,prev,total,length,rows:[],more:true,previous:{rows:[],more:true},loading:true};
if(range.start<firstContactDay)data.coverage={rows:[],more:true};
report=data;
setup(false);
$('note').textContent=warn+'Загружаю детализацию…';
summary(data);
plot(data);
$('table').replaceChildren();
$('themes').replaceChildren();
$('groups').replaceChildren();
let failed='';
const get=async (name,period,exclude)=>{
try {return await query(signal,name,period,session,false,exclude);}
catch (e) {
signal.throwIfAborted();
if (e.message==='429') throw e;
failed=message(e.message);
return null;
}
};
data.before=await get('total',prev);
signal.throwIfAborted();
summary(data);
plot(data);
await loadPaths(data,range,get,signal);
signal.throwIfAborted();
data.rows.sort((a,b)=>b.count-a.count);
summary(data);
themeReport();
table();
await loadPaths(data.previous,prev,get,signal);
signal.throwIfAborted();
if(data.coverage && range.end>=firstContactDay){
await loadPaths(data.coverage,{start:firstContactDay,end:range.end},get,signal);
signal.throwIfAborted();
}
data.loading=false;
summary(data);
table();
for (const name of Object.keys(groups)) {
const result=await get(name,range);
signal.throwIfAborted();
group(name,result);
}
$('note').textContent=warn+(failed?'Часть отчёта недоступна. '+failed:'');
} catch (e) {
if (signal.aborted) return;
if (report?.loading&&report.range===range) {
report.loading=false;
report.rows.sort((a,b)=>b.count-a.count);
themeReport();
summary(report);
table();
}
if (['401','403','409'].includes(e.message)) setup(true);
if (report&&report.range!==range) {
days=report.length;
dates();
}
$('note').textContent=message(e.message)+(report&&!$('content').hidden?
(report.range===range?' Загружена часть отчёта.':' Оставил предыдущий отчёт.'):'');
} finally {
if (!signal.aborted) $('cancel').disabled=$('forget').disabled=$('connect').disabled=$('refresh').disabled=false;
}
}
const filters={
all:r=>!r.event&&r.path.startsWith('/'),
services:r=>!r.event&&/^\/(en\/)?services\/[^/]+\/?$/.test(r.path),
portfolio:r=>!r.event&&/^\/(en\/)?portfolio\/[^/]+\/[^/]+\/?$/.test(r.path),
articles:r=>!r.event&&/^\/(en\/)?articles\/[^/]+\/?$/.test(r.path),
events:r=>r.event&&r.path.startsWith('contact:')
};
const tip=node(document.body,'div',null,'an-pop');
tip.id='an-tooltip';
tip.setAttribute('role','tooltip');
tip.hidden=true;
let anchor, pinned=false, hideTimer;
function dismiss() {
clearTimeout(hideTimer);
anchor?.removeAttribute('aria-describedby');
anchor=null;
pinned=false;
tip.hidden=true;
}
function position(button, offset) {
const rect=button.getBoundingClientRect();
const x=rect.left+(offset??rect.width/2);
const top=rect.top-tip.offsetHeight-8;
const y=top>=8?top:rect.bottom+8;
tip.style.left=Math.max(8,Math.min(x-tip.offsetWidth/2,document.documentElement.clientWidth-tip.offsetWidth-8))+'px';
tip.style.top=Math.max(8,Math.min(y,innerHeight-tip.offsetHeight-8))+'px';
}
function reveal(button,title,description,offset) {
clearTimeout(hideTimer);
if (anchor!==button) dismiss();
anchor=button;
tip.replaceChildren();
node(tip,'strong',title);
node(tip,'div',description);
tip.hidden=false;
button.setAttribute('aria-describedby',tip.id);
position(button,offset);
}
function leave(button) {
if (anchor===button&&!pinned) hideTimer=setTimeout(dismiss,150);
}
tip.onpointerenter=()=>clearTimeout(hideTimer);
tip.onpointerleave=()=>leave(anchor);
document.addEventListener('keydown',e=>{if(e.key==='Escape') dismiss();});
document.addEventListener('pointerdown',e=>{
if(anchor&&!anchor.contains(e.target)&&!tip.contains(e.target)) dismiss();
},true);
document.addEventListener('scroll',e=>{if(anchor&&e.target!==tip) dismiss();},true);
window.addEventListener('resize',dismiss);
function help(label,description) {
const title=label.textContent;
const button=node(label,'button',null,'an-info');
button.type='button';
button.setAttribute('aria-label','Пояснение к разделу «'+title+'»');
const open=()=>reveal(button,title,typeof description==='function'?description():description);
button.onpointerenter=e=>{if(e.pointerType==='mouse') open();};
button.onpointerleave=()=>leave(button);
button.onfocus=()=>{if(button.matches(':focus-visible')) open();};
button.onblur=()=>{if(anchor===button) dismiss();};
button.onclick=()=>{
if(anchor===button&&pinned) dismiss();
else {open();pinned=true;}
};
}
help($('chart-label'),()=>
'Сплошная линия показывает число посетителей по дням. '+
(report?.before?'Пунктир показывает, сколько их было '+report.length+' дней назад. ':'Сравнение с прошлым периодом пока недоступно. ')+
'Сегодняшний день ещё идёт. Выберите точку мышью, касанием или стрелками на клавиатуре.');
help(document.querySelector('.an-pages h2'),'Число рядом с адресом показывает, сколько посетителей открыли страницу. Один человек может попасть в несколько строк. «Связь» учитывает нажатия на кнопки связи, даже если человек не отправил сообщение.');
const breakdowns={
toprefs:'С каких сайтов приходили посетители. Если источник перехода неизвестен, он может попасть в «Прямые переходы», например при открытии из закладки.',
locations:'Из каких стран заходили на сайт. Страна определяется по сети посетителя, поэтому при использовании VPN она может отличаться от фактической.',
browsers:'В каких браузерах посетители открывали сайт. Например, Chrome или Safari.',
systems:'Какими операционными системами пользовались посетители. Например, Windows, iOS или Android.'
};
function summary(data) {
if (anchor&&$('summary').contains(anchor)) dismiss();
const box=$('summary');
box.replaceChildren();
function metric(title,value,hint,description) {
const col=node(box,'div');
help(node(col,'small',title),description);
node(col,'strong',value);
node(col,'span',hint);
}
const n=data.total.total, base=data.before?.total;
const change=base>0 ? ((n-base)/base).toLocaleString('ru-RU',{style:'percent',maximumFractionDigits:1,signDisplay:'exceptZero'}).replace('-','−') : '';
const comparison=base==null?'Данные за прошлый период пока недоступны.':
'«Было '+number(base)+'» относится к периоду '+label(data.prev)+' до того же часа по Москве. '+
(base===0?'Если раньше было 0, процент роста рассчитать нельзя.':'Процент показывает изменение относительно этого периода.');
metric('Посетители сайта',number(n),[change,base!=null?'было '+number(base):''].filter(Boolean).join(' · '),
'Число посещений сайта за '+label(data.range)+'. Один человек может вернуться и попасть в счётчик повторно. '+comparison);
for (const [type,title] of [['services','Популярная услуга'],['portfolio','Популярная работа']]) {
const top=data.rows.find(filters[type]);
metric(title,top?number(top.count):data.loading?'…':'Нет данных',top?.title||top?.path||'',
(type==='services'?'Сколько посетителей открыли самую популярную услугу':'Сколько посетителей открыли самую популярную работу из портфолио')+
' за выбранный период. Заказы здесь не учитываются.');
}
}
function plot(data) {
const box=$('plot');
if (anchor&&box.contains(anchor)) dismiss();
const entries=(stats=[])=>new Map((stats||[]).filter(r=>r&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)).map(r=>[r.day,r.daily]));
const nowDays=entries(data.total.stats), oldDays=entries(data.before?.stats);
const start=Math.min(data.range.start,...Array.from(nowDays.keys(),d=>Date.parse(d)/3600000-3));
const end=Math.max(data.range.end,...Array.from(nowDays.keys(),d=>Date.parse(d)/3600000-3));
const count=Math.min(data.length+1,Math.floor((end-start)/24)+1);
const past=start-24*data.length;
const a=Array.from({length:count},(_,i)=>nowDays.get(date(start+24*i)));
const b=Array.from({length:count},(_,i)=>oldDays.get(date(past+24*i)));
box.replaceChildren();
$('dates').textContent=data.before?'Сравнение с '+label(data.prev):'';
const values=a.concat(b).filter(Number.isSafeInteger);
if (!values.length) {node(box,'p','Нет данных по дням.');return;}
const legend=node(box,'div',null,'an-legend');
const now=node(legend,'span'), before=node(legend,'span');
before.hidden=!data.before;
const svg=(parent,tag,attrs)=>{
const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
for (const [k,v] of Object.entries(attrs)) n.setAttribute(k,v);
parent.append(n);
return n;
};
const w=Math.max(box.clientWidth,220), h=156, last=a.length-1, max=Math.ceil(Math.max(4,...values)/4)*4;
const x=i=>36+(w-58)*i/last, y=v=>h-(h-10)*v/max;
const root=svg(box,'svg',{viewBox:'0 0 '+w+' '+(h+28),'aria-hidden':true});
const grad=svg(svg(root,'defs',{}),'linearGradient',{id:'an-shade',x2:0,y2:1});
for (const n of [0,1]) svg(grad,'stop',{offset:n,'stop-color':'#528eed','stop-opacity':n?0:0.26});
for(let i=0;i<=4;i++) {
const v=i*max/4;
svg(root,'line',{x1:35,x2:w-16,y1:y(v),y2:y(v),stroke:'var(--line)'});
svg(root,'text',{x:0,y:y(v)+4}).textContent=v.toLocaleString('ru-RU',{notation:'compact'});
}
const ticks=Math.min(last,Math.floor(w/80));
for (let t=0;t<=ticks;t++) {
const i=Math.round(last*t/ticks);
svg(root,'text',{x:x(i),y:h+23,'text-anchor':'middle'}).textContent=short(start+i*24);
}
for (const series of [b,a]) {
const color=series===a?'var(--blue)':'var(--dim)';
for (let i=0;i<=last;i++) {
if (!Number.isSafeInteger(series[i])) continue;
const start=i;
let d='M'+x(i)+' '+y(series[i]);
while (Number.isSafeInteger(series[i+1])) {
i++;
d+=' L'+x(i)+' '+y(series[i]);
}
if (start===i) svg(root,'circle',{cx:x(i),cy:y(series[i]),r:3,fill:color});
if (series===a) svg(root,'path',{d:d+' V'+h+' H'+x(start)+' Z',fill:'url(#an-shade)'});
svg(root,'path',{d,fill:'none',stroke:color,'stroke-width':series===a?2.5:1.6,
'stroke-dasharray':series===a?'none':'5 5','stroke-linejoin':'round'});
}
}
const line=svg(root,'line',{y1:6,y2:h,stroke:'var(--dim)','stroke-dasharray':'2 4'});
const dot=svg(root,'circle',{r:5,fill:'var(--blue)',stroke:'var(--paper)','stroke-width':2});
const slider=node(box,'input');
slider.type='range';slider.min=0;slider.max=last;
slider.setAttribute('aria-label','Показать число посетителей за день');
function show(i) {
slider.value=i;
now.textContent=short(start+24*i)+' · '+number(a[i]);
before.textContent=short(past+24*i)+' · '+number(b[i]);
slider.setAttribute('aria-valuetext',now.textContent+(data.before?', ранее '+before.textContent:''));
for (const k of ['x1','x2']) line.setAttribute(k,x(i));
dot.setAttribute('cx',x(i));dot.setAttribute('cy',y(a[i]||0));
dot.setAttribute('opacity',Number.isSafeInteger(a[i])?1:0);
}
function inspect(i) {
show(i);
const n=a[i], old=b[i];
const day=h=>new Date(date(h)).toLocaleDateString('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'});
const rows=[day(start+24*i)+'  ·  '+number(n)];
if (data.before) {
rows.push(day(past+24*i)+'  ·  '+number(old)+'  (ранее)');
if (Number.isSafeInteger(n)&&Number.isSafeInteger(old)) {
rows.push(n===old?'Без изменений':'На '+number(Math.abs(n-old))+(n>old?' больше':' меньше'));
}
}
slider.setAttribute('aria-valuetext','Посетители за день. '+rows.join('. '));
reveal(slider,'Посетители за день',rows.join('\n'),slider.clientWidth*i/last);
}
const at=e=>Math.max(0,Math.min(last,Math.round((e.clientX-slider.getBoundingClientRect().left)*last/slider.clientWidth)));
slider.oninput=()=>inspect(+slider.value);
slider.onfocus=()=>{if(slider.matches(':focus-visible')) inspect(+slider.value);};
slider.onpointermove=e=>{if(e.pointerType==='mouse') inspect(at(e));};
slider.onpointerup=e=>{if(e.pointerType!=='mouse') inspect(at(e));};
slider.onpointerleave=e=>{if(e.pointerType==='mouse') leave(slider);};
slider.onblur=()=>{if(anchor===slider) dismiss();};
show(last);
}
let width=0;
new ResizeObserver(()=>{
const w=$('plot').clientWidth;
if (w&&w!==width&&report) {width=w;plot(report);}
}).observe($('plot'));
const percent=value=>value.toLocaleString('ru-RU',{style:'percent',maximumFractionDigits:1});
function themeReport(){
const root=$('themes');
root.replaceChildren();
node(root,'h2','Тема устройства');
const chosen=report.rows.filter(r=>r.event&&['theme-dark','theme-light'].includes(r.path));
if(report.more||!chosen.length){
node(root,'p',report.more?'Для расчёта нужен полный список событий.':'За этот период данных о теме нет.');
return;
}
const count=name=>chosen.find(r=>r.path===name)?.count??0;
const dark=count('theme-dark'),light=count('theme-light'),total=dark+light;
if(!total){node(root,'p','За этот период данных о теме нет.');return;}
const track=node(root,'div',null,'an-split');
track.setAttribute('aria-hidden','true');
const labels=node(root,'div',null,'an-theme-values');
for(const [name,n] of [['Светлая',light],['Тёмная',dark]]){
const segment=node(track,'span');
segment.style.flexGrow=String(n);
const item=node(labels,'div');
node(item,'span',name+' · '+number(n));
node(item,'strong',percent(n/total));
}
node(root,'p','Доли рассчитаны по событиям системной темы. Выбор оформления на сайте сюда не входит.');
}
function table() {
const box=$('table');
box.replaceChildren();
document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind));
if (!report) return;
const search=$('find').value.trim().toLowerCase();
const works=kind==='portfolio', services=kind==='services';
const current=report.rows.filter(filters[kind]);
const prior=new Map(report.previous.rows.filter(filters.portfolio).map(r=>[pageKey(r.path),r]));
const paths=new Set(current.map(r=>pageKey(r.path)));
if(works&&!report.more){
for(const r of prior.values())if(!paths.has(pageKey(r.path)))current.push({...r,count:0});
}
const rows=current.filter(r=>(r.path+' '+r.title).toLowerCase().includes(search));
if (report.more) node(box,'p','Список неполный. Получено строк с учётом событий · '+report.rows.length);
if(services){
node(box,'p','Конверсия показывает, какая доля посетителей услуги нажала кнопку связи. Это не число заявок.');
if(report.coverage)node(box,'p','Клики отслеживаются с вечера 13.12.2026. Конверсия рассчитана с 14.12.2026 по конец выбранного периода.'+
(report.coverage.more?' '+(report.loading?'Подсчитываю посещения…':'Данных для расчёта недостаточно.') : ''));
}
if(kind==='events')node(box,'p','Посетители, нажавшие кнопку связи на странице услуги.');
if(works)node(box,'p','Сравнение с периодом '+label(report.prev)+' до того же часа по Москве.'+
(report.previous.more?' Данные прошлого периода неполные.':''));
if (!rows.length) {node(box,'p',search?'Ничего не найдено.':'Нет данных за этот период.');return;}
const clicksByPage=data=>new Map(data.rows.filter(filters.events).map(r=>[pageKey(r.path.slice(8)),r.count]));
const contacts=clicksByPage(report);
const coverage=report.coverage||report, coveredClicks=clicksByPage(coverage);
const coveredViews=new Map(coverage.rows.filter(filters.services).map(r=>[pageKey(r.path),r.count]));
const t=node(box,'table'),head=node(node(t,'thead'),'tr'),body=node(t,'tbody');
t.className='breakdown-'+kind;
const columns=['Страница',kind==='events'?'Связь':'Посетители'];
if(services)columns.push('Связь','Конверсия');
if(works)columns.push('Было','Динамика');
for(const name of columns)node(head,'th',name).scope='col';
for (const r of rows.slice(0,limit)) {
const row=node(body,'tr'),cell=node(row,'td');
const path=kind==='events'?r.path.slice(8):r.path;
const title=kind==='events'?report.rows.find(s=>!s.event&&pageKey(s.path)===pageKey(path))?.title:r.title;
node(cell,'strong',title||path);
if (title) node(cell,'small',path);
const value=(n,txt,cls)=>{const td=node(row,'td',txt,cls);td.dataset.label=columns[n];};
value(1,number(r.count));
if(services){
const id=pageKey(path),visits=coveredViews.get(id),clicks=coveredClicks.get(id)??0;
value(2,number(contacts.get(id)??(report.more?null:0)));
const valid=!coverage.more&&visits>0&&clicks<=visits;
value(3,valid?percent(clicks/visits):'Нет данных','an-ratio');
if(valid&&report.coverage)node(row.lastChild,'small',number(clicks)+' из '+number(visits));
}
if(works){
const past=prior.get(pageKey(path))?.count??(report.previous.more?null:0);
value(2,number(past));
const delta=r.count-past;
const change=past==null||r.count==null?'Нет данных':!delta?'0 %':!past?'+'+number(r.count):
(delta>0?'+':'−')+percent(Math.abs(delta)/past);
value(3,change,past==null||r.count==null||!delta?'':delta>0?'an-up':'an-down');
}
}
if (rows.length>limit) node(box,'button','Показать ещё · '+(rows.length-limit)).onclick=()=>{limit+=20;table();};
}
function group(name,result) {
const box=node($('groups'),'section');
help(node(box,'h2',groups[name]),breakdowns[name]+
' Рядом указано число посетителей. Полоса вдвое короче первой означает вдвое меньше посетителей, чем у лидера.');
const rows=result?.stats||[];
if (!rows.length) {node(box,'p',result?'Нет данных':'Не удалось загрузить');return;}
const max=Math.max(1,...rows.map(r=>r.count||0));
for (const r of rows) {
const row=node(box,'div',null,'an-rank');
let title=r.name;
if(name==='locations'&&/^[a-z]{2}$/i.test(title)) title=new Intl.DisplayNames('ru',{type:'region'}).of(title.toUpperCase());
node(row,'span',title||(name==='toprefs'?'Прямые переходы':'Не определено'));
node(row,'strong',number(r.count));
const bar=node(row,'progress');
bar.max=max;bar.value=r.count||0;
bar.setAttribute('aria-hidden','true');
}
}
$('connect').onclick=()=>{
const key=$('key').value.trim().replace(/^Bearer\s+/i,'');
if (!/^[!-~]{1,512}$/.test(key)) {
$('note').textContent='Вставьте ключ чтения без кавычек, пробелов и переносов строк.';
$('key').focus();
return;
}
refresh(key);
};
$('key').onkeydown=e=>{if(e.key==='Enter') $('connect').click();};
$('settings').onclick=()=>{
current?.abort();
$('connect').disabled=$('refresh').disabled=false;
$('note').textContent='';
if (saved) $('remember').checked=true;
setup(true);
};
$('cancel').onclick=()=>{
current?.abort();
$('note').textContent='';
setup(false);
refresh();
};
$('forget').onclick=async()=>{
if (saved&&!confirm('Удалить ключ из профиля Windows? Для повторного подключения потребуется ввести его заново.')) return;
const signal=begin();
$('connect').disabled=$('cancel').disabled=$('forget').disabled=true;
try {
if (saved) await post({name:'forget'},signal);
signal.throwIfAborted();
session='';saved=false;report=null;
$('remember').disabled=false;
$('note').textContent='Счётчик отключён.';
$('connect').disabled=false;
for(const id of ['table','plot','summary','groups','themes']) $(id).replaceChildren();
setup(true);
} catch {if (!signal.aborted) {
$('connect').disabled=$('cancel').disabled=$('forget').disabled=false;
$('note').textContent='Не удалось удалить ключ. Повторите попытку.';
}}
};
$('refresh').onclick=()=>refresh();
$('find').oninput=()=>{limit=10;table();};
document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{kind=b.dataset.kind;limit=10;table();});
document.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{
if (days===+b.dataset.days||(!$('setup').hidden&&$('connect').disabled)) return;
days=+b.dataset.days;
dates();
if ($('setup').hidden&&(session||saved)) refresh();
});
window.AdminStats={setActive(value){
if (active===value) return;
dismiss();
active=value;
if (active) {report=null; open();}
else {
current?.abort();
$('key').value='';
for(const id of ['setup','content','settings','refresh']) $(id).hidden=true;
}
}};
window.addEventListener('pagehide',()=>{session='';$('key').value='';current?.abort();});
window.addEventListener('pageshow',e=>{if (active&&e.persisted) open();});
})();
