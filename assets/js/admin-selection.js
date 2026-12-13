window.AdminSelection=function(original,draft){
'use strict';
const fields=window.AdminFields,changes=[];
const collections=new Map(fields.groups.filter(g=>g.create).map(g=>[g.path.join('.'),g]));
const name=k=>fields.names[k]||({ru:'RU',en:'EN'})[k]||k;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const title=row=>fields.title(row.label||row.name||row.title||row.group,'ru')||row.id||'Новая запись';
function add(path,before,after){
const c={path:path.join(' › '),before,after,checked:true};
changes.push(c);return c;
}
function records(a,b,g){
const unused=new Set(a.map((_,i)=>i)),match=b.map(()=>-1);
function pair(test){
b.forEach((v,j)=>{
if(match[j]!==-1)return;
for(const i of unused)if(test(a[i],v)){match[j]=i;unused.delete(i);break;}
});
}
pair(eq);
pair((x,y)=>x.id&&x.id===y.id);
if(g.key==='links'||g.key==='reviews'){
for(const field of (g.key==='links'?['short','url','label','group']:['quote','name'])){
pair((x,y)=>fields.title(x[field],'ru')&&eq(x[field],y[field]));
}
}
const removed=new Map();
for(const i of unused)removed.set(i,add([g.name,'Удаление',title(a[i])+' · № '+(i+1)],a[i],undefined));
const actions=b.map((v,j)=>{
const i=match[j],label=title(v)+' · № '+(j+1);
return i<0?add([g.name,'Добавление',label],undefined,v):
walk(a[i],v,[g.name,label],[]);
});
const retained=match.filter(i=>i>=0);
const order=retained.some((i,j)=>j&&i<retained[j-1])?
add([g.name,'Порядок'],a.filter((_,i)=>!unused.has(i)).map(title).join(', '),retained.map(i=>title(a[i])).join(', ')):null;
return list=>{
const result=list.filter((_,i)=>!removed.get(i)?.checked);
let slot=0;
if(order?.checked)result.forEach((row,i)=>{if(!removed.has(list.indexOf(row)))result[i]=list[retained[slot++]];});
let nextRow=null;
for(let j=b.length-1;j>=0;j--){
const i=match[j];
if(i>=0){actions[j](list[i]);nextRow=list[i];continue;}
if(!actions[j].checked)continue;
result.splice(nextRow?result.indexOf(nextRow):result.length,0,b[j]);
nextRow=b[j];
}
list.splice(0,list.length,...result);
};
}
function walk(a,b,labels,path){
if(eq(a,b))return ()=>{};
const group=collections.get(path.join('.'));
if(group)return records(a,b,group);
const updates=[];
for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
const x=a[k],y=b[k],keys=labels.concat(name(k));
if(eq(x,y))continue;
if(collections.has(path.concat(k).join('.'))||
(x&&y&&typeof x==='object'&&typeof y==='object'&&!Array.isArray(x)&&!Array.isArray(y))){
const child=walk(x,y,keys,path.concat(k));updates.push(v=>child(v[k]));
}else{
const c=add(keys,x,y);
updates.push(v=>{if(c.checked){if(y===undefined)delete v[k];else v[k]=y;}});
}
}
return v=>updates.forEach(update=>update(v));
}
return {changes,apply:walk(original,draft,[],[])};
};
