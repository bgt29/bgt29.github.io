window.AdminCrop = async function ({url, panel, button, element, fieldLabel, save, back, error}) {
const image=new Image();
image.src=url;
try{await image.decode();}catch{error('Не удалось открыть исходное изображение.');return;}
if(!panel.isConnected||!panel.closest('dialog[open]'))return;
panel.replaceChildren();
let turns=0;
const canvas=element('canvas',undefined,'crop-preview');
canvas.setAttribute('aria-label','Предпросмотр кадрирования');
const format=element('select');
for(const [value,label] of [['0','Исходные пропорции'],['1','Квадрат 1:1'],['1.3333333333333333','Горизонтальный 4:3'],['1.7777777777777777','Широкий 16:9'],['0.75','Вертикальный 3:4']])format.add(new Option(label,value));
const shift=element('input');shift.type='range';shift.min='0';shift.max='100';shift.value='50';
const rotate=button('Повернуть на 90°',()=>{turns=(turns+1)%4;render();});
const size=element('p','','hint'),actions=element('div',undefined,'crop-actions');
function bounds(){
const w=turns%2?image.naturalHeight:image.naturalWidth,h=turns%2?image.naturalWidth:image.naturalHeight;
const ratio=Number(format.value)||w/h;
const width=Math.max(1,Math.min(w,Math.round(h*ratio))),height=Math.max(1,Math.min(h,Math.round(w/ratio)));
const pos=Number(shift.value)/100;
return {w,h,width,height,x:Math.round((w-width)*pos),y:Math.round((h-height)*pos)};
}
function paint(target,g,scale){
target.width=Math.max(1,Math.round(g.width*scale));target.height=Math.max(1,Math.round(g.height*scale));
const ctx=target.getContext('2d');ctx.scale(target.width/g.width,target.height/g.height);
ctx.translate(g.w/2-g.x,g.h/2-g.y);ctx.rotate(turns*Math.PI/2);
ctx.drawImage(image,-image.naturalWidth/2,-image.naturalHeight/2);
}
const accept=button('Применить к черновику',async()=>{
accept.disabled=true;
try{
const g=bounds(),out=element('canvas');paint(out,g,Math.min(1,3200/Math.max(g.width,g.height)));
const blob=await new Promise((ok,fail)=>out.toBlob(v=>v?ok(v):fail(Error('Не удалось сохранить кадр.')),'image/png'));
await save(blob,out.width,out.height);
}catch(e){error(e.message);render();}
},'primary');
function render(){
const g=bounds(),scale=Math.min(1,3200/Math.max(g.width,g.height));
paint(canvas,g,Math.min(1,720/g.width,440/g.height));shift.disabled=g.w===g.width&&g.h===g.height;
size.textContent='Размер результата: '+Math.max(1,Math.round(g.width*scale))+' × '+Math.max(1,Math.round(g.height*scale))+' px';
accept.disabled=turns===0&&shift.disabled;
}
panel.append(canvas);fieldLabel(panel,'Формат кадра',format);fieldLabel(panel,'Положение кадра',shift);panel.append(size,actions);
actions.append(rotate,button('Назад',back),accept);format.onchange=render;shift.oninput=render;render();
};
