(function(){
'use strict';
if(parent===self)return;
async function render(event){
if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='kb-preview')return;
window.removeEventListener('message',render);
try{
const data=event.data;
window.SITE_CONFIG=data.config;
const style=document.createElement('style');style.textContent=data.css;document.head.append(style);
document.documentElement.lang=data.lang;
document.documentElement.dataset.theme=data.theme;
const template=document.createElement('template');template.innerHTML=data.shell;
document.body.replaceChildren(template.content);
for(const [key,value] of Object.entries(data.attrs))document.body.setAttribute('data-'+key,value);
document.addEventListener('click',e=>{if(e.target.closest('a')){e.preventDefault();e.stopImmediatePropagation();}},true);
for(const path of ['/assets/js/i18n.js','/assets/js/icons.js','/assets/portfolio/photos.js','/assets/js/related.js','/assets/js/portfolio.js','/assets/js/app.js']){
await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=path;s.onload=resolve;s.onerror=reject;document.head.append(s);});
if(path==='/assets/portfolio/photos.js'&&data.pending?.length){
const id=data.attrs.work||data.attrs.article;
const key=data.lang==='en'&&window.SITE_PHOTOS[id+'-en']?id+'-en':id;
window.SITE_PHOTOS[key]=[...(window.SITE_PHOTOS[key]||[]),...data.pending];
}
}
for(const img of document.images){
const path=new URL(img.src,location.href).pathname;
if(data.uploads?.[path]){img.removeAttribute('srcset');img.src=data.uploads[path];}
}
document.querySelectorAll('.fade').forEach(e=>e.classList.add('is-in'));
await document.fonts.ready;
parent.postMessage({type:'kb-preview-done'},event.origin);
}catch(e){document.body.replaceChildren(document.createTextNode('Не удалось показать страницу.'));parent.postMessage({type:'kb-preview-error'},event.origin);}
}
window.addEventListener('message',render);
})();
