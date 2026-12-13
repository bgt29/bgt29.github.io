'use strict';
window.AdminRegister = function ({element, button, config, getGroup, getRows, title, thumbnail, open, askDelete, dialog, panel}) {
const byId=id=>document.getElementById(id);
const search=byId('find'), facet=byId('facet'), order=byId('sort'), list=byId('records');
const views=new Map();
const columns={
services:[['category','Раздел'],['price','Стоимость'],['id','Адрес']],
portfolio:[['category','Категория'],['date','Дата'],['id','Адрес']],
articles:[['date','Дата'],['id','Адрес']],
reviews:[['category','Группа'],['date','Дата'],['what','Услуга, покупка или проект']],
links:[['handle','Профиль'],['url','Ссылка']],
settings:[]
};
const name=value=>window.AdminFields.title(value,'ru');
function view(){
const key=getGroup().key;
if(!views.has(key)){
let visible=columns[key].map(x=>x[0]);
try{const value=JSON.parse(localStorage.getItem('kb-register:'+key));if(Array.isArray(value))visible=visible.filter(c=>value.includes(c));}catch{}
views.set(key,{query:'',facet:'',sort:'site',visible});
}
return views.get(key);
}
function category(row){
const c=config();
switch(getGroup().key){
case 'portfolio':return [row.category,name(c.portfolio.categories.find(x=>x.id===row.category)?.name)];
case 'services':return [row.section,name(c.services.sections.find(x=>x.id===row.section)?.title)];
case 'reviews':return [row.group,name(c.reviews.groups[row.group])];
default:return ['',''];
}
}
function render(){
const group=getGroup(), prefs=view(), all=getRows(), fields=columns[group.key].filter(([k])=>prefs.visible.includes(k));
const reviews=group.key==='reviews';
search.placeholder=reviews?'Имя, текст отзыва или проект':'Поиск по названию';
const categories=new Map(), entries=all.map((row,index)=>{
const [id,label]=category(row);
if(id)categories.set(id,label||id);
const cells=Object.fromEntries(columns[group.key].map(([key])=>[key,key==='category'?label:name(row[key])]));
const text=reviews?[row.name,row.quote,row.what].flatMap(v=>[v?.ru,v?.en]).join(' '):'';
return {index,heading:title(row,index),id,cells,text};
});
if(!categories.has(prefs.facet))prefs.facet='';
if(search.value!==prefs.query)search.value=prefs.query;
order.value=prefs.sort;
facet.replaceChildren(new Option('Все разделы',''));
for(const [id,label] of categories)facet.add(new Option(label,id));
facet.value=prefs.facet;byId('facet-wrap').hidden=!categories.size;
byId('columns').hidden=!columns[group.key].length;
byId('clear-filter').hidden=!(prefs.query||prefs.facet);
const needle=prefs.query.trim().toLocaleLowerCase();
const displayed=entries.filter(x=>(!prefs.facet||x.id===prefs.facet)&&[x.heading,x.text,...Object.values(x.cells)].join(' ').toLocaleLowerCase().includes(needle));
if(prefs.sort!=='site')displayed.sort((a,b)=>a.heading.localeCompare(b.heading,'ru',{numeric:true})*(prefs.sort==='desc'?-1:1)||a.index-b.index);
byId('matches').textContent='Записи: '+displayed.length+' из '+all.length;
list.replaceChildren();
if(!displayed.length){list.append(element('p',entries.length?'По этому запросу ничего не найдено.':'Записей пока нет.','empty'));return;}
const table=element('table');table.setAttribute('aria-label',group.name);
const head=table.createTHead().insertRow();
for(const label of ['Название',...fields.map(x=>x[1])]){const th=element('th',label);th.scope='col';head.append(th);}
if(group.create){
const th=element('th','Действия','row-action');th.scope='col';head.append(th);
}
const body=table.createTBody();
for(const item of displayed){
const tr=body.insertRow(), cell=tr.insertCell();
const action=button(item.heading,()=>open(item.index,all[item.index]),'record-title');
const source=thumbnail(all[item.index]);
if(source){
const img=element('img');img.alt='';img.src=source;img.loading='lazy';img.width=48;img.height=36;action.prepend(img);
}
cell.append(action);
for(const [key,label] of fields){const td=tr.insertCell();td.dataset.label=label;td.textContent=item.cells[key]||'—';}
if(group.create){
const td=tr.insertCell();td.className='row-action';
const remove=button('Удалить',()=>askDelete(item.index,all[item.index]),'danger mini');
remove.setAttribute('aria-label','Удалить: '+item.heading+' · № '+(item.index+1));
td.append(remove);
}
}
list.append(table);
}
search.oninput=()=>{view().query=search.value;render();};
facet.onchange=()=>{view().facet=facet.value;render();};
order.onchange=()=>{view().sort=order.value;render();};
byId('clear-filter').onclick=()=>{Object.assign(view(),{query:'',facet:''});render();search.focus();};
byId('columns').onclick=()=>{
const group=getGroup(),prefs=view();dialog('Колонки · '+group.name);
for(const [key,label] of columns[group.key]){
const wrap=element('label',undefined,'column-choice'),input=element('input');input.type='checkbox';input.checked=prefs.visible.includes(key);
input.onchange=()=>{prefs.visible=columns[group.key].map(x=>x[0]).filter(k=>k===key?input.checked:prefs.visible.includes(k));try{localStorage.setItem('kb-register:'+group.key,JSON.stringify(prefs.visible));}catch{}render();};
wrap.append(input,document.createTextNode(label));panel.append(wrap);
}
};
return {render,clear:()=>views.clear()};
};
