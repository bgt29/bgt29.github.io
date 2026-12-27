window.AdminFields = (function () {
'use strict';
var names = {galleryOrder:'Порядок фото',galleryOrderEn:'Порядок фото EN',title:'Название',seoTitle:'Заголовок для поиска',description:'Описание',short:'Текст карточки',heroLead:'Текст в шапке',lead:'Вступление',price:'Цена',basePrice:'Использовать цену из шапки',priceLabel:'Подпись цены',priceNote:'Примечание в каталоге',heroPriceNote:'Примечание в шапке',priceIncludes:'Что входит в стоимость',prices:'Прайс-лист',calc:'Калькулятор',section:'Раздел услуг',category:'Категория работы',cat:'Категория портфолио',id:'Адрес страницы',icon:'Иконка',name:'Имя или название',text:'Текст',date:'Дата',url:'Ссылка',body:'Содержание статьи',services:'Связанные услуги',source:'Источники',workIds:'Примеры работ',relatedTags:'Темы работы',relatedPins:'Закреплённые работы',relatedExclude:'Исключения',relatedHidden:'Скрыть подборку',relatedLink:'Ссылка на другой раздел',stats:'Характеристики',specs:'Комплектующие',part:'Компонент',features:'Состав услуги',steps:'Этапы',notes:'Примечания',faq:'Вопросы и ответы',q:'Вопрос',a:'Ответ',ask:'Первое сообщение',quote:'Текст отзыва',group:'Группа',what:'Услуга или покупка',home:'Показывать на главной',rating:'Оценка на Авито',score:'Оценка',count:'Количество отзывов',where:'Площадка',label:'Подпись',handle:'Имя профиля',redirectTo:'Адрес переадресации',shortLink:'Короткая ссылка',copy:'Значение для копирования',featured:'Выделить',sameAs:'Личный профиль владельца',mapUrl:'Ссылка на карточку в 2ГИС',yandexMapUrl:'Ссылка на карточку в Яндекс Картах',googleMapUrl:'Ссылка на карточку в Google Картах',country:'Страна',city:'Город',region:'Область',areas:'Форматы работы',topics:'Темы обращения',orderUrl:'Telegram для заказа',orderVk:'ВКонтакте для заказа',seller:'Исполнитель',items:'Записи',h:'Подзаголовок',list:'Список',note:'Примечание',photo:'Фото',caption:'Подпись к фото',image:'Изображение',avatar:'Аватар',bio:'О себе',nick:'Псевдоним',role:'Занятие',born:'Дата рождения',education:'Образование',work:'Работа',fixed:'Базовая стоимость',min:'Минимум',max:'Максимум',value:'Значение',threshold:'Порог бюджета',percent:'Процент',caseSummary:'Описание кейса',review:'Отзыв',relatedService:'Связанная услуга',relatedServices:'Связанные услуги',metrika:'Счётчик Яндекс Метрики',goatcounter:'Счётчик GoatCounter',bugUrl:'Ссылка для сообщений об ошибках',enabled:'Включено',listed:'Показывать в каталоге',hero:'Главная',meta:'Поисковые настройки',contacts:'Обо мне и контакты',pcStory:'Как я начал собирать ПК',codeStory:'Программирование и свои проекты',photoStory:'Увлечение фотографией',freeTime:'Планы на будущее',nickStory:'История ника',analytics:'Аналитика',footer:'Подвал',ru:'Русский',en:'Английский',button:'Кнопка',hint:'Подсказка',alt:'Описание изображения',result:'Результат',status:'Статус',badges:'Плашки',minNote:'Примечание к минимуму',fixedNote:'Пояснение фиксированной цены',percentNote:'Пояснение процента',more:'Дополнительно',service:'Услуга',team:'Команда',choices:'Варианты',links:'Ссылки',groups:'Группы',kit:'Инструменты',cta:'Кнопка действия',workRole:'Роль в работе',area:'Территория работы',scoreLabel:'Оценка',order:'Заказ',projects:'Проекты',now:'Сейчас',siteInfo:'О сайте',english:'Английская версия',appearance:'Оформление',reviews:'Отзывы',articles:'Статьи',portfolio:'Портфолио'};
function both(s){return {ru:s,en:''};}
var groups=[
{key:'services',name:'Услуги',path:['services','pages'],first:['title','price','prices','short','heroLead','section','id'],create:c=>({id:'',section:c.services.sections[0].id,icon:'code',title:both(''),short:both(''),price:both(''),description:both(''),lead:both(''),features:[],steps:[],faq:[]})},
{key:'portfolio',name:'Портфолио',path:['portfolio','items'],first:['title','category','date','text','url','id'],create:c=>({id:'',category:c.portfolio.categories[0].id,date:new Date().toISOString().slice(0,7),title:both(''),text:both(''),url:''})},
{key:'articles',name:'Статьи',path:['articles','items'],first:['title','date','description','body','id','services','source'],create:()=>({id:'',date:new Date().toISOString().slice(0,10),title:both(''),description:both(''),body:{ru:[''],en:[]},services:[],source:[]})},
{key:'reviews',name:'Отзывы',path:['reviews','items'],first:['name','date','what','quote','group','home'],create:c=>({name:both(''),date:new Date().toISOString().slice(0,7),group:Object.keys(c.reviews.groups).find(id=>id!=='projects')||'build',what:both(''),quote:both(''),home:false})},
{key:'links',name:'Ссылки',path:['links'],first:['label','url','handle','featured','icon','short','redirectTo'],create:()=>({label:both(''),url:'',icon:'link',featured:false})},
{key:'settings',name:'Настройки',entries:[['hero'],['contacts'],['reviews','rating'],['meta'],['analytics'],['footer'],['projects'],['now'],['appearance'],['siteInfo'],['english'],['services'],['articles'],['portfolio'],['reviews']]}
];
var templates={prices:()=>({name:both(''),price:both('')}),features:()=>({title:both(''),text:both(''),icon:'check'}),steps:()=>({title:both(''),text:both('')}),faq:()=>({q:both(''),a:both('')}),specs:()=>({part:'cpu',name:''}),notes:()=>both('')};
function title(v,lang){return typeof v==='string'?v:v&&(v[lang]||v.ru||v.en)||'';}
function validate(c){
var errors=[];
const categoryIds=new Set();
c.portfolio.categories.forEach(category=>{
if(!/^[a-z0-9][a-z0-9-]*$/.test(category.id)||categoryIds.has(category.id))errors.push('Категории портфолио нужен уникальный адрес латиницей.');
categoryIds.add(category.id);
});
groups.slice(0,3).forEach(function(g){var ids=new Set();
c[g.key][g.path[1]].forEach(function(it,i){var tag=g.name+' · '+(title(it.title,'ru')||'запись '+(i+1));
if(!/^[a-z0-9][a-z0-9-]*$/.test(it.id)||ids.has(it.id))errors.push(tag+': нужен уникальный адрес латиницей.');ids.add(it.id);
for(const order of [it.galleryOrder,it.galleryOrderEn]){
if(order!==undefined&&(!Array.isArray(order)||new Set(order).size!==order.length||
order.some(n=>!Number.isInteger(n)||n<1||n>order.length)))errors.push(tag+': проверьте порядок фото.');
}
if(it.galleryEdits!==undefined){
const imagePath=/^\/assets\/(?:img|uploads|portfolio)\/(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp|svg)$/i;
if(!it.galleryEdits||typeof it.galleryEdits!=='object'||Array.isArray(it.galleryEdits)||
Object.entries(it.galleryEdits).some(([key,p])=>!imagePath.test(key)||!p||![p.src,p.thumb,p.jpg].every(url=>imagePath.test(url))||
![p.w,p.h,p.tw,p.th].every(v=>Number.isInteger(v)&&v>0)))errors.push(tag+': проверьте заменённое фото.');
}
if(it.modules!==undefined){
if(!Array.isArray(it.modules))errors.push(tag+': неверный формат блоков.');
else it.modules.forEach((block,index)=>{
const where=tag+' · блок '+(index+1);
if(!block||!['text','list','faq','image'].includes(block.type)){errors.push(where+': неизвестный тип.');return;}
if(block.type==='image'&&!/^\/?assets\/(?:img|portfolio|uploads)\/(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp|svg)$/i.test(block.image))errors.push(where+': выберите изображение из медиатеки.');
if(block.type!=='image'&&!title(block.text,'ru').trim())errors.push(where+': заполните текст.');
if(block.type==='faq'&&!title(block.title,'ru').trim())errors.push(where+': заполните вопрос.');
});
}
if(!title(it.title,'ru').trim())errors.push(tag+': заполните название.');
if(g.key==='portfolio'&&!c.portfolio.categories.some(x=>x.id===it.category))errors.push(tag+': выберите категорию.');
if(g.key==='services'&&!c.services.sections.some(x=>x.id===it.section))errors.push(tag+': выберите раздел.');
});});
if(c.analytics.metrika&&!/^\d+$/.test(c.analytics.metrika))errors.push('Номер Метрики должен состоять из цифр.');
if(c.analytics.goatcounter&&!/^[a-z0-9-]+$/.test(c.analytics.goatcounter))errors.push('Проверьте код GoatCounter.');
c.links.forEach((v,i)=>{if(!v.group&&((!v.url&&!v.copy)||!title(v.label,'ru').trim()))errors.push('Ссылка '+(i+1)+': заполните название и адрес.');if(v.redirectTo&&!/^https:\/\/(?:www\.|m\.)?avito\.ru\//i.test(v.redirectTo))errors.push('Проверьте адрес переадресации Авито.');});
function urls(obj){if(!obj||typeof obj!=='object')return;Object.entries(obj).forEach(([key,v])=>{if(/(?:url|^src$|^redirectTo$|^orderVk$)/i.test(key)){
const values=v&&typeof v==='object'?[v.ru,v.en]:[v];
for(const address of values){
if(typeof address!=='string'||!address.trim())continue;
try{
const target=new URL(address,'https://kirillbuldakov.ru/');
if(!['http:','https:','mailto:','tel:'].includes(target.protocol))throw Error();
}catch{errors.push('Недопустимый адрес в поле «'+(names[key]||key)+'».');}
}
}if(v&&typeof v==='object')urls(v);});}
const services=new Set(c.services.pages.map(x=>x.id)),works=new Set(c.portfolio.items.map(x=>x.id));
const shorts=new Set();
c.links.concat(c.shortLinks||[]).filter(x=>x.short).forEach(x=>{if(!/^[a-z0-9][a-z0-9-]*$/.test(x.short)||shorts.has(x.short))errors.push('Проверьте короткую ссылку «'+x.short+'».');shorts.add(x.short);});
c.articles.items.forEach(x=>{
if(!Array.isArray(x.body?.ru)||!x.body.ru.some(v=>typeof v==='string'?v.trim():v&&Object.keys(v).length))errors.push('Статья «'+title(x.title,'ru')+'»: заполните текст.');
if((x.services||[]).some(id=>!services.has(id)))errors.push('У статьи «'+title(x.title,'ru')+'» отсутствует связанная услуга.');
});
c.services.pages.forEach(x=>{
if((x.workIds||[]).some(id=>!works.has(id)))errors.push('У услуги «'+title(x.title,'ru')+'» отсутствует связанная работа.');
if((x.relatedServices||[]).some(id=>!services.has(id)))errors.push('Проверьте связанные услуги у «'+title(x.title,'ru')+'».');
const p=x.calc;if(p&&(p.min>p.max||p.value<p.min||p.value>p.max||p.fixed<0||p.percent<0))errors.push('Проверьте границы и тариф калькулятора.');
});
function checkReview(review,text,where){
const filled=value=>typeof value==='string'?value.trim():typeof value?.ru==='string'&&value.ru.trim();
if(!filled(review.name)||!filled(text))errors.push(where+': заполните имя и текст отзыва.');
}
c.reviews.items.forEach((r,i)=>{
const where=['Отзыв '+(i+1),title(r.name,'ru')].filter(Boolean).join(' · ');
if(r.group==='projects'||!Object.hasOwn(c.reviews.groups,r.group||'build'))errors.push(where+': выберите группу. Отзыв к проекту добавляется в карточке работы.');
checkReview(r,r.quote,where);
});
const byWorkId=new Map(c.portfolio.items.map(w=>[w.id,w]));
c.portfolio.items.forEach(work=>{
const err=message=>errors.push('Похожие работы · '+(title(work.title,'ru')||work.id)+' · '+message);
const readList=(key,label)=>{
const values=work[key];
if(values===undefined)return [];
if(!Array.isArray(values)||values.some(t=>typeof t!=='string'||!t.trim())||
new Set(values.map(t=>t.trim().toLowerCase())).size!==values.length){
err('Проверьте список «'+label+'». Значения должны быть непустыми и уникальными.');return [];
}
return values;
};
readList('relatedTags','Темы');
const pins=readList('relatedPins','Закреплённые'),excluded=readList('relatedExclude','Исключения');
if(pins.length>3)err('Можно закрепить до трёх работ.');
if(work.relatedHidden!==undefined&&typeof work.relatedHidden!=='boolean')err('Выберите режим показа.');
for(const id of pins){
if(id===work.id||byWorkId.get(id)?.category!==work.category||excluded.includes(id))err('Снимите недоступное закрепление «'+id+'».');
}
if(excluded.includes(work.id))err('Исправьте исключение самой карточки.');
const target=work.relatedLink;
if(target!==undefined){
const other=target&&byWorkId.get(target.id);
if(!other||other.category===work.category||excluded.includes(target.id)||
['ru','en'].some(k=>target[k]!==undefined&&typeof target[k]!=='string'))err('Уберите ссылку или выберите работу другого раздела.');
}
if(work.review)checkReview(work.review,work.review.text,'Портфолио · '+title(work.title,'ru'));
});
if(!Number.isInteger(c.reviews.rating.count)||c.reviews.rating.count<0)errors.push('Количество отзывов должно быть целым неотрицательным числом.');
urls(c);return errors;
}
return {groups:groups,names:names,title:title,templates:templates,validate:validate};
})();
